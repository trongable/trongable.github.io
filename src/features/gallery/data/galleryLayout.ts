import * as THREE from 'three'
import type { GalleryItem, TierKind } from '@/features/gallery/data/galleryCatalog'
import {
  DEFAULT_GALLERY_CHAMBER_PARAMS,
  GalleryWallGridMode,
} from '@/features/gallery/data/galleryTunerConfig'

export const CHAMBER_FOV_DEG = 46
export const DEFAULT_SLOTS_PER_TIER = 15

/**
 * Preserves the configured horizontal wrap arc for all views (including small
 * filtered subsets) so panels keep the default chamber spacing and leave
 * unoccupied space blank instead of bunching together.
 */
export function resolveChamberArcDegrees(
  _itemCount: number,
  configuredArcDegrees: number
): number {
  return configuredArcDegrees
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
 * Computes panel azimuth in degrees for a slot within a tier using the default
 * reference slot capacity (`15` slots per tier -> `24°` at `360°`). Partial rows
 * stay centered around `0°` at the exact default angular step, leaving the rest
 * of the arc blank.
 */
export function computePanelAzimuthDeg(
  indexInTier: number,
  totalInTier: number,
  arcDegrees: number,
  referenceSlotsPerTier: number = DEFAULT_SLOTS_PER_TIER
): number {
  if (totalInTier <= 1) return 0
  const slotCapacity = Math.max(totalInTier, referenceSlotsPerTier)
  const slotStepDeg =
    arcDegrees >= 360 ? 360 / slotCapacity : arcDegrees / (slotCapacity - 1)
  return (indexInTier - (totalInTier - 1) / 2) * slotStepDeg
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
}

/**
 * Builds tier specifications using the default 4-tier vertical spacing
 * (`+1.5, +0.5, -0.5, -1.5`) for every gallery view:
 * - n <= 15 (e.g. video editing 7) -> fills inner two rows first (`0-4-3-0`)
 *   so everything sits comfortably in front of `(0°, 0°)` at default spacing.
 * - n > 15  (e.g. photography 53 -> 13-14-13-13, default 60 -> 15-15-15-15)
 *   -> distributes symmetrically across all 4 default tiers.
 */
function buildSymmetricTiers(n: number): TierSpec[] {
  if (n > 0 && n <= DEFAULT_SLOTS_PER_TIER) {
    const upperMidCount = Math.ceil(n / 2)
    const lowerMidCount = n - upperMidCount
    return [
      { name: 'upper-mid', factor: 0.5, count: upperMidCount },
      { name: 'lower-mid', factor: -0.5, count: lowerMidCount },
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
 * Distributes gallery items across the default 4-tier spherical grid so every
 * view (default 60, photography 53, video editing 7) preserves the exact same
 * vertical and horizontal spacing around `(0°, 0°)`, leaving unoccupied space blank.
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
    const azimuthDeg = computePanelAzimuthDeg(indexInTier, totalInTier, arcDegrees)

    return {
      ...item,
      index: idx + 1,
      tier: chosen.name,
      tierFactor: chosen.factor,
      rowAzimuthDeg: undefined,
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
function computeSymmetricRowCounts(
  totalItems: number,
  rowCount: number,
  overflowMode: 'wrap' | 'leading'
): number[] {
  const base = Math.floor(totalItems / rowCount)
  const extra = totalItems % rowCount
  const counts = Array<number>(rowCount).fill(base)
  const mid = Math.floor(rowCount / 2)
  if (extra === 1) {
    counts[mid]++
  } else if (extra === 2) {
    counts[Math.max(0, mid - 1)]++
    counts[Math.min(rowCount - 1, mid + 1)]++
  } else if (overflowMode === 'leading' && extra === 3) {
    counts[Math.max(0, mid - 1)]++
    counts[mid]++
    counts[Math.min(rowCount - 1, mid + 1)]++
  } else if (overflowMode === 'wrap') {
    for (let e = 0; e < extra; e++) {
      counts[(mid + e) % rowCount]++
    }
  } else {
    for (let i = 0; i < extra; i++) {
      counts[i]++
    }
  }
  return counts
}

function populateCenteredSmallWallSlots(
  withAngles: { idx: number; azimuthDeg: number; elevationDeg: number }[],
  rowCount: number,
  rowElevations: readonly number[],
  occupiedGrid: (number | null)[][],
  primarySlots: WallSlotSpec[]
): void {
  // Center small filtered subsets symmetrically around (0°, 0°) in the middle rows
  const cappedPrimaryCount = withAngles.length
  const activeRows =
    rowCount >= 5 && cappedPrimaryCount <= 9
      ? [1, 2, 3]
      : Array.from({ length: rowCount }, (_, r) => r)
  const activeRowCount = activeRows.length
  const rowCounts =
    cappedPrimaryCount === 7 && activeRowCount === 3
      ? [2, 3, 2]
      : computeSymmetricRowCounts(cappedPrimaryCount, activeRowCount, 'wrap')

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
}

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
    populateCenteredSmallWallSlots(withAngles, rowCount, rowElevations, occupiedGrid, primarySlots)
    return { primarySlots, overflowSlots }
  }

  // Distribute extra items symmetrically across rows around the equatorial center
  const rowCounts = computeSymmetricRowCounts(cappedPrimaryCount, rowCount, 'leading')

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
