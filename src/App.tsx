import React, { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';

const AuthPage = lazy(() => import('./components/AuthPage').then((m) => ({ default: m.AuthPage })));
const Dashboard = lazy(() => import('./components/Dashboard').then((m) => ({ default: m.Dashboard })));

const ScreenLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-200 px-4">
    <div className="w-12 h-12 border-4 border-amber-500/25 border-t-amber-400 rounded-full animate-spin mb-4" />
    <p className="text-sm font-bold text-amber-200 tracking-wide text-center">
      ቤጉ እንግዳ | Begu Engeda
    </p>
    <p className="text-xs text-slate-400 mt-1">በመጫን ላይ... / Loading...</p>
  </div>
);

function AppContent() {
  const { user, profile, loading, isAuthReady } = useAuth();

  if (!isAuthReady || loading) {
    return <ScreenLoader />;
  }

  return (
    <Suspense fallback={<ScreenLoader />}>
      {!user || !profile ? <AuthPage /> : <Dashboard />}
    </Suspense>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
