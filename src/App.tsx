import React, { Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';

function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstErr) {
      await new Promise((resolve) => setTimeout(resolve, 450));
      try {
        return await factory();
      } catch {
        throw firstErr;
      }
    }
  });
}

const AuthPage = lazyWithRetry(() => import('./components/AuthPage').then((m) => ({ default: m.AuthPage })));
const Dashboard = lazyWithRetry(() => import('./components/Dashboard').then((m) => ({ default: m.Dashboard })));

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
  const { user, profile, loading, isAuthReady, profileMissingConfirmed, retryProfileLoad, explicitSignOut } = useAuth();

  if (!isAuthReady || loading) {
    return <ScreenLoader />;
  }

  // Keep authenticated users out of the login/register bounce if profile load only hit a network hiccup
  if (user && !profile && !profileMissingConfirmed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-200 px-4">
        <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/30 p-6 text-center space-y-4">
          <div className="w-10 h-10 mx-auto border-4 border-amber-500/25 border-t-amber-400 rounded-full animate-spin" />
          <div>
            <p className="text-sm font-bold text-amber-200">
              መረጃዎን በማገናኘት ላይ... / Reconnecting...
            </p>
            <p className="text-xs text-slate-400 mt-1">
              ኢንተርኔት ግንኙነትዎን እየጠበቀ ነው፤ ከሲስተሙ አልወጡም።
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void retryProfileLoad()}
              className="flex-1 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl cursor-pointer transition"
            >
              እንደገና ሞክር / Retry
            </button>
            <button
              type="button"
              onClick={() => void explicitSignOut()}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition"
            >
              ውጣ / Sign Out
            </button>
          </div>
        </div>
      </div>
    );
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
