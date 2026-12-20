import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { safeGetStorageItem, safeSetStorageItem } from '@/utils/storageUtils'

export const SOUND_MUTED_STORAGE_KEY = 'trongngyn_sound_muted'

export interface SoundContextValue {
  isMuted: boolean
  toggleMute: () => void
  isToggleHidden: boolean
  setIsToggleHidden: React.Dispatch<React.SetStateAction<boolean>>
}

const defaultSoundContextValue: SoundContextValue = {
  isMuted: false,
  toggleMute: () => {},
  isToggleHidden: false,
  setIsToggleHidden: () => {},
}

const SoundContext = createContext<SoundContextValue>(defaultSoundContextValue)

export const SoundProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isMuted, setIsMutedState] = useState<boolean>(
    () => safeGetStorageItem(SOUND_MUTED_STORAGE_KEY) === 'true'
  )
  const [isToggleHidden, setIsToggleHidden] = useState(false)

  const toggleMute = useCallback(() => {
    setIsMutedState((prev) => {
      const next = !prev
      safeSetStorageItem(SOUND_MUTED_STORAGE_KEY, next ? 'true' : 'false')
      return next
    })
  }, [])

  const value = useMemo(
    () => ({ isMuted, toggleMute, isToggleHidden, setIsToggleHidden }),
    [isMuted, toggleMute, isToggleHidden]
  )

  return (
    <SoundContext.Provider value={value}>
      {children}
    </SoundContext.Provider>
  )
}

export function useSound(): SoundContextValue {
  return useContext(SoundContext)
}
