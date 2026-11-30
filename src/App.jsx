import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, RotateCw } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import LoginPage from './components/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import DuesPage from './pages/DuesPage';
import AdminPage from './pages/AdminPage';
import EmergencyPrintPage from './pages/EmergencyPrintPage';

class ErrorBoundaryInner extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Route render error:', error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.pathname !== this.props.pathname && this.state.hasError) {
      this.setState({ hasError: false, error: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-grid-light flex min-h-dvh items-center justify-center px-4 text-[#111111] dark:text-slate-100">
          <div className="w-full max-w-md rounded-2xl border-2 border-[#111111] bg-white p-7 text-center shadow-2xl dark:border-slate-700 dark:bg-[#14171D]">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEF3F1] text-[#E63214] dark:bg-[#E63214]/15">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl text-[#111111] dark:text-white">
              SOMETHING WENT WRONG
            </h1>
            <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-xs font-semibold text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
              {this.state.error?.message ||
                'An unexpected error occurred while rendering this page.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null });
                  this.props.onGoHome();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E63214] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#C8270D]"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function ErrorBoundary({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <ErrorBoundaryInner
      pathname={location.pathname}
      onGoHome={() => navigate('/', { replace: true })}
    >
      {children}
    </ErrorBoundaryInner>
  );
}

function RouteSweepBar() {
  const location = useLocation();
  return (
    <div
      key={`sweep-${location.pathname}`}
      aria-hidden="true"
      className="animate-route-sweep pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-[#E63214] print:hidden"
    />
  );
}

function PageTransition({ children }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="animate-page-enter">
      {children}
    </div>
  );
}

function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AppShell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-grid-light text-[#111111] dark:text-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-[#E63214]" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <>
      <RouteSweepBar />
      <ErrorBoundary>
        <PageTransition>
          <Routes>
            <Route path="/" element={<OnboardingPage />} />
            <Route path="/dues" element={<DuesPage />} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/emergency-print"
              element={
                <AdminRoute>
                  <EmergencyPrintPage />
                </AdminRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </PageTransition>
      </ErrorBoundary>
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
