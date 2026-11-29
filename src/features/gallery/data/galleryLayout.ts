import * as THREE from 'three'
import { GalleryItem, TierKind, RAW_GALLERY_DATA } from '@/features/gallery/data/galleryCatalog'
import {
  DEFAULT_GALLERY_CHAMBER_PARAMS,
  GalleryWallGridMode,
} from '@/features/gallery/data/galleryTunerConfig'

export const CHAMBER_FOV_DEG = 46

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
 * Computes the vertical row multiplier for a gallery tier.
 */
export function getTierFactor(tier: TierKind): number {
  return tierFactorForTier(tier)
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
  item: Pick<GalleryItem, 'tier' | 'index' | 'indexInTier' | 'totalInTier'>,
  arcDegrees: number,
  _sphereRadius: number,
  rowSeparation: number
): { azimuthDeg: number; elevationDeg: number } {
  const totalInTier = item.totalInTier ?? 9
  const indexInTier =
    typeof item.indexInTier === 'number'
      ? item.indexInTier
      : (item.index - 1) % totalInTier
  const azimuthDeg = computePanelAzimuthDeg(indexInTier, totalInTier, arcDegrees)
  const tierFactor = getTierFactor(item.tier)
  // Normalize against default radius (5.5) so sphereRadius changes scale the chamber proportionally
  const clampedRatio = Math.max(
    -0.95,
    Math.min(0.95, (tierFactor * rowSeparation) / DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius)
  )
  const elevationDeg = THREE.MathUtils.radToDeg(Math.asin(clampedRatio))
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

/**
 * Distributes any number of gallery items evenly across 4 spherical tiers,
 * assigning extra items to the equatorial rows first where circumference is largest.
 */
export function layoutGalleryTiers(
  items: GalleryItem[],
  arcDegrees: number = DEFAULT_GALLERY_CHAMBER_PARAMS.arcDegrees,
  _sphereRadius: number = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius,
  rowSeparation: number = DEFAULT_GALLERY_CHAMBER_PARAMS.rowSeparation
): GalleryItem[] {
  const n = items.length

  const base = Math.floor(n / 4)
  const rem = n % 4
  // Extra items prioritize the two inner equatorial rows first, then upper
  const upperCount = base + (rem >= 3 ? 1 : 0)
  const upperMidCount = base + (rem >= 1 ? 1 : 0)
  const lowerMidCount = base + (rem >= 2 ? 1 : 0)
  const lowerCount = n - upperCount - upperMidCount - lowerMidCount
  const tiers: Array<{ name: TierKind; factor: number; count: number }> = [
    { name: 'upper', factor: 1.5, count: upperCount },
    { name: 'upper-mid', factor: 0.5, count: upperMidCount },
    { name: 'lower-mid', factor: -0.5, count: lowerMidCount },
    { name: 'lower', factor: -1.5, count: lowerCount },
  ]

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
    const clampedRatio = Math.max(
      -0.95,
      Math.min(0.95, (chosen.factor * rowSeparation) / DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius)
    )
    const elevationDeg =
      Math.round(THREE.MathUtils.radToDeg(Math.asin(clampedRatio)) * 100) / 100

    const azimuthDeg = computePanelAzimuthDeg(indexInTier, totalInTier, arcDegrees)

    return {
      ...item,
      index: idx + 1,
      tier: chosen.name,
      indexInTier,
      totalInTier,
      azimuthDeg,
      elevationDeg,
    }
  })
}

export const GALLERY_DATA: GalleryItem[] = layoutGalleryTiers(
  RAW_GALLERY_DATA.map((item) => {
    const isVideo = item.type === 'video'
    // Photos use optimized 640px WebP thumbnails for 3D sphere texture; videos use YouTube thumbnail
    const thumb = isVideo
      ? item.imageUrl
      : item.imageUrl.replace('/images/gallery/', '/images/gallery/thumbnails/').replace('.jpg', '.webp')

    return {
      ...item,
      thumbnailUrl: thumb,
      hqThumbnailUrl: item.hqImageUrl || item.imageUrl,
    }
  })
)

// Backward-compatible alias filtering strictly the videos
export const VIDEOS_DATA: GalleryItem[] = GALLERY_DATA.filter((item) => item.type === 'video')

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

/**
 * Assigns resting gallery items to symmetrical Cerebro wall grid cells sorted by
 * elevation (top-to-bottom) and azimuth (left-to-right) so panels fly outward
 * with minimal cross-over. For `'6x12'` (72 cells), fills unoccupied cells with
 * staggered overflow duplicate references from antipodal rows/columns.
 */
export function computeWallSlots(
  items: Pick<GalleryItem, 'tier' | 'index' | 'indexInTier' | 'totalInTier'>[],
  wallGridMode: GalleryWallGridMode = '5x12',
  arcDegrees: number = DEFAULT_GALLERY_CHAMBER_PARAMS.arcDegrees,
  sphereRadius: number = DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius,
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
      sphereRadius,
      rowSeparation
    )
    return { idx, azimuthDeg, elevationDeg }
  })

  // Sort top-to-bottom first, breaking ties left-to-right
  withAngles.sort((a, b) => b.elevationDeg - a.elevationDeg || a.azimuthDeg - b.azimuthDeg)

  const cappedPrimaryCount = Math.min(withAngles.length, totalCells)
  const basePerRow = Math.floor(cappedPrimaryCount / rowCount)
  const extraItems = cappedPrimaryCount % rowCount

  // Track occupied (row, col) -> assigned itemIndex
  const gridGrid: (number | null)[][] = Array.from({ length: rowCount }, () =>
    Array<number | null>(WALL_COLS).fill(null)
  )

  let cursor = 0
  for (let row = 0; row < rowCount; row++) {
    const countForRow = basePerRow + (row < extraItems ? 1 : 0)
    const rowSlice = withAngles.slice(cursor, cursor + countForRow)
    cursor += countForRow
    rowSlice.sort((a, b) => a.azimuthDeg - b.azimuthDeg)

    // Choose evenly spaced, vertically staggered overflow columns when countForRow < 12
    const emptyCount = WALL_COLS - countForRow
    const overflowCols = new Set<number>()
    if (emptyCount > 0 && countForRow > 0) {
      const shift = (row * 2) % WALL_COLS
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
      gridGrid[row][col] = itemIdx
      primarySlots[itemIdx] = {
        itemIndex: itemIdx,
        isOverflow: false,
        row,
        col,
        azimuthDeg: -165 + col * 30,
        elevationDeg: rowElevations[row],
        cellHalfAzimDeg: WALL_HALF_AZIM_DEG,
        cellHalfElevDeg: WALL_HALF_ELEV_DEG,
      }
    }
  }

  // Fallback for any items beyond totalCells (e.g., if catalog grows past 60/72)
  for (let i = cappedPrimaryCount; i < withAngles.length; i++) {
    const itemIdx = withAngles[i].idx
    const cellIdx = i % totalCells
    const row = Math.floor(cellIdx / WALL_COLS)
    const col = cellIdx % WALL_COLS
    primarySlots[itemIdx] = {
      itemIndex: itemIdx,
      isOverflow: false,
      row,
      col,
      azimuthDeg: -165 + col * 30,
      elevationDeg: rowElevations[row],
      cellHalfAzimDeg: WALL_HALF_AZIM_DEG,
      cellHalfElevDeg: WALL_HALF_ELEV_DEG,
    }
  }

  // Fill unoccupied cells in 6x12 mode with antipodal duplicate items
  if (wallGridMode === '6x12' && withAngles.length >= WALL_COLS) {
    let overflowCounter = 0
    for (let row = 0; row < rowCount; row++) {
      for (let col = 0; col < WALL_COLS; col++) {
        if (gridGrid[row][col] !== null) continue
        const sourceRow = (row + Math.floor(rowCount / 2)) % rowCount
        const sourceCol = (col + WALL_COLS / 2) % WALL_COLS
        const donor =
          gridGrid[sourceRow][sourceCol] ??
          withAngles[(overflowCounter * 7) % withAngles.length].idx
        overflowCounter++
        overflowSlots.push({
          itemIndex: donor,
          isOverflow: true,
          row,
          col,
          azimuthDeg: -165 + col * 30,
          elevationDeg: rowElevations[row],
          cellHalfAzimDeg: WALL_HALF_AZIM_DEG,
          cellHalfElevDeg: WALL_HALF_ELEV_DEG,
        })
      }
    }
  }

  return { primarySlots, overflowSlots }
}
