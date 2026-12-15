import React from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { RouterProvider, useRouter } from '@/routes/Router'
import { ThemeProvider, type ThemeId } from '@/context/ThemeContext'
import { SoundProvider } from '@/context/SoundContext'
import { DebugDistanceProvider } from '@/context/DebugDistanceContext'
import { TunerProvider } from '@/features/tuner/TunerContext'
import { AngelContainerProvider } from '@/features/angel/AngelContainerContext'

/**
 * Exposes active router `currentPath` and `search` attributes for page-navigation tests.
 */
export const LocationWatcher: React.FC = () => {
  const { currentPath, search } = useRouter()
  return <div data-testid="location-watcher" data-path={currentPath} data-search={search} />
}

export interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  initialTheme?: ThemeId | 'green'
  includeSound?: boolean
  includeDebugDistance?: boolean
  includeTuner?: boolean
  includeAngelContainer?: boolean
  withLocationWatcher?: boolean
}

/**
 * Renders a React tree inside `RouterProvider` + `ThemeProvider` and optional app providers.
 */
export function renderWithProviders(
  ui: React.ReactElement,
  {
    initialTheme,
    includeSound = false,
    includeDebugDistance = false,
    includeTuner = false,
    includeAngelContainer = false,
    withLocationWatcher = false,
    ...renderOptions
  }: RenderWithProvidersOptions = {}
) {
  let wrapped = (
    <>
      {ui}
      {withLocationWatcher ? <LocationWatcher /> : null}
    </>
  )
  if (includeAngelContainer) {
    wrapped = <AngelContainerProvider>{wrapped}</AngelContainerProvider>
  }
  if (includeTuner) {
    wrapped = <TunerProvider>{wrapped}</TunerProvider>
  }
  if (includeDebugDistance) {
    wrapped = <DebugDistanceProvider>{wrapped}</DebugDistanceProvider>
  }
  if (includeSound) {
    wrapped = <SoundProvider>{wrapped}</SoundProvider>
  }
  const tree = (
    <RouterProvider>
      <ThemeProvider initialTheme={initialTheme}>{wrapped}</ThemeProvider>
    </RouterProvider>
  )
  return render(tree, renderOptions)
}
