import React, { Suspense, lazy } from 'react'
import { RouterProvider, useRouter } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { SoundProvider } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { AngelContainerProvider } from '@/features/angel/AngelContainerContext'
import { DebugDistanceProvider } from '@/context/DebugDistanceContext'
import { CyberTerminalLine } from '@/features/tuner/CyberTerminalLine'
import { HomePage } from '@/pages/HomePage'
import { AboutPage } from '@/pages/AboutPage'
import { MarblesPage } from '@/pages/MarblesPage'
import { MorePage } from '@/pages/MorePage'
import { GalleryPage } from '@/pages/GalleryPage'
import { BismuthPage } from '@/pages/BismuthPage'
import { UiCatalogPage } from '@/pages/internal/UiCatalogPage'

const AngelPage = lazy(() =>
  import('@/pages/AngelPage').then((mod) => ({ default: mod.AngelPage }))
)

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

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

const AppContent: React.FC = () => {
  const { currentPath } = useRouter()

  const renderCurrentPage = () => {
    switch (currentPath) {
      case '/about':
        return <AboutPage />
      case '/marbles':
        return <MarblesPage />
      case '/more':
        return <MorePage />
      case '/angel':
        return (
          <Suspense
            fallback={
              <main className="w-full h-full min-h-dvh bg-[#1c1b22] flex items-center justify-center font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)]">
                loading angel builder...
              </main>
            }
          >
            <AngelPage />
          </Suspense>
        )
      case '/gallery':
        return <GalleryPage />
      case '/bismuth':
        return <BismuthPage />
      case '/ui-catalog':
        return <UiCatalogPage />
      case '/':
      default:
        return <HomePage />
    }
  }

  return (
    <div className="relative w-full h-full min-h-dvh bg-[#1c1b22] text-[var(--theme-primary)] font-sans selection:bg-neutral-800">
      <SoundToggle />
      {renderCurrentPage()}
    </div>
  )
}

export const App: React.FC = () => {
  return (
    <RootErrorBoundary>
      <RouterProvider>
        <ThemeProvider>
          <SoundProvider>
            <TunerProvider>
              <AngelContainerProvider>
                <DebugDistanceProvider>
                  <AppContent />
                  <CyberTerminalLine />
                </DebugDistanceProvider>
              </AngelContainerProvider>
            </TunerProvider>
          </SoundProvider>
        </ThemeProvider>
      </RouterProvider>
    </RootErrorBoundary>
  )
}

export default App
