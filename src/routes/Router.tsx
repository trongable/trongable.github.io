import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react'
import { RouteLocation, parseLocation } from '@/routes/routeLocation'

export type { RouteLocation }
export { parseLocation }

export type RoutePath = '/' | '/about' | '/marbles' | '/more' | '/angel' | '/gallery' | '/ui-catalog'

export interface RouterContextType {
  currentPath: string
  search: string
  queryParams: Record<string, string>
  navigate: (path: string) => void
}

const RouterContext = createContext<RouterContextType>({
  currentPath: '/',
  search: '',
  queryParams: {},
  navigate: () => {},
})

export const RouterProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [locationState, setLocationState] = useState<RouteLocation>(() => parseLocation())

  useEffect(() => {
    const handlePopState = () => {
      setLocationState(parseLocation())
    }

    window.addEventListener('popstate', handlePopState)
    window.addEventListener('hashchange', handlePopState)

    return () => {
      window.removeEventListener('popstate', handlePopState)
      window.removeEventListener('hashchange', handlePopState)
    }
  }, [])

  const navigate = useCallback((path: string) => {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      window.open(path, '_blank', 'noopener,noreferrer')
      return
    }

    // Use hash for GitHub Pages to ensure zero 404 reload issues
    window.location.hash = `#${path.startsWith('/') ? path : `/${path}`}`
    setLocationState(parseLocation())
    window.scrollTo(0, 0)
  }, [])

  const value = useMemo(
    () => ({
      currentPath: locationState.currentPath,
      search: locationState.search,
      queryParams: locationState.queryParams,
      navigate,
    }),
    [locationState.currentPath, locationState.search, locationState.queryParams, navigate]
  )

  return (
    <RouterContext.Provider value={value}>
      {children}
    </RouterContext.Provider>
  )
}

export const useRouter = () => useContext(RouterContext)
