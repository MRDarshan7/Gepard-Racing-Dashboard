import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import OnboardingPage from './pages/OnboardingPage';
import DuesPage from './pages/DuesPage';
import AdminPage from './pages/AdminPage';
import EmergencyPrintPage from './pages/EmergencyPrintPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<OnboardingPage />} />
        <Route path="/dues" element={<DuesPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/emergency-print" element={<EmergencyPrintPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
