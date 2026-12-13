import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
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
  const userRef = useRef(null);
  const verifiedAdminRef = useRef({ key: '', isAdmin: false });

  const evaluateSession = useCallback(async (nextSession, event = '') => {
    if (!nextSession?.user) {
      userRef.current = null;
      verifiedAdminRef.current = { key: '', isAdmin: false };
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
      userRef.current = null;
      verifiedAdminRef.current = { key: '', isAdmin: false };
      setAuthError(RESTRICTED_DOMAIN_MESSAGE);
      setSession(null);
      setUser(null);
      setIsAdmin(false);
      setLoading(false);
      await supabase.auth.signOut({ scope: 'local' });
      return;
    }

    const identityKey = `${nextSession.user.id || ''}::${rawEmail}`;
    const prevUser = userRef.current;
    const isSameIdentity =
      Boolean(prevUser) &&
      prevUser.id === nextSession.user.id &&
      (prevUser.email || '').trim().toLowerCase() === rawEmail;

    // Tab-focus TOKEN_REFRESHED / duplicate event for the active user: update session token silently
    if (
      event === 'TOKEN_REFRESHED' &&
      isSameIdentity &&
      verifiedAdminRef.current.key === identityKey
    ) {
      setSession(nextSession);
      setLoading(false);
      return;
    }

    let adminMatched = false;
    if (verifiedAdminRef.current.key === identityKey && isSameIdentity) {
      adminMatched = verifiedAdminRef.current.isAdmin;
    } else {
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
      verifiedAdminRef.current = { key: identityKey, isAdmin: adminMatched };
    }

    const resolvedUser = nextSession.user?.email
      ? nextSession.user
      : { ...nextSession.user, email: rawEmail };

    const stableUser = isSameIdentity ? prevUser : resolvedUser;
    userRef.current = stableUser;

    setSession(nextSession);
    setUser((prev) =>
      prev?.id === stableUser.id &&
      (prev?.email || '').trim().toLowerCase() === rawEmail
        ? prev
        : stableUser
    );
    setIsAdmin((prev) => (prev === adminMatched ? prev : adminMatched));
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
          userRef.current = null;
          verifiedAdminRef.current = { key: '', isAdmin: false };
          setSession(null);
          setUser(null);
          setIsAdmin(false);
          setLoading(false);
        }
      });
    } else {
      supabase.auth.getSession().then(({ data }) => {
        if (active) {
          evaluateSession(data?.session || null, 'INITIAL_SESSION');
        }
      });
    }

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        if (active) {
          evaluateSession(nextSession, event);
        }
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [evaluateSession]);

  const signInWithGoogle = useCallback(async () => {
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
  }, []);

  const signOut = useCallback(async () => {
    setAuthError('');
    userRef.current = null;
    verifiedAdminRef.current = { key: '', isAdmin: false };
    await supabase.auth.signOut({ scope: 'local' });
    setSession(null);
    setUser(null);
    setIsAdmin(false);
  }, []);

  const contextValue = useMemo(
    () => ({
      session,
      user,
      isAdmin,
      loading,
      authError,
      signInWithGoogle,
      signOut,
    }),
    [session, user, isAdmin, loading, authError, signInWithGoogle, signOut]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
