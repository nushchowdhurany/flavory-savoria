'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string; path?: string };
        if (parsed.error) {
          friendly = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'database'})`;
        }
      } catch {
        // plain error string
      }

      return (
        <div className="min-h-screen bg-[#11100F] text-[#F6EFE5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1B1715] border border-[#C69A55]/30 rounded-xl p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-[#C69A55] mx-auto mb-4" />
            <h2 className="font-display text-2xl font-semibold mb-2">Something Interrupted Your Experience</h2>
            <p className="text-sm text-[#B9ADA1] mb-6 leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 bg-[#C69A55] text-[#11100F] font-semibold px-5 py-2.5 rounded-lg hover:bg-[#E6BE7A] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
