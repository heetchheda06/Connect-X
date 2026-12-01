import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore.js';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import PublicRoute from './components/layout/PublicRoute.jsx';
import AuthPage from './pages/AuthPage.jsx';

const ChatPage = lazy(() => import('./pages/ChatPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const VerifyEmailPage = lazy(() => import('./pages/VerifyEmailPage.jsx'));
const TermsPage = lazy(() => import('./pages/TermsPage.jsx'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage.jsx'));
const GuidelinesPage = lazy(() => import('./pages/GuidelinesPage.jsx'));
const StorageNoticePage = lazy(() => import('./pages/StorageNoticePage.jsx'));
const SupportPage = lazy(() => import('./pages/SupportPage.jsx'));

function RouteLoader() {
  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-app text-text-secondary text-sm font-medium">
      Loading...
    </div>
  );
}

export default function App() {
  const { checkAuth } = useAuthStore();

  useEffect(() => {
    // Validate session on app initialization
    checkAuth();
  }, [checkAuth]);

  return (
    <BrowserRouter>
      {/* Toast notifications container with ocean-friendly styling */}
      <Toaster
        position={typeof window !== 'undefined' && window.innerWidth < 768 ? 'top-center' : 'bottom-right'}
        containerStyle={{
          top: 'env(safe-area-inset-top, 12px)',
        }}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#FFFFFF',
            color: '#0B2A3C',
            border: '1px solid #D5EBF0',
            boxShadow: '0 8px 30px rgba(14, 165, 198, 0.14)',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: 500,
            padding: '12px 16px',
          },
          success: {
            iconTheme: {
              primary: '#0EA5C6',
              secondary: '#FFFFFF',
            },
          },
          error: {
            iconTheme: {
              primary: '#EF4444',
              secondary: '#FFFFFF',
            },
          },
        }}
      />

      <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Guest Routes */}
        <Route
          path="/login"
          element={
            <PublicRoute>
              <AuthPage initialMode="login" />
            </PublicRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicRoute>
              <AuthPage initialMode="register" />
            </PublicRoute>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PublicRoute>
              <ForgotPasswordPage />
            </PublicRoute>
          }
        />
        <Route
          path="/reset-password"
          element={
            <PublicRoute>
              <ResetPasswordPage />
            </PublicRoute>
          }
        />
        <Route
          path="/verify-email"
          element={<VerifyEmailPage />}
        />

        {/* Public Legal & Support Routes */}
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/guidelines" element={<GuidelinesPage />} />
        <Route path="/data-storage" element={<StorageNoticePage />} />
        <Route path="/support" element={<SupportPage />} />

        {/* Protected Authenticated Routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
