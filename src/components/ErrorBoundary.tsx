import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  recovering: boolean;
}

const CHUNK_RELOAD_KEY = 'begu_chunk_reload_at_v1';

function isChunkLoadError(error: Error | null): boolean {
  if (!error) return false;
  const msg = String(error.message || error.name || '').toLowerCase();
  return (
    msg.includes('loading chunk') ||
    msg.includes('chunkloaderror') ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('unable to preload css')
  );
}

async function clearAppCachesOnly(): Promise<void> {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
  } catch {
    // Ignore cache API errors
  }
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => {})));
    }
  } catch {
    // Ignore SW update errors
  }
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, recovering: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error, recovering: false };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    try {
      const isProd = Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);
      if (!isProd && typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error('Uncaught error:', error, errorInfo);
      }

      if (isChunkLoadError(error) && typeof window !== 'undefined') {
        let lastReload = 0;
        try {
          lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
        } catch {
          lastReload = 0;
        }
        // Auto-clear stale caches and reload once (guarded to avoid infinite loops)
        if (Date.now() - lastReload > 15_000) {
          try {
            window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          } catch {
            // Ignore sessionStorage restrictions
          }
          this.setState({ recovering: true });
          void clearAppCachesOnly().finally(() => {
            window.location.reload();
          });
        }
      }
    } catch {
      // Never throw inside componentDidCatch
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, recovering: false });
  };

  handleReload = () => {
    this.setState({ recovering: true });
    void clearAppCachesOnly().finally(() => {
      try {
        window.location.reload();
      } catch {
        this.setState({ hasError: false, error: null, recovering: false });
      }
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.state.recovering) {
        return (
          <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-950 text-slate-100">
            <div className="w-10 h-10 border-4 border-amber-500/25 border-t-amber-400 rounded-full animate-spin mb-4" />
            <p className="text-sm font-bold text-amber-200">ሲስተሙ በራሱ እየተስተካከለ ነው...</p>
            <p className="text-xs text-slate-400 mt-1">Updating application...</p>
          </div>
        );
      }

      const isChunkErr = isChunkLoadError(this.state.error);
      let messageAm = isChunkErr
        ? 'አዲስ የሲስተም ማሻሻያ ተጭኗል። እባክዎ ገጹን እንደገና ይጫኑ።'
        : 'ያልተጠበቀ ችግር ተከስቷል። እባክዎ እንደገና ይሞክሩ ወይም ገጹን ያድሱ።';
      let messageEn = isChunkErr
        ? 'A newer version of the app is available. Please reload to continue.'
        : 'Something went wrong. Please retry or reload the page.';
      try {
        const rawMsg = String(this.state.error?.message || '');
        if (rawMsg.startsWith('{')) {
          const parsed = JSON.parse(rawMsg);
          if (parsed?.error && String(parsed.error).includes('insufficient permissions')) {
            messageAm = 'ይህን ተግባር ለመፈጸም ፈቃድ የለዎትም። እባክዎ አስተዳዳሪውን ያነጋግሩ።';
            messageEn = "You don't have permission to perform this action. Please contact the administrator.";
          }
        }
      } catch {
        // Not a JSON error
      }

      const safeErrorHint = (() => {
        if (!this.state.error) return '';
        const name = String(this.state.error.name || 'Error').replace(/[^\w\s-]/g, '').slice(0, 32);
        const msg = String(this.state.error.message || '')
          .replace(/https?:\/\/\S+/g, '[url]')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 110);
        if (!msg || msg.startsWith('{')) return name;
        return `${name}: ${msg}`;
      })();

      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-950 text-slate-100">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-500/30 p-6 text-center shadow-2xl space-y-4">
            <div>
              <h2 className="text-xl font-bold text-amber-300 mb-2">
                የሲስተም መስተጓጎል / Application Recovery
              </h2>
              <p className="text-sm text-slate-200 mb-1.5 leading-relaxed">{messageAm}</p>
              <p className="text-xs text-slate-400">{messageEn}</p>
              {safeErrorHint && (
                <p className="mt-3 px-3 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] font-mono text-amber-200/80 break-words">
                  {safeErrorHint}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              {!isChunkErr && (
                <button
                  type="button"
                  className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold rounded-xl border border-slate-700 transition cursor-pointer"
                  onClick={this.handleRetry}
                >
                  እንደገና ሞክር / Retry
                </button>
              )}
              <button
                type="button"
                className="flex-1 px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition cursor-pointer"
                onClick={this.handleReload}
              >
                እንደገና ጫን / Reload
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
