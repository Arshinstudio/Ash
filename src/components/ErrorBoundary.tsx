import React from 'react';
import { Flame, RefreshCw } from 'lucide-react';
import { auth } from '../lib/firebase';
import { logTechnicalError } from '../services/firestoreDating';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMessage = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(displayMessage) as { error?: string };
      if (parsed?.error) {
        displayMessage = parsed.error;
      }
    } catch {
      // plain string error
    }
    return { hasError: true, message: displayMessage };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    const uid = auth.currentUser?.uid;
    if (uid) {
      void logTechnicalError(
        uid,
        `ErrorBoundary:${info.componentStack?.slice(0, 40) || 'UI'}`,
        error.message || 'Uncaught UI error'
      );
    }
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-[#1A1A2E] text-[#F0F0FF] p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#232342] border border-[#3A3A5C] p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FF6B9D]/15 text-[#FF6B9D] flex items-center justify-center">
              <Flame className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold">Something went wrong</h2>
            <p className="text-sm text-[#9B9BC0] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-3 rounded-2xl font-bold text-white inline-flex items-center justify-center gap-2 cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
            >
              <RefreshCw className="w-4 h-4" />
              Reload ASH
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
