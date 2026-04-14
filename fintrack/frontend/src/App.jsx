import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';

// Eagerly loaded (critical path)
import AppLayout      from './components/shared/AppLayout';
import LandingPage    from './pages/LandingPage';
import LoginPage      from './pages/auth/LoginPage';
import RegisterPage   from './pages/auth/RegisterPage';
import { LoadingPage } from './components/shared/UI';

// Lazily loaded (code-split per route — saves ~40% initial bundle)
const DashboardPage     = lazy(() => import('./pages/DashboardPage'));
const ExpensesPage      = lazy(() => import('./pages/ExpensesPage'));
const BudgetPage        = lazy(() => import('./pages/BudgetPage'));
const DebtPage          = lazy(() => import('./pages/DebtPage'));
const InvestmentsPage   = lazy(() => import('./pages/InvestmentsPage'));
const GoalsPage         = lazy(() => import('./pages/GoalsPage'));
const MonthlyPage       = lazy(() => import('./pages/MonthlyPage'));
const SettingsPage      = lazy(() => import('./pages/SettingsPage'));
const ForgotPasswordPage= lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const NotFoundPage      = lazy(() => import('./pages/NotFoundPage'));

import '@/styles/globals.css';

// ── React Query client ────────────────────────────────────
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 2,   // 2 minutes
      gcTime:    1000 * 60 * 10,   // 10 minutes
      refetchOnWindowFocus: false,
    },
    mutations: {
      onError: (err) => {
        console.error('Mutation error:', err?.response?.data?.message || err.message);
      },
    },
  },
});

// ── Route guards ──────────────────────────────────────────
function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function PublicRoute({ children }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

// ── Toast config ──────────────────────────────────────────
const toastConfig = {
  position: 'top-right',
  toastOptions: {
    style: {
      background: '#1a2030',
      color: '#e8eaf6',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '10px',
      fontSize: '13.5px',
      fontFamily: 'DM Sans, sans-serif',
    },
    success: { iconTheme: { primary: '#4ade80', secondary: '#0f1117' }, duration: 3000 },
    error:   { iconTheme: { primary: '#f87171', secondary: '#0f1117' }, duration: 4000 },
    loading: { iconTheme: { primary: '#6c63ff', secondary: '#0f1117' } },
  },
};

// ── App ───────────────────────────────────────────────────
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Toaster {...toastConfig} />
        <Suspense fallback={<LoadingPage />}>
          <Routes>
            {/* ── Public routes ── */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login"
              element={<PublicRoute><LoginPage /></PublicRoute>}
            />
            <Route path="/register"
              element={<PublicRoute><RegisterPage /></PublicRoute>}
            />
            <Route path="/forgot-password"
              element={<PublicRoute><ForgotPasswordPage /></PublicRoute>}
            />
            <Route path="/reset-password"
              element={<PublicRoute><ResetPasswordPage /></PublicRoute>}
            />

            {/* ── Protected routes (all inside AppLayout) ── */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard"   element={<DashboardPage />} />
              <Route path="expenses"    element={<ExpensesPage />} />
              <Route path="budget"      element={<BudgetPage />} />
              <Route path="debt"        element={<DebtPage />} />
              <Route path="investments" element={<InvestmentsPage />} />
              <Route path="goals"       element={<GoalsPage />} />
              <Route path="monthly"     element={<MonthlyPage />} />
              <Route path="settings"    element={<SettingsPage />} />
            </Route>

            {/* ── 404 — shown for any unmatched path ── */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
