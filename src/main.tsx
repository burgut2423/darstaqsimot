import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

class AppErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  constructor(props: ErrorBoundaryProps) {
    super(props);
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Kutilmagan xatolik yuz berdi',
    };
  }

  handleResetStorage = () => {
    try {
      localStorage.removeItem('maktab_pq3271_state_v2');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-slate-900">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-sm space-y-4">
            <h1 className="text-lg font-bold text-slate-900">
              Ilovani yuklashda xatolik yuz berdi
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Brauzer xotirasidagi eski maʼlumotlar tufayli xatolik chiqqan boʻlishi mumkin.
              Quyidagi tugma orqali xotirani tozalab sahifani qayta yuklang.
            </p>
            {this.state.errorMessage && (
              <div className="text-[11px] font-mono bg-slate-100 border border-slate-200 rounded-lg p-2.5 text-rose-700 break-words">
                {this.state.errorMessage}
              </div>
            )}
            <button
              type="button"
              onClick={this.handleResetStorage}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              Xotirani tozalab qayta yuklash
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
