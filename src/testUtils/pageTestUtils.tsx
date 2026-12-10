import React from 'react'
import { useRouter } from '@/routes/Router'

/**
 * Exposes active router `currentPath` and `search` attributes for page-navigation tests.
 */
export const LocationWatcher: React.FC = () => {
  const { currentPath, search } = useRouter()
  return <div data-testid="location-watcher" data-path={currentPath} data-search={search} />
}
