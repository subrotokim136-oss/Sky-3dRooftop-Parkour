import React from 'react';

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  public override state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected startup error.',
    };
  }

  public override componentDidCatch(error: Error): void {
    console.error('Sky Rooftop Parkour boundary caught error:', error);
  }

  public override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        data-testid="app-error-boundary"
        className="fixed inset-0 z-50 bg-gradient-to-b from-[#0ea5e9] to-[#0f172a] flex items-center justify-center p-4 select-none"
      >
        <div className="w-full max-w-sm bg-[#f8fafc] border-[3px] border-[#0f172a] rounded-3xl p-6 text-center text-[#0f172a] shadow-[0_8px_0_#0f172a]">
          <h1 className="font-display text-2xl font-black tracking-wide">
            STARTUP RECOVERED
          </h1>
          <p className="mt-2 text-xs font-bold text-[#475569] leading-relaxed">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="arcade-btn cursor-pointer mt-5 w-full py-3 rounded-2xl bg-[#facc15] hover:bg-[#fde047] text-[#0f172a] border-[3px] border-[#0f172a] font-display text-base font-black tracking-wide"
          >
            RELOAD GAME
          </button>
        </div>
      </div>
    );
  }
}
