import React from 'react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    try {
      const isProd = Boolean((import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD);
      if (!isProd && typeof console !== 'undefined' && typeof console.error === 'function') {
        console.error('Uncaught error:', error, errorInfo);
      }
    } catch {
      // Never throw inside componentDidCatch
    }
  }

  handleReload = () => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, error: null });
    }
  };

  render() {
    if (this.state.hasError) {
      let messageAm = 'ያልተጠበቀ ችግር ተከስቷል። እባክዎ ገጹን እንደገና ይጫኑ።';
      let messageEn = 'Something went wrong. Please reload the page.';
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

      return (
        <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-950 text-slate-100">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-amber-500/30 p-6 text-center shadow-2xl">
            <h2 className="text-xl font-bold text-amber-300 mb-2">
              የሲስተም መስተጓጎል / Application Recovery
            </h2>
            <p className="text-sm text-slate-200 mb-1.5 leading-relaxed">{messageAm}</p>
            <p className="text-xs text-slate-400 mb-5">{messageEn}</p>
            <button
              type="button"
              className="w-full px-4 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl transition cursor-pointer"
              onClick={this.handleReload}
            >
              እንደገና ጫን / Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
