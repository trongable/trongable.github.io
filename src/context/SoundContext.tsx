import React, { createContext, useCallback, useContext, useState } from 'react'

export const SOUND_MUTED_STORAGE_KEY = 'trongngyn_sound_muted'

export interface SoundContextValue {
  isMuted: boolean
  toggleMute: () => void
}

const defaultSoundContextValue: SoundContextValue = {
  isMuted: false,
  toggleMute: () => {},
}

const SoundContext = createContext<SoundContextValue>(defaultSoundContextValue)

function readInitialMutedState(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SOUND_MUTED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMuted, setIsMutedState] = useState<boolean>(() => readInitialMutedState())

  const toggleMute = useCallback(() => {
    setIsMutedState((prev) => {
      const next = !prev
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SOUND_MUTED_STORAGE_KEY, next ? 'true' : 'false')
        } catch {
          // Ignore storage errors in restricted environments
        }
      }
      return next
    })
  }, [])

  return (
    <SoundContext.Provider value={{ isMuted, toggleMute }}>
      {children}
    </SoundContext.Provider>
  )
}

export function useSound(): SoundContextValue {
  return useContext(SoundContext) || defaultSoundContextValue
}
