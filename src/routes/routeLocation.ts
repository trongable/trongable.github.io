export interface RouteLocation {
  currentPath: string
  search: string
  queryParams: Record<string, string>
}

/**
 * Pure location parser combining hash-route search params (`#/?tuner=true`)
 * with `window.location.search` for GitHub Pages static hash routing.
 */
export function parseRouteLocationFromParts(
  hash: string,
  pathname: string,
  windowSearch: string
): RouteLocation {
  let rawPath = ''
  let hashSearch = ''

  if (hash.startsWith('#/')) {
    const raw = hash.slice(1) // e.g. '/about' or '/?halo=true'
    const qIndex = raw.indexOf('?')
    if (qIndex !== -1) {
      rawPath = raw.slice(0, qIndex) || '/'
      hashSearch = raw.slice(qIndex)
    } else {
      rawPath = raw || '/'
    }
  } else {
    rawPath = pathname.replace(/\/$/, '') || '/'
  }

  const searchParams = new URLSearchParams(windowSearch)
  if (hashSearch) {
    const hashParams = new URLSearchParams(hashSearch)
    hashParams.forEach((val, key) => searchParams.set(key, val))
  }

  const queryParams: Record<string, string> = {}
  searchParams.forEach((val, key) => {
    queryParams[key] = val
  })

  const fullSearch = searchParams.toString() ? `?${searchParams.toString()}` : ''

  return {
    currentPath: rawPath === '' ? '/' : rawPath,
    search: fullSearch,
    queryParams,
  }
}

export function parseLocation(): RouteLocation {
  if (typeof window === 'undefined') {
    return { currentPath: '/', search: '', queryParams: {} }
  }
  return parseRouteLocationFromParts(
    window.location.hash,
    window.location.pathname,
    window.location.search
  )
}
