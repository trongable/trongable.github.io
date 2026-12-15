import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useRouter } from '@/routes/Router'
import {
  persistTunerVisibility,
  readInitialTunerVisibility,
} from '@/features/tuner/tunerStorage'

export interface TunerContextValue {
  isTunerVisible: boolean
  setIsTunerVisible: React.Dispatch<React.SetStateAction<boolean>>
  toggleTuner: (visible?: boolean) => void
  isTerminalOpen: boolean
  setIsTerminalOpen: React.Dispatch<React.SetStateAction<boolean>>
  isStandAlone?: boolean
}

const defaultTunerContextValue: TunerContextValue = {
  isTunerVisible: false,
  setIsTunerVisible: () => {},
  toggleTuner: () => {},
  isTerminalOpen: false,
  setIsTerminalOpen: () => {},
  isStandAlone: true,
}

const TunerContext = createContext<TunerContextValue>(defaultTunerContextValue)

export const TunerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { queryParams } = useRouter()
  const [isTerminalOpen, setIsTerminalOpen] = useState(false)

  const [isTunerVisible, setIsTunerVisibleState] = useState<boolean>(() =>
    readInitialTunerVisibility(queryParams)
  )
  const isTunerVisibleRef = useRef(isTunerVisible)
  isTunerVisibleRef.current = isTunerVisible

  // Synchronize state with localStorage
  const setIsTunerVisible: React.Dispatch<React.SetStateAction<boolean>> = useCallback((action) => {
    setIsTunerVisibleState((prev) => {
      const next = typeof action === 'function' ? action(prev) : action
      persistTunerVisibility(next)
      return next
    })
  }, [])

  const toggleTuner = useCallback(
    (explicit?: boolean) => {
      setIsTunerVisible((prev) => (typeof explicit === 'boolean' ? explicit : !prev))
    },
    [setIsTunerVisible]
  )

  // Attach console command helpers for backward compatibility
  useEffect(() => {
    const win = window
    win.tuner = () => {
      const next = !isTunerVisibleRef.current
      toggleTuner()
      return `Tuner visibility: ${next}`
    }
    win.hideTuner = () => {
      setIsTunerVisible(false)
      return 'Tuner hidden'
    }

    return () => {
      delete win.tuner
      delete win.hideTuner
    }
  }, [toggleTuner, setIsTunerVisible])

  const value = useMemo(
    () => ({
      isTunerVisible,
      setIsTunerVisible,
      toggleTuner,
      isTerminalOpen,
      setIsTerminalOpen,
      isStandAlone: false,
    }),
    [isTunerVisible, setIsTunerVisible, toggleTuner, isTerminalOpen]
  )

  return (
    <TunerContext.Provider value={value}>
      {children}
    </TunerContext.Provider>
  )
}

export function useTuner(): TunerContextValue {
  return useContext(TunerContext)
}
