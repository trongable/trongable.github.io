import { useCallback, useState } from 'react'
import {
  AllGeometryParams,
  DEFAULT_GEOMETRY_MODE,
  DEFAULT_GEOMETRY_PARAMS,
  GeometryMode,
  isValidGeometryMode,
} from '@/features/topologies/config/geometryConfig'

export function buildGeoModePath(search: string, newMode: GeometryMode): string {
  const params = new URLSearchParams(search)
  if (newMode === DEFAULT_GEOMETRY_MODE) {
    params.delete('geo')
  } else {
    params.set('geo', newMode)
  }
  const queryString = params.toString()
  return queryString ? `/?${queryString}` : '/'
}

/**
 * Manages active topology mode URL navigation and per-topology parameter state for `HomePage`.
 */
export function useHomeTopologyParams(
  queryParams: Record<string, string>,
  navigate: (path: string) => void
) {
  const activeGeoMode: GeometryMode = isValidGeometryMode(queryParams.geo)
    ? queryParams.geo
    : DEFAULT_GEOMETRY_MODE

  const [geometryParams, setGeometryParams] = useState<AllGeometryParams>(DEFAULT_GEOMETRY_PARAMS)

  const handleModeChange = useCallback(
    (newMode: GeometryMode) => {
      navigate(buildGeoModePath(window.location.search, newMode))
    },
    [navigate]
  )

  const handleParamChange = useCallback(
    <M extends GeometryMode, K extends keyof AllGeometryParams[M]>(
      mode: M,
      key: K,
      val: AllGeometryParams[M][K]
    ) => {
      setGeometryParams((prev) => ({
        ...prev,
        [mode]: {
          ...prev[mode],
          [key]: val,
        },
      }))
    },
    []
  )

  const handleResetParams = useCallback((mode: GeometryMode) => {
    setGeometryParams((prev) => ({
      ...prev,
      [mode]: { ...DEFAULT_GEOMETRY_PARAMS[mode] },
    }))
  }, [])

  return {
    activeGeoMode,
    geometryParams,
    handleModeChange,
    handleParamChange,
    handleResetParams,
  }
}
