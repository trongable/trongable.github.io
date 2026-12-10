/**
 * SSR-safe `localStorage` and URL query parameter persistence helpers.
 */

export function safeGetStorageItem(storageKey: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(storageKey)
  } catch {
    return null
  }
}

export function safeSetStorageItem(storageKey: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey, value)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function safeRemoveStorageItem(storageKey: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(storageKey)
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Reads an initial boolean preference from explicit prop, URL query params, or `localStorage`.
 */
export function readStoredBoolean(
  initial: boolean | undefined,
  queryKeys: string[],
  storageKey: string,
  fallback: boolean
): boolean {
  if (typeof initial === 'boolean') return initial
  if (typeof window === 'undefined') return fallback

  try {
    const queryParams = new URLSearchParams(window.location.search)
    for (const key of queryKeys) {
      const val = queryParams.get(key)
      if (val === 'true' || val === '1') return true
      if (val === 'false' || val === '0') return false
    }

    const stored = window.localStorage.getItem(storageKey)
    if (stored === 'true') return true
    if (stored === 'false') return false
  } catch {
    // Ignore localStorage / window access errors
  }
  return fallback
}

/**
 * Reads an initial enum preference from explicit prop, URL query params, or `localStorage`.
 */
export function readStoredEnum<T extends string>(
  initial: T | undefined,
  validValues: readonly T[],
  queryKeys: string[],
  storageKey: string,
  fallback: T
): T {
  if (initial && validValues.includes(initial)) return initial
  if (typeof window === 'undefined') return fallback

  try {
    const queryParams = new URLSearchParams(window.location.search)
    for (const key of queryKeys) {
      const val = queryParams.get(key) as T | null
      if (val && validValues.includes(val)) return val
    }

    const stored = window.localStorage.getItem(storageKey) as T | null
    if (stored && validValues.includes(stored)) return stored
  } catch {
    // Ignore localStorage / window access errors
  }
  return fallback
}
