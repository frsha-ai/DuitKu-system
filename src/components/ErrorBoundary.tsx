import React from 'react';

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
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-gutter-xl bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
          <div className="max-w-lg w-full rounded-xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 backdrop-blur-xl border border-light-error/40 p-gutter-xl shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm text-light-error dark:text-dark-error">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">error</span>
              <h1 className="font-headline text-title-lg">Something went wrong</h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="self-start px-gutter-lg py-gutter-sm rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg"
            >
              Reload Duitku
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
