import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import DuesPage from './pages/DuesPage';
import AdminPage from './pages/AdminPage';
import EmergencyPrintPage from './pages/EmergencyPrintPage';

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
      <div className="flex h-dvh items-center justify-center bg-grid-light text-[#111111]">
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
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
