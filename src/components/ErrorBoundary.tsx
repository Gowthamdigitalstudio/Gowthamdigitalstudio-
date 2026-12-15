import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Studio ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#101010] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#1C1C1C] border border-[#D4AF37]/30 rounded-xl p-8 text-center">
            <p className="text-xs tracking-widest text-[#D4AF37] uppercase mb-3">
              GOWTHAM DIGITAL STUDIOS
            </p>
            <h2 className="font-display text-3xl font-semibold text-white mb-3">
              Something needs attention
            </h2>
            <p className="text-sm text-neutral-300 mb-6 leading-relaxed">
              We encountered an unexpected issue while loading this view. Your saved work remains
              safe.
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="px-6 py-2.5 bg-[#D4AF37] text-[#101010] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] transition-colors whitespace-nowrap"
            >
              Reload Studio
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
