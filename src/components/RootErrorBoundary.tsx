import React from 'react'

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

/**
 * Top-level React error boundary providing diagnostic recovery UI for unhandled render errors.
 */
export class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[ANTIGRAVITY CRITICAL ERROR]', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#1c1b22] text-[#ff0055] p-6 font-mono select-none">
          <div className="max-w-md w-full border border-[#ff0055]/40 rounded-xl p-5 bg-[#131217] shadow-2xl">
            <span className="text-xs uppercase tracking-widest block font-bold text-[#ff0055] mb-2">
              ⚠️ Diagnostic Recovery Error
            </span>
            <p className="text-xs text-[var(--theme-primary)]/80 mb-4">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null })
                window.location.reload()
              }}
              className="px-3 py-1.5 rounded border border-[#ff0055]/50 hover:bg-[#ff0055]/20 text-xs font-semibold text-[#ff0055] cursor-pointer transition-colors"
            >
              ↺ Reload Application
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
