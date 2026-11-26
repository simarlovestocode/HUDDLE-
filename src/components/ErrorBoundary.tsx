import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        display = `Permission or database error (${parsed.operationType} on ${parsed.path}): ${parsed.error}`;
      }
    } catch {
      // plain error string
    }
    return { hasError: true, message: display };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0D0D0F] text-[#F5F5F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1E1E21] border border-[#303035] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#FF5722]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-bold">Something went wrong</h1>
            </div>
            <p className="text-sm text-[#A1A1AA] leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-medium transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload HUDDLE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
