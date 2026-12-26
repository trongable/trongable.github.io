import React, { Suspense, lazy } from 'react'
import { RouterProvider, useRouter } from '@/routes/Router'
import { ThemeProvider } from '@/context/ThemeContext'
import { SoundProvider } from '@/context/SoundContext'
import { SoundToggle } from '@/components/SoundToggle'
import { RootErrorBoundary } from '@/components/RootErrorBoundary'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { AngelContainerProvider } from '@/features/angel/AngelContainerContext'
import { DebugDistanceProvider } from '@/context/DebugDistanceContext'
import { CyberTerminalLine } from '@/features/tuner/CyberTerminalLine'
import { HomePage } from '@/pages/HomePage'
import { AboutPage } from '@/pages/AboutPage'
import { MarblesPage } from '@/pages/MarblesPage'
import { MorePage } from '@/pages/MorePage'
import { GalleryPage } from '@/pages/GalleryPage'
import { UiCatalogPage } from '@/pages/internal/UiCatalogPage'

export { RootErrorBoundary }

const AngelPage = lazy(() =>
  import('@/pages/AngelPage').then((mod) => ({ default: mod.AngelPage }))
)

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
