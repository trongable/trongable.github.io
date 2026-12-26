import { DEFAULT_GEOMETRY_MODE, GeometryMode } from '@/features/topologies/config/geometryConfig'

/**
 * Pure URL query-flag predicates and path builders for `HomePage` and `useHomeQuerySync`.
 */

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

export function isHomeHaloParam(queryParams: Record<string, string>): boolean {
  return (
    queryParams.halo === 'true' ||
    queryParams.halo === '1' ||
    queryParams.expanded === 'true' ||
    queryParams.expanded === '1'
  )
}

export function isHomeDistanceParam(queryParams: Record<string, string>): boolean {
  return (
    queryParams.dist === 'true' ||
    queryParams.dist === '1' ||
    queryParams.debugDistance === 'true' ||
    queryParams.debugDistance === '1'
  )
}

export function parseHomeElevationParam(
  queryParams: Record<string, string>
): 'eye-level' | 'elevated' | null {
  const elev = queryParams.elevation ?? queryParams.camera
  return elev === 'eye-level' || elev === 'elevated' ? elev : null
}
