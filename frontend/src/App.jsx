import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/sonner';
import ProtectedRoute from '@/components/ProtectedRoute';
import { Loader2 } from 'lucide-react';

// Pages
import LandingPage from '@/pages/LandingPage';
import CategoriesPage from '@/pages/CategoriesPage';
import PublicPoliciesPage from '@/pages/PublicPoliciesPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import Dashboard from '@/pages/Dashboard';
import PoliciesPage from '@/pages/PoliciesPage';
import PolicyDetailPage from '@/pages/PolicyDetailPage';
import SavedPoliciesPage from '@/pages/SavedPoliciesPage';
import ComparePage from '@/pages/ComparePage';
import ProfilePage from '@/pages/ProfilePage';
import AIRecommendationsPage from '@/pages/AIRecommendationsPage';

/* ── Auth-aware route helpers ───────────────────────────────────── */

const AuthLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

/** "/" — landing page for guests, /dashboard for logged-in users */
const RootRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoader />;
  return user ? <Navigate to="/dashboard" replace /> : <LandingPage />;
};

/** /login, /register — redirect to /dashboard when already authenticated */
const PublicOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <AuthLoader />;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

/* ── App ─────────────────────────────────────────────────────────── */

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="App">
          <Routes>
            {/* Root — auth-aware redirect */}
            <Route path="/" element={<RootRoute />} />

            {/* Public-only (bounce to /dashboard when logged in) */}
            <Route path="/login"    element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
            <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />

            {/* Always-public informational pages */}
            <Route path="/categories"       element={<CategoriesPage />} />
            <Route path="/policies-explore" element={<PublicPoliciesPage />} />

            {/* Protected — require authentication */}
            <Route path="/dashboard"          element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/policies"           element={<ProtectedRoute><PoliciesPage /></ProtectedRoute>} />
            <Route path="/policies/:id"       element={<ProtectedRoute><PolicyDetailPage /></ProtectedRoute>} />
            <Route path="/saved"              element={<ProtectedRoute><SavedPoliciesPage /></ProtectedRoute>} />
            <Route path="/compare"            element={<ProtectedRoute><ComparePage /></ProtectedRoute>} />
            <Route path="/ai-recommendations" element={<ProtectedRoute><AIRecommendationsPage /></ProtectedRoute>} />
            <Route path="/profile"            element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toaster position="top-right" richColors />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;