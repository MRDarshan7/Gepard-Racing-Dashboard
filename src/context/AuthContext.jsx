import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import { supabase } from '../lib/supabaseClient';

export const GR_EMAIL_REGEX = /^gr\.skcet\.[a-z0-9._-]+@gmail\.com$/i;

export const RESTRICTED_DOMAIN_MESSAGE =
  'Access Restricted: Only official gr.skcet.<name>@gmail.com accounts are permitted. Please sign in with your Gepard Racing Gmail.';

const AuthContext = createContext({
  session: null,
  user: null,
  isAdmin: false,
  loading: true,
  authError: '',
  signInWithGoogle: async () => {},
  signOut: async () => {},
});

function consumeOAuthUrlError() {
  if (typeof window === 'undefined') return '';

  const url = new URL(window.location.href);
  const searchParams = url.searchParams;
  const hashRaw = url.hash ? url.hash.replace(/^#/, '') : '';
  const hashParams = new URLSearchParams(hashRaw);

  const rawErr = (
    searchParams.get('error') ||
    hashParams.get('error') ||
    ''
  ).trim();
  const rawDesc = (
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    ''
  ).trim();

  if (!rawErr && !rawDesc) return '';

  const errorKeys = ['error', 'error_code', 'error_description'];
  errorKeys.forEach((k) => {
    searchParams.delete(k);
    hashParams.delete(k);
  });

  const cleanSearch = searchParams.toString();
  const cleanHash = hashParams.toString();
  const cleanUrl = `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${
    cleanHash ? `#${cleanHash}` : ''
  }`;
  window.history.replaceState(null, '', cleanUrl || '/');

  const combined = `${rawErr} ${rawDesc}`.toLowerCase();
  const isDomainRejection =
    rawErr.toLowerCase() === 'access_denied' ||
    combined.includes('access denied') ||
    combined.includes('unauthorized') ||
    combined.includes('gr.skcet') ||
    combined.includes('not permitted');

  if (isDomainRejection) {
    return RESTRICTED_DOMAIN_MESSAGE;
  }

  return rawDesc || rawErr || 'Google sign-in failed. Please try again.';
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const evaluateSession = useCallback(async (nextSession) => {
    if (!nextSession?.user) {
      setSession(null);
      setUser(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    const rawEmail = (
      nextSession.user?.email ||
      nextSession.user?.user_metadata?.email ||
      nextSession.user?.identities?.[0]?.identity_data?.email ||
      ''
    )
      .trim()
      .toLowerCase();

    if (!GR_EMAIL_REGEX.test(rawEmail)) {
      setAuthError(RESTRICTED_DOMAIN_MESSAGE);
      setSession(null);
      setUser(null);
      setIsAdmin(false);
      setLoading(false);
      await supabase.auth.signOut({ scope: 'local' });
      return;
    }

    let adminMatched = false;
    try {
      const escapedEmail = rawEmail.replace(/([%_\\])/g, '\\$1');
      const { data: adminRow, error: adminErr } = await supabase
        .from('admin_emails')
        .select('email')
        .ilike('email', escapedEmail)
        .limit(1)
        .maybeSingle();

      if (!adminErr && adminRow?.email) {
        adminMatched = adminRow.email.trim().toLowerCase() === rawEmail;
      }
    } catch {
      adminMatched = false;
    }

    const resolvedUser = nextSession.user?.email
      ? nextSession.user
      : { ...nextSession.user, email: rawEmail };

    setSession(nextSession);
    setUser(resolvedUser);
    setIsAdmin(adminMatched);
    setAuthError('');
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    const urlError = consumeOAuthUrlError();
    if (urlError) {
      setAuthError(urlError);
      supabase.auth.signOut({ scope: 'local' }).finally(() => {
        if (active) {
          setSession(null);
          setUser(null);
          setIsAdmin(false);
          setLoading(false);
        }
      });
    } else {
      supabase.auth.getSession().then(({ data }) => {
        if (active) {
          evaluateSession(data?.session || null);
        }
      });
    }

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (active) {
          evaluateSession(nextSession);
        }
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [evaluateSession]);

  const signInWithGoogle = async () => {
    setAuthError('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });
    if (error) {
      setAuthError(error.message || 'Failed to initiate Google Sign-In.');
    }
  };

  const signOut = async () => {
    setAuthError('');
    await supabase.auth.signOut({ scope: 'local' });
    setSession(null);
    setUser(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isAdmin,
        loading,
        authError,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
