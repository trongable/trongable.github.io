import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react'
import { computeHighlightColor, normalizeHex, isValidHex } from '@/utils/colorUtils'

export type ThemePresetId = 'yellow' | 'purple' | 'teal' | 'pink'
export type ThemeId = ThemePresetId | 'custom'

export interface ThemeColor {
  id: ThemeId
  name: string
  primary: string
  highlight: string
}

export const THEME_PALETTES: Record<ThemePresetId, ThemeColor> = {
  yellow: {
    id: 'yellow',
    name: 'Volt Yellow',
    primary: '#e2f872',
    highlight: '#f5ff9e',
  },
  purple: {
    id: 'purple',
    name: 'Purple',
    primary: '#d4adf0',
    highlight: '#eddcf9',
  },
  teal: {
    id: 'teal',
    name: 'Teal',
    primary: '#83d4d4',
    highlight: '#afe5e5',
  },
  pink: {
    id: 'pink',
    name: 'Muted Pink',
    primary: '#f2c7d7',
    highlight: '#f8dde7',
  },
}

export const THEME_IDS: ThemePresetId[] = ['yellow', 'purple', 'teal', 'pink']

export const DEFAULT_THEME: ThemeColor = THEME_PALETTES.yellow

export interface ThemeContextValue {
  currentTheme: ThemeColor
  randomizeTheme: () => void
  initializeRandomHomeTheme: () => void
  setTheme: (id: ThemeId | 'green') => void
  setCustomColor: (primaryHex: string, highlightHex?: string) => void
  isThemeLocked: boolean
  setIsThemeLocked: React.Dispatch<React.SetStateAction<boolean>>
}

const ThemeContext = createContext<ThemeContextValue>({
  currentTheme: DEFAULT_THEME,
  randomizeTheme: () => {},
  initializeRandomHomeTheme: () => {},
  setTheme: () => {},
  setCustomColor: () => {},
  isThemeLocked: false,
  setIsThemeLocked: () => {},
})

export const ThemeProvider: React.FC<{
  children: React.ReactNode
  initialTheme?: ThemeId | 'green'
}> = ({
  children,
  initialTheme,
}) => {
  const hasExplicitInitialTheme = initialTheme !== undefined
  const [currentTheme, setCurrentTheme] = useState<ThemeColor>(() => {
    const resolved = initialTheme ?? 'yellow'
    const canonical = (resolved === 'green' ? 'teal' : resolved) as ThemeId
    if (canonical !== 'custom' && THEME_PALETTES[canonical]) {
      return THEME_PALETTES[canonical]
    }
    return DEFAULT_THEME
  })
  const [isThemeLocked, setIsThemeLocked] = useState(false)
  const isThemeLockedRef = useRef(isThemeLocked)
  isThemeLockedRef.current = isThemeLocked
  const hasInitializedHomeThemeRef = useRef(hasExplicitInitialTheme)
  const hasExplicitSelectionRef = useRef(hasExplicitInitialTheme)

  const setTheme = useCallback((id: ThemeId | 'green') => {
    const canonical = (id === 'green' ? 'teal' : id) as ThemeId
    if (canonical !== 'custom' && THEME_PALETTES[canonical]) {
      hasExplicitSelectionRef.current = true
      setCurrentTheme(THEME_PALETTES[canonical])
    }
  }, [])

  const setCustomColor = useCallback((primaryHex: string, highlightHex?: string) => {
    const cleanPrimary = normalizeHex(primaryHex)
    if (!cleanPrimary) return
    const cleanHighlight =
      highlightHex && isValidHex(highlightHex)
        ? normalizeHex(highlightHex)!
        : computeHighlightColor(cleanPrimary)

    hasExplicitSelectionRef.current = true
    setCurrentTheme({
      id: 'custom',
      name: 'Custom',
      primary: cleanPrimary,
      highlight: cleanHighlight,
    })
  }, [])

  // Randomly pick a new color different from the current one (unless theme is locked)
  const randomizeTheme = useCallback(() => {
    if (isThemeLockedRef.current) return
    setCurrentTheme((prev) => {
      const candidates = THEME_IDS.filter((id) => id !== prev.id)
      const nextId = candidates[Math.floor(Math.random() * candidates.length)]
      return THEME_PALETTES[nextId]
    })
  }, [])

  // Randomly pick an initial preset theme once on home page load (unless explicitly set or locked)
  const initializeRandomHomeTheme = useCallback(() => {
    if (
      hasInitializedHomeThemeRef.current ||
      hasExplicitSelectionRef.current ||
      isThemeLockedRef.current
    ) {
      return
    }
    hasInitializedHomeThemeRef.current = true
    const nextId = THEME_IDS[Math.floor(Math.random() * THEME_IDS.length)]
    setCurrentTheme(THEME_PALETTES[nextId])
  }, [])

  // Propagate custom CSS variables to document root
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--theme-primary', currentTheme.primary)
      document.documentElement.style.setProperty('--theme-highlight', currentTheme.highlight)
    }
  }, [currentTheme])

  const value = useMemo(
    () => ({
      currentTheme,
      randomizeTheme,
      initializeRandomHomeTheme,
      setTheme,
      setCustomColor,
      isThemeLocked,
      setIsThemeLocked,
    }),
    [currentTheme, randomizeTheme, initializeRandomHomeTheme, setTheme, setCustomColor, isThemeLocked]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export const useTheme = (): ThemeContextValue => {
  return useContext(ThemeContext)
}
