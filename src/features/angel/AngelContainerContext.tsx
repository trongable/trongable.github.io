import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import {
  ANGEL_CONTAINER_STORAGE_KEY,
  ANGEL_CONTAINER_STYLES,
  DEFAULT_ANGEL_CONTAINER,
  isValidAngelContainer,
} from '@/features/angel/angelContainerMeta'
import type { AngelContainerMeta, AngelContainerStyle } from '@/features/angel/angelContainerMeta'
import { readStoredEnum, safeSetStorageItem } from '@/utils/storageUtils'

export {
  ANGEL_CONTAINER_STORAGE_KEY,
  ANGEL_CONTAINER_STYLES,
  DEFAULT_ANGEL_CONTAINER,
  isValidAngelContainer,
}
export type { AngelContainerMeta, AngelContainerStyle }

export interface AngelContainerContextValue {
  containerStyle: AngelContainerStyle
  setContainerStyle: (style: AngelContainerStyle) => void
  containerMeta: AngelContainerMeta
}

const VALID_STYLES = ANGEL_CONTAINER_STYLES.map((meta) => meta.id)

const defaultContainerMeta =
  ANGEL_CONTAINER_STYLES.find((meta) => meta.id === DEFAULT_ANGEL_CONTAINER) ??
  ANGEL_CONTAINER_STYLES[0]

const AngelContainerContext = createContext<AngelContainerContextValue>({
  containerStyle: DEFAULT_ANGEL_CONTAINER,
  setContainerStyle: () => {},
  containerMeta: defaultContainerMeta,
})

export const AngelContainerProvider: React.FC<{
  children: React.ReactNode
  initialStyle?: AngelContainerStyle
}> = ({ children, initialStyle }) => {
  const [containerStyle, setContainerStyleState] = useState<AngelContainerStyle>(() =>
    readStoredEnum(
      initialStyle,
      VALID_STYLES,
      ['container'],
      ANGEL_CONTAINER_STORAGE_KEY,
      DEFAULT_ANGEL_CONTAINER
    )
  )

  const setContainerStyle = useCallback((style: AngelContainerStyle) => {
    if (!isValidAngelContainer(style)) return
    setContainerStyleState(style)
    safeSetStorageItem(ANGEL_CONTAINER_STORAGE_KEY, style)
  }, [])

  // Keep in sync with storage across tabs/windows
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === ANGEL_CONTAINER_STORAGE_KEY && e.newValue && isValidAngelContainer(e.newValue)) {
        setContainerStyleState(e.newValue)
      }
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const containerMeta = useMemo(() => {
    return (
      ANGEL_CONTAINER_STYLES.find((meta) => meta.id === containerStyle) ??
      defaultContainerMeta
    )
  }, [containerStyle])

  const value = useMemo(
    () => ({
      containerStyle,
      setContainerStyle,
      containerMeta,
    }),
    [containerStyle, setContainerStyle, containerMeta]
  )

  return (
    <AngelContainerContext.Provider value={value}>
      {children}
    </AngelContainerContext.Provider>
  )
}

export const useAngelContainer = (): AngelContainerContextValue => {
  return useContext(AngelContainerContext)
}
