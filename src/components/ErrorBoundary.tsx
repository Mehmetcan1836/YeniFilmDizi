import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Beklenmeyen bir hata oluştu.' };
  }

  componentDidCatch(error: Error) {
    console.error('Uygulama hatası:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0b0d10] text-neutral-100 p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#13161c] border border-white/10 p-8 text-center">
            <h1 className="font-display text-2xl font-bold mb-2">Bir şeyler ters gitti</h1>
            <p className="text-sm text-neutral-400 mb-6 leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#e53935] hover:bg-[#f04a46] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
