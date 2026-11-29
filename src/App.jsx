import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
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

export default function App() {
  return (
    <BrowserRouter>
      <RouteSweepBar />
      <PageTransition>
        <Routes>
          <Route path="/" element={<OnboardingPage />} />
          <Route path="/dues" element={<DuesPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/emergency-print" element={<EmergencyPrintPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PageTransition>
    </BrowserRouter>
  );
}
