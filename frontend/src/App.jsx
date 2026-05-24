import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import './index.css';

// Admin pages
import LoginPage      from './pages/LoginPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import InventoryPage  from './pages/admin/InventoryPage';
import ReportsPage    from './pages/admin/ReportsPage';
import SettingsPage   from './pages/admin/SettingsPage';
import StaffPage      from './pages/admin/StaffPage';

// Salesman pages
import BillingPage  from './pages/salesman/BillingPage';
import TodaySummary from './pages/salesman/TodaySummary';
import BillHistory  from './pages/salesman/BillHistory';

// ── Route guards ──────────────────────────────
const RequireAuth = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user)   return <Navigate to="/login" replace />;
  return children;
};

const RequireAdmin = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading)             return <div className="loading">Loading...</div>;
  if (!user)               return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/billing" replace />;
  return children;
};

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user)   return <Navigate to="/login" replace />;
  return user.role === 'admin'
    ? <Navigate to="/dashboard" replace />
    : <Navigate to="/billing"   replace />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/"      element={<RootRedirect />} />

      {/* Admin routes */}
      <Route path="/dashboard" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
      <Route path="/inventory" element={<RequireAdmin><InventoryPage  /></RequireAdmin>} />
      <Route path="/reports"   element={<RequireAdmin><ReportsPage    /></RequireAdmin>} />
      <Route path="/staff"     element={<RequireAdmin><StaffPage      /></RequireAdmin>} />
      <Route path="/settings"  element={<RequireAdmin><SettingsPage   /></RequireAdmin>} />

      {/* Salesman routes */}
      <Route path="/billing" element={<RequireAuth><BillingPage  /></RequireAuth>} />
      <Route path="/today"   element={<RequireAuth><TodaySummary /></RequireAuth>} />
      <Route path="/history" element={<RequireAuth><BillHistory  /></RequireAuth>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: { fontFamily: 'DM Sans, sans-serif', fontSize: '13px' },
            success: { iconTheme: { primary: '#169E72', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#A32D2D', secondary: '#fff' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}
