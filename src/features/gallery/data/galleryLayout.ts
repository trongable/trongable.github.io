import * as THREE from 'three'
import type { GalleryItem, TierKind } from '@/features/gallery/data/galleryCatalog'
import {
  DEFAULT_GALLERY_CHAMBER_PARAMS,
  GalleryWallGridMode,
} from '@/features/gallery/data/galleryTunerConfig'

export const CHAMBER_FOV_DEG = 46

/**
 * Narrows the horizontal wrap arc for small filtered subsets (< 16 items) so
 * panels remain comfortably framed in front of the camera instead of spreading
 * out of view around a full 360° sphere.
 */
export function resolveChamberArcDegrees(
  itemCount: number,
  configuredArcDegrees: number
): number {
  if (itemCount <= 0 || itemCount >= 16) return configuredArcDegrees
  return Math.min(configuredArcDegrees, Math.max(60, Math.ceil(itemCount / 4) * 38))
}

/**
 * Returns the vertical row multiplier for a given tier in the 4-tier layout.
 */
export function tierFactorForTier(tier: TierKind): number {
  switch (tier) {
    case 'upper':
      return 1.5
    case 'upper-mid':
      return 0.5
    case 'middle':
      return 0
    case 'lower-mid':
      return -0.5
    case 'lower':
      return -1.5
  }
}

/**
 * Computes normalized spherical elevation angle in degrees for a tier multiplier and row spacing.
 */
function computeTierElevationDeg(tierFactor: number, rowSeparation: number): number {
  // Normalize against default radius (5.5) so sphereRadius changes scale the chamber proportionally
  const clampedRatio = Math.max(
    -0.95,
    Math.min(0.95, (tierFactor * rowSeparation) / DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius)
  )
  return THREE.MathUtils.radToDeg(Math.asin(clampedRatio))
}

/**
 * Computes panel azimuth in degrees for a slot within a tier.
 * When arcDegrees >= 360, distributes panels evenly around a closed 360° ring
 * so the first and last panels never overlap at the ±180° seam.
 */
export function computePanelAzimuthDeg(
  indexInTier: number,
  totalInTier: number,
  arcDegrees: number
): number {
  if (totalInTier <= 1) return 0
  if (arcDegrees >= 360) {
    return -180 + ((indexInTier + 0.5) / totalInTier) * 360
  }
  const stepRatio = Math.max(0, Math.min(1, indexInTier / (totalInTier - 1)))
  return -arcDegrees / 2 + stepRatio * arcDegrees
}

/**
 * Computes a gallery panel's azimuth & elevation (degrees) from chamber layout params.
 */
export function computePanelSphericalAngles(
  item: Pick<
    GalleryItem,
    'tier' | 'tierFactor' | 'rowAzimuthDeg' | 'index' | 'indexInTier' | 'totalInTier'
  >,
  arcDegrees: number,
  rowSeparation: number
): { azimuthDeg: number; elevationDeg: number } {
  const totalInTier = item.totalInTier ?? 9
  const indexInTier =
    typeof item.indexInTier === 'number'
      ? item.indexInTier
      : (item.index - 1) % totalInTier
  const azimuthDeg =
    typeof item.rowAzimuthDeg === 'number'
      ? item.rowAzimuthDeg
      : computePanelAzimuthDeg(indexInTier, totalInTier, arcDegrees)
  const elevationDeg = computeTierElevationDeg(
    typeof item.tierFactor === 'number' ? item.tierFactor : tierFactorForTier(item.tier),
    rowSeparation
  )
  return { azimuthDeg, elevationDeg }
}

/**
 * Derives vertical & horizontal camera FOV radians for 1:1 drag/wheel angular tracking.
 */
export function computeFovMetrics(
  viewportWidth: number,
  viewportHeight: number,
  fovDeg = CHAMBER_FOV_DEG
): { fovY: number; horizontalFov: number } {
  const aspect = viewportWidth / viewportHeight
  const fovY = THREE.MathUtils.degToRad(fovDeg)
  const fovX = 2 * Math.atan(Math.tan(fovY / 2) * aspect)
  return { fovY, horizontalFov: Math.max(fovX, fovY) }
}

interface TierSpec {
  name: TierKind
  factor: number
  count: number
  azimuthStepDeg?: number
}

const COMPACT_VIDEO_AZIMUTH_STEP_DEG = 20.5

/**
 * Builds doubly-symmetric tier specifications (top-bottom mirror counts and
 * centered horizontal rows) for any gallery size:
 * - n = 7  -> 2-3-2 diamond (tight, fully framed inside 16:9 viewport)
 * - n = 53 -> 11-10-11-10-11 (5-tier symmetric photography chamber)
 * - n = 60 -> 15-15-15-15 (4-tier symmetric default chamber)
 */
function buildSymmetricTiers(n: number): TierSpec[] {
  if (n === 7) {
    return [
      { name: 'upper', factor: 0.82, count: 2, azimuthStepDeg: COMPACT_VIDEO_AZIMUTH_STEP_DEG },
      { name: 'middle', factor: 0, count: 3, azimuthStepDeg: COMPACT_VIDEO_AZIMUTH_STEP_DEG },
      { name: 'lower', factor: -0.82, count: 2, azimuthStepDeg: COMPACT_VIDEO_AZIMUTH_STEP_DEG },
    ]
  }

  if (n === 53) {
    return [
      { name: 'upper', factor: 1.8, count: 11 },
      { name: 'upper-mid', factor: 0.9, count: 10 },
      { name: 'middle', factor: 0, count: 11 },
      { name: 'lower-mid', factor: -0.9, count: 10 },
      { name: 'lower', factor: -1.8, count: 11 },
    ]
  }

  if (n > 0 && n <= 9) {
    const outer = Math.floor(n / 3)
    const mid = n - outer * 2
    return [
      { name: 'upper', factor: 0.82, count: outer, azimuthStepDeg: COMPACT_VIDEO_AZIMUTH_STEP_DEG },
      { name: 'middle', factor: 0, count: mid, azimuthStepDeg: COMPACT_VIDEO_AZIMUTH_STEP_DEG },
      { name: 'lower', factor: -0.82, count: outer, azimuthStepDeg: COMPACT_VIDEO_AZIMUTH_STEP_DEG },
    ]
  }

  if (n > 9 && n % 2 === 1) {
    const base = Math.floor(n / 5)
    const rem = n % 5
    const counts = [base, base, base, base, base]
    // Distribute remainder symmetrically outward from center
    const order = [2, 1, 3, 0, 4]
    if (rem === 2) {
      counts[1]++
      counts[3]++
    } else if (rem === 4) {
      counts[0]++
      counts[1]++
      counts[3]++
      counts[4]++
    } else {
      for (let i = 0; i < rem; i++) counts[order[i]]++
    }
    return [
      { name: 'upper', factor: 1.8, count: counts[0] },
      { name: 'upper-mid', factor: 0.9, count: counts[1] },
      { name: 'middle', factor: 0, count: counts[2] },
      { name: 'lower-mid', factor: -0.9, count: counts[3] },
      { name: 'lower', factor: -1.8, count: counts[4] },
    ]
  }

  const base = Math.floor(n / 4)
  const rem = n % 4
  // Extra items prioritize the two inner equatorial rows symmetrically
  const upperCount = base + (rem >= 3 ? 1 : 0)
  const upperMidCount = base + (rem >= 1 ? 1 : 0)
  const lowerMidCount = base + (rem >= 2 ? 1 : 0)
  const lowerCount = n - upperCount - upperMidCount - lowerMidCount
  return [
    { name: 'upper', factor: 1.5, count: upperCount },
    { name: 'upper-mid', factor: 0.5, count: upperMidCount },
    { name: 'lower-mid', factor: -0.5, count: lowerMidCount },
    { name: 'lower', factor: -1.5, count: lowerCount },
  ]
}

/**
 * Distributes any number of gallery items symmetrically across spherical tiers
 * so every view (default 60, photography 53, video editing 7) frames evenly around (0°, 0°).
 */
export function layoutGalleryTiers(
  items: GalleryItem[],
  arcDegrees: number = DEFAULT_GALLERY_CHAMBER_PARAMS.arcDegrees,
  _sphereRadius: number = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius,
  rowSeparation: number = DEFAULT_GALLERY_CHAMBER_PARAMS.rowSeparation
): GalleryItem[] {
  const n = items.length
  const tiers = buildSymmetricTiers(n)

  return items.map((item, idx) => {
    let remaining = idx
    let chosen = tiers[tiers.length - 1]
    for (const t of tiers) {
      if (remaining < t.count) {
        chosen = t
        break
      }
      remaining -= t.count
    }

    const indexInTier = remaining
    const totalInTier = chosen.count
    const elevationDeg = Math.round(computeTierElevationDeg(chosen.factor, rowSeparation) * 100) / 100
    const rowAzimuthDeg =
      typeof chosen.azimuthStepDeg === 'number'
        ? (indexInTier - (totalInTier - 1) / 2) * chosen.azimuthStepDeg
        : undefined
    const azimuthDeg =
      typeof rowAzimuthDeg === 'number'
        ? rowAzimuthDeg
        : computePanelAzimuthDeg(indexInTier, totalInTier, arcDegrees)

    return {
      ...item,
      index: idx + 1,
      tier: chosen.name,
      tierFactor: chosen.factor,
      rowAzimuthDeg,
      indexInTier,
      totalInTier,
      azimuthDeg,
      elevationDeg,
    }
  })
}

/**
 * Randomizes gallery items across the spherical tiers on page load.
 * Uses Fisher-Yates shuffle and reassigns spatial coordinates (tier, azimuthDeg, elevationDeg).
 */
export function randomizeGallery(
  items: GalleryItem[],
  arcDegrees: number = DEFAULT_GALLERY_CHAMBER_PARAMS.arcDegrees,
  sphereRadius: number = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius,
  rowSeparation: number = DEFAULT_GALLERY_CHAMBER_PARAMS.rowSeparation
): GalleryItem[] {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = shuffled[i]
    shuffled[i] = shuffled[j]
    shuffled[j] = temp
  }

  return layoutGalleryTiers(shuffled, arcDegrees, sphereRadius, rowSeparation)
}

/**
 * Computes the 3D position vector on an inward-facing sphere of radius R.
 * Zero-allocation: mutates the optional target vector in place.
 */
export function computeSphericalPosition(
  radius: number,
  azimuthDeg: number,
  elevationDeg: number,
  target = new THREE.Vector3()
): THREE.Vector3 {
  const theta = THREE.MathUtils.degToRad(azimuthDeg)
  const phi = THREE.MathUtils.degToRad(elevationDeg)
  const cosPhi = Math.cos(phi)

  target.set(
    radius * cosPhi * Math.sin(theta),
    radius * Math.sin(phi),
    -radius * cosPhi * Math.cos(theta)
  )
  return target
}

export interface WallSlotSpec {
  itemIndex: number
  isOverflow: boolean
  row: number
  col: number
  azimuthDeg: number
  elevationDeg: number
  cellHalfAzimDeg: number
  cellHalfElevDeg: number
}

const WALL_ROW_ELEVATIONS: Record<GalleryWallGridMode, readonly number[]> = {
  '5x12': [30, 15, 0, -15, -30],
  '6x12': [37.5, 22.5, 7.5, -7.5, -22.5, -37.5],
}

const WALL_COLS = 12
const WALL_HALF_AZIM_DEG = 15
const WALL_HALF_ELEV_DEG = 7.5

function createWallSlotSpec(
  itemIndex: number,
  isOverflow: boolean,
  row: number,
  col: number,
  rowElevations: readonly number[]
): WallSlotSpec {
  return {
    itemIndex,
    isOverflow,
    row,
    col,
    azimuthDeg: -165 + col * 30,
    elevationDeg: rowElevations[row],
    cellHalfAzimDeg: WALL_HALF_AZIM_DEG,
    cellHalfElevDeg: WALL_HALF_ELEV_DEG,
  }
}

/**
 * Assigns resting gallery items to symmetrical Cerebro wall grid cells sorted by
 * elevation (top-to-bottom) and azimuth (left-to-right) so panels fly outward
 * with minimal cross-over. For `'6x12'` (72 cells), fills unoccupied cells with
 * staggered overflow duplicate references from antipodal rows/columns.
 */
export function computeWallSlots(
  items: Pick<
    GalleryItem,
    'tier' | 'tierFactor' | 'rowAzimuthDeg' | 'index' | 'indexInTier' | 'totalInTier'
  >[],
  wallGridMode: GalleryWallGridMode = '5x12',
  arcDegrees: number = DEFAULT_GALLERY_CHAMBER_PARAMS.arcDegrees,
  rowSeparation: number = DEFAULT_GALLERY_CHAMBER_PARAMS.rowSeparation
): { primarySlots: WallSlotSpec[]; overflowSlots: WallSlotSpec[] } {
  const rowElevations = WALL_ROW_ELEVATIONS[wallGridMode]
  const rowCount = rowElevations.length
  const totalCells = rowCount * WALL_COLS
  const primarySlots: WallSlotSpec[] = Array.from({ length: items.length })
  const overflowSlots: WallSlotSpec[] = []

  if (items.length === 0) {
    return { primarySlots, overflowSlots }
  }

  const withAngles = items.map((item, idx) => {
    const { azimuthDeg, elevationDeg } = computePanelSphericalAngles(
      item,
      arcDegrees,
      rowSeparation
    )
    return { idx, azimuthDeg, elevationDeg }
  })

  // Sort top-to-bottom first, breaking ties left-to-right
  withAngles.sort((a, b) => b.elevationDeg - a.elevationDeg || a.azimuthDeg - b.azimuthDeg)

  const cappedPrimaryCount = Math.min(withAngles.length, totalCells)

  const occupiedGrid: (number | null)[][] = Array.from({ length: rowCount }, () =>
    Array<number | null>(WALL_COLS).fill(null)
  )

  if (cappedPrimaryCount < WALL_COLS) {
    // Center small filtered subsets symmetrically around (0°, 0°) in the middle rows
    const activeRows =
      rowCount >= 5 && cappedPrimaryCount <= 9
        ? [1, 2, 3]
        : Array.from({ length: rowCount }, (_, r) => r)
    const activeRowCount = activeRows.length
    const rowCounts: number[] =
      cappedPrimaryCount === 7 && activeRowCount === 3
        ? [2, 3, 2]
        : (() => {
            const outer = Math.floor(cappedPrimaryCount / activeRowCount)
            const remSmall = cappedPrimaryCount % activeRowCount
            const counts = Array<number>(activeRowCount).fill(outer)
            const mid = Math.floor(activeRowCount / 2)
            if (remSmall === 1) {
              counts[mid]++
            } else if (remSmall === 2) {
              counts[Math.max(0, mid - 1)]++
              counts[Math.min(activeRowCount - 1, mid + 1)]++
            } else {
              for (let e = 0; e < remSmall; e++) {
                counts[(mid + e) % activeRowCount]++
              }
            }
            return counts
          })()

    let smallCursor = 0
    for (let rIdx = 0; rIdx < activeRowCount; rIdx++) {
      const row = activeRows[rIdx]
      const countForRow = rowCounts[rIdx]
      if (countForRow <= 0) continue

      const rowSlice = withAngles.slice(smallCursor, smallCursor + countForRow)
      smallCursor += countForRow
      rowSlice.sort((a, b) => a.azimuthDeg - b.azimuthDeg)

      const startCol = Math.floor((WALL_COLS - countForRow) / 2)
      for (let i = 0; i < rowSlice.length; i++) {
        const col = startCol + i
        const itemIdx = rowSlice[i].idx
        occupiedGrid[row][col] = itemIdx
        const symAzimuthDeg = (i - (countForRow - 1) / 2) * 30
        primarySlots[itemIdx] = {
          ...createWallSlotSpec(itemIdx, false, row, col, rowElevations),
          azimuthDeg: symAzimuthDeg,
        }
      }
    }

    return { primarySlots, overflowSlots }
  }

  const basePerRow = Math.floor(cappedPrimaryCount / rowCount)
  const extraItems = cappedPrimaryCount % rowCount
  // Distribute extra items symmetrically across rows around the equatorial center
  const rowCounts = Array<number>(rowCount).fill(basePerRow)
  const midRow = Math.floor(rowCount / 2)
  if (extraItems === 1) {
    rowCounts[midRow]++
  } else if (extraItems === 2) {
    rowCounts[Math.max(0, midRow - 1)]++
    rowCounts[Math.min(rowCount - 1, midRow + 1)]++
  } else if (extraItems === 3) {
    rowCounts[Math.max(0, midRow - 1)]++
    rowCounts[midRow]++
    rowCounts[Math.min(rowCount - 1, midRow + 1)]++
  } else {
    for (let i = 0; i < extraItems; i++) {
      rowCounts[i]++
    }
  }

  let cursor = 0
  for (let row = 0; row < rowCount; row++) {
    const countForRow = rowCounts[row]
    const rowSlice = withAngles.slice(cursor, cursor + countForRow)
    cursor += countForRow
    rowSlice.sort((a, b) => a.azimuthDeg - b.azimuthDeg)

    // Choose evenly spaced, vertically staggered overflow columns when countForRow < 12
    const emptyCount = WALL_COLS - countForRow
    const overflowCols = new Set<number>()
    if (emptyCount > 0 && countForRow > 0) {
      const shift = Math.floor((WALL_COLS - emptyCount) / 2)
      for (let e = 0; e < emptyCount; e++) {
        overflowCols.add((shift + Math.floor((e * WALL_COLS) / emptyCount)) % WALL_COLS)
      }
    }

    const activeCols: number[] = []
    for (let col = 0; col < WALL_COLS; col++) {
      if (!overflowCols.has(col)) activeCols.push(col)
    }

    for (let i = 0; i < rowSlice.length; i++) {
      const col = activeCols[i]
      const itemIdx = rowSlice[i].idx
      occupiedGrid[row][col] = itemIdx
      primarySlots[itemIdx] = createWallSlotSpec(itemIdx, false, row, col, rowElevations)
    }
  }

  // Fallback for any items beyond totalCells (e.g., if catalog grows past 60/72)
  for (let i = cappedPrimaryCount; i < withAngles.length; i++) {
    const itemIdx = withAngles[i].idx
    const cellIdx = i % totalCells
    const row = Math.floor(cellIdx / WALL_COLS)
    const col = cellIdx % WALL_COLS
    primarySlots[itemIdx] = createWallSlotSpec(itemIdx, false, row, col, rowElevations)
  }

  // Fill unoccupied cells in 6x12 mode with antipodal duplicate items
  if (wallGridMode === '6x12' && withAngles.length >= WALL_COLS) {
    let overflowCounter = 0
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < WALL_COLS; col++) {
        if (occupiedGrid[row][col] !== null) continue
        const sourceRow = (row + Math.floor(rowCount / 2)) % rowCount
        const sourceCol = (col + WALL_COLS / 2) % WALL_COLS
        const donor =
          occupiedGrid[sourceRow][sourceCol] ??
          withAngles[(overflowCounter * 7) % withAngles.length].idx
        overflowCounter++
        overflowSlots.push(createWallSlotSpec(donor, true, row, col, rowElevations))
      }
    }
  }

  return { primarySlots, overflowSlots }
}
