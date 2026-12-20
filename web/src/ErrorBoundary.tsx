import { Component, ReactNode } from 'react';
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  componentDidCatch(e: Error, info: unknown) { console.error('MakeAI crashed:', e, info); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="make-card max-w-md mx-auto mt-16 p-8 text-center">
        <h2 className="text-lg font-extrabold">Something went wrong</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 break-words">{this.state.error.message}</p>
        <div className="mt-5 flex justify-center gap-2">
          <a href="/" className="make-btn make-btn-secondary">Home</a>
          <button className="make-btn make-btn-primary" onClick={() => location.reload()}>Reload</button>
        </div>
      </div>
    );
  }
}
