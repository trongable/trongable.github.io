import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  VIDEOS_DATA,
  GALLERY_DATA,
  filterGalleryItems,
  resolveChamberArcDegrees,
  layoutGalleryTiers,
  randomizeGallery,
  computeSphericalPosition,
  computePanelAzimuthDeg,
  computeWallSlots,
  CEREBRO_RADIUS,
} from '@/features/gallery/data/galleryData'

describe('galleryData module', () => {
  it('contains all 29 videos (7 original + 22 B-roll playlist)', () => {
    expect(VIDEOS_DATA).toHaveLength(29)
  })

  it('contains all 60 gallery items (29 videos + 31 photos)', () => {
    expect(GALLERY_DATA).toHaveLength(60)
    const videos = GALLERY_DATA.filter((i) => i.type === 'video')
    const photos = GALLERY_DATA.filter((i) => i.type === 'photo')
    expect(videos).toHaveLength(29)
    expect(photos).toHaveLength(31)
  })

  it('uses consistent lowercase casing across all gallery titles', () => {
    GALLERY_DATA.forEach((item) => {
      expect(item.title).toBe(item.title.toLowerCase())
    })
  })

  it('randomizeGallery produces a valid 60-item permutation across 4 spherical tiers by default', () => {
    const shuffled = randomizeGallery(GALLERY_DATA)
    expect(shuffled).toHaveLength(60)

    // All original items preserved
    const originalIds = new Set(GALLERY_DATA.map((i) => i.id))
    const shuffledIds = new Set(shuffled.map((i) => i.id))
    expect(shuffledIds).toEqual(originalIds)

    // 15 in upper, 15 in upper-mid, 15 in lower-mid, 15 in lower
    const upper = shuffled.filter((i) => i.tier === 'upper')
    const upperMid = shuffled.filter((i) => i.tier === 'upper-mid')
    const lowerMid = shuffled.filter((i) => i.tier === 'lower-mid')
    const lower = shuffled.filter((i) => i.tier === 'lower')
    expect(upper).toHaveLength(15)
    expect(upperMid).toHaveLength(15)
    expect(lowerMid).toHaveLength(15)
    expect(lower).toHaveLength(15)

    // Indices and slots properly configured
    shuffled.forEach((item, idx) => {
      expect(item.index).toBe(idx + 1)
      expect(item.totalInTier).toBe(15)
      expect(item.indexInTier).toBeGreaterThanOrEqual(0)
      expect(item.indexInTier).toBeLessThan(15)
    })
  })

  it('contains all specified YouTube video IDs', () => {
    const expectedIds = [
      'qopBymi9FYY',
      'q_25b9zlUa0',
      '5qR27jBSYaE',
      '7ZCbvoHtwSY',
      '_ZMbKpKUmsU',
      'OPB3AVjlPyg',
      'NXck93vKCpQ',
      '1CorPsJtwM8',
      'LrvfELsyZVY',
      'r6YJfytbRE8',
      'Qv4f0Z9UyBc',
      'jbsUj8ZGJ0Q',
      'FZkjZuTGTWk',
      'EJ9YCugHMfI',
      'AglZHPEcqnc',
      'ARlMMjH9S6U',
      'JgRafkC2D9w',
      'wBb8EO6GWMQ',
      '76yTpY6OEJA',
      'I6nAwyrAr0s',
      'AqUk9zJXt_M',
      'xZz_ZF7bIEs',
      'DD-5Qr_u_mE',
      '9k0ml1YD3I4',
      '5Htdp2kELys',
      'DjuyoTjaEBY',
      'Rk2zJAotf2o',
      'QPG8lMWOphs',
      'Vk0l7fatwbA',
    ]
    const actualIds = VIDEOS_DATA.map((v) => v.youtubeId)
    expect(actualIds).toEqual(expectedIds)
  })

  it('has valid highest-resolution YouTube thumbnail URLs for each video', () => {
    VIDEOS_DATA.forEach((video) => {
      expect(video.thumbnailUrl).toContain('img.youtube.com/vi/')
      expect(video.thumbnailUrl).toContain(video.youtubeId)
    })
  })

  it('correctly partitions total gallery items into 4 spherical tiers (15 per tier)', () => {
    const upper = GALLERY_DATA.filter((v) => v.tier === 'upper')
    const upperMid = GALLERY_DATA.filter((v) => v.tier === 'upper-mid')
    const lowerMid = GALLERY_DATA.filter((v) => v.tier === 'lower-mid')
    const lower = GALLERY_DATA.filter((v) => v.tier === 'lower')

    expect(upper).toHaveLength(15)
    expect(upperMid).toHaveLength(15)
    expect(lowerMid).toHaveLength(15)
    expect(lower).toHaveLength(15)

    upper.forEach((v) => expect(v.elevationDeg).toBeGreaterThan(15))
    upperMid.forEach((v) => expect(v.elevationDeg).toBeGreaterThan(0))
    lowerMid.forEach((v) => expect(v.elevationDeg).toBeLessThan(0))
    lower.forEach((v) => expect(v.elevationDeg).toBeLessThan(-15))
  })

  it('partitions custom subsets cleanly across the 4-tier spherical layout', () => {
    const fourTier = layoutGalleryTiers(GALLERY_DATA.slice(0, 40), 340, 6.0, 1.8)
    const upper = fourTier.filter((v) => v.tier === 'upper')
    const upperMid = fourTier.filter((v) => v.tier === 'upper-mid')
    const lowerMid = fourTier.filter((v) => v.tier === 'lower-mid')
    const lower = fourTier.filter((v) => v.tier === 'lower')

    expect(upper).toHaveLength(10)
    expect(upperMid).toHaveLength(10)
    expect(lowerMid).toHaveLength(10)
    expect(lower).toHaveLength(10)

    upper.forEach((v) => expect(v.elevationDeg).toBeGreaterThan(15))
    upperMid.forEach((v) => expect(v.elevationDeg).toBeGreaterThan(0))
    lowerMid.forEach((v) => expect(v.elevationDeg).toBeLessThan(0))
    lower.forEach((v) => expect(v.elevationDeg).toBeLessThan(-15))
  })

  it('computes distinct non-overlapping spherical positions on radius R', () => {
    const positions = GALLERY_DATA.map((v) =>
      computeSphericalPosition(CEREBRO_RADIUS, v.azimuthDeg, v.elevationDeg)
    )

    // Check that every pair of positions has a minimum separation distance
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const dist = positions[i].distanceTo(positions[j])
        expect(dist).toBeGreaterThan(1.4) // Sufficient clearance between panels
      }
    }
  })

  it('computes radial distance equal to radius R', () => {
    const target = new THREE.Vector3()
    const pos = computeSphericalPosition(5.0, 30, 20, target)
    expect(pos).toBe(target)
    expect(pos.length()).toBeCloseTo(5.0, 4)
  })

  it('distributes closed 360-degree rings evenly with zero overlap across the ±180 seam', () => {
    const count = 15
    const azimuths = Array.from({ length: count }, (_, idx) =>
      computePanelAzimuthDeg(idx, count, 360)
    )
    expect(azimuths[0]).toBeCloseTo(-168, 4)
    expect(azimuths[count - 1]).toBeCloseTo(168, 4)
    for (let i = 1; i < azimuths.length; i++) {
      expect(azimuths[i] - azimuths[i - 1]).toBeCloseTo(24, 4)
    }
    // Wrap-around gap between last (168) and first (-168 + 360 = 192) is also 24 deg
    expect(azimuths[0] + 360 - azimuths[count - 1]).toBeCloseTo(24, 4)
  })

  it('preserves proportional row elevation angles regardless of sphereRadius expansion', () => {
    const baseLayout = layoutGalleryTiers(GALLERY_DATA, 360, 5.5, 1.55)
    const expandedLayout = layoutGalleryTiers(GALLERY_DATA, 360, 12.5, 1.55)

    baseLayout.forEach((item, idx) => {
      expect(expandedLayout[idx].elevationDeg).toBeCloseTo(item.elevationDeg, 4)
      expect(expandedLayout[idx].azimuthDeg).toBeCloseTo(item.azimuthDeg, 4)
    })
  })

  it('provides valid lightweight WebP thumbnail URLs for all photos and YouTube thumbnails for videos', () => {
    GALLERY_DATA.forEach((item) => {
      expect(item.thumbnailUrl).toBeDefined()
      expect(item.thumbnailUrl.length).toBeGreaterThan(0)
      if (item.type === 'photo') {
        expect(item.thumbnailUrl).toContain('/images/gallery/thumbnails/')
        expect(item.thumbnailUrl.endsWith('.webp')).toBe(true)
      } else {
        expect(item.thumbnailUrl).toContain('img.youtube.com/vi/')
      }
    })
  })

  it('computes 5x12 (60 unique cells) and 6x12 (72 cells with 12 staggered overflow) wall grid slots', () => {
    const grid5 = computeWallSlots(GALLERY_DATA, '5x12')
    expect(grid5.primarySlots).toHaveLength(60)
    expect(grid5.overflowSlots).toHaveLength(0)
    const keys5 = new Set(grid5.primarySlots.map((s) => `${s.row}:${s.col}`))
    expect(keys5.size).toBe(60)
    expect(grid5.primarySlots.every((s) => [30, 15, 0, -15, -30].includes(s.elevationDeg))).toBe(true)

    const grid6 = computeWallSlots(GALLERY_DATA, '6x12')
    expect(grid6.primarySlots).toHaveLength(60)
    expect(grid6.overflowSlots).toHaveLength(12)
    const all6 = [...grid6.primarySlots, ...grid6.overflowSlots]
    const keys6 = new Set(all6.map((s) => `${s.row}:${s.col}`))
    expect(keys6.size).toBe(72)
    expect(all6.every((s) => [37.5, 22.5, 7.5, -7.5, -22.5, -37.5].includes(s.elevationDeg))).toBe(
      true
    )
  })

  it('partitions gallery items into video-editing (7 Halo + AMV) and photography (53 remaining)', () => {
    const videoEditing = filterGalleryItems(GALLERY_DATA, 'video-editing')
    const photography = filterGalleryItems(GALLERY_DATA, 'photography')
    const unfiltered = filterGalleryItems(GALLERY_DATA, null)

    expect(unfiltered).toHaveLength(60)
    expect(videoEditing.map((i) => i.id)).toEqual([
      'qopBymi9FYY',
      'q_25b9zlUa0',
      '5qR27jBSYaE',
      '7ZCbvoHtwSY',
      '_ZMbKpKUmsU',
      'OPB3AVjlPyg',
      'NXck93vKCpQ',
    ])
    expect(photography).toHaveLength(53)
    expect(photography.filter((i) => i.type === 'photo')).toHaveLength(31)
    expect(photography.filter((i) => i.type === 'video')).toHaveLength(22)
  })

  it('preserves default 24-degree spacing for partial rows at 360 and scales proportionally below 360', () => {
    expect(resolveChamberArcDegrees(7, 360)).toBe(360)
    expect(resolveChamberArcDegrees(53, 360)).toBe(360)

    const partial4 = Array.from({ length: 4 }, (_, idx) =>
      computePanelAzimuthDeg(idx, 4, 360)
    )
    expect(partial4).toEqual([-36, -12, 12, 36])

    const partial3 = Array.from({ length: 3 }, (_, idx) =>
      computePanelAzimuthDeg(idx, 3, 360)
    )
    expect(partial3).toEqual([-24, 0, 24])

    const partialNarrow = Array.from({ length: 3 }, (_, idx) =>
      computePanelAzimuthDeg(idx, 3, 280)
    )
    expect(partialNarrow).toEqual([-20, 0, 20])
  })

  it('places the 7 video-editing items on the inner two default rows (0-4-3-0) at default spacing', () => {
    const videoEditing = layoutGalleryTiers(filterGalleryItems(GALLERY_DATA, 'video-editing'))
    const upper = videoEditing.filter((i) => i.tier === 'upper')
    const upperMid = videoEditing.filter((i) => i.tier === 'upper-mid')
    const lowerMid = videoEditing.filter((i) => i.tier === 'lower-mid')
    const lower = videoEditing.filter((i) => i.tier === 'lower')

    expect(upper).toHaveLength(0)
    expect(upperMid).toHaveLength(4)
    expect(lowerMid).toHaveLength(3)
    expect(lower).toHaveLength(0)

    expect(upperMid.map((i) => i.azimuthDeg)).toEqual([-36, -12, 12, 36])
    expect(lowerMid.map((i) => i.azimuthDeg)).toEqual([-24, 0, 24])

    const defaultUpperMidElev = GALLERY_DATA.find((i) => i.tier === 'upper-mid')!.elevationDeg
    const defaultLowerMidElev = GALLERY_DATA.find((i) => i.tier === 'lower-mid')!.elevationDeg
    expect(upperMid.every((i) => i.elevationDeg === defaultUpperMidElev)).toBe(true)
    expect(lowerMid.every((i) => i.elevationDeg === defaultLowerMidElev)).toBe(true)
    expect(videoEditing.every((i) => Math.abs(i.azimuthDeg) <= 36)).toBe(true)

    const smallWall = computeWallSlots(videoEditing, '5x12', 360, 1.55)
    expect(smallWall.primarySlots).toHaveLength(7)
    expect(smallWall.overflowSlots).toHaveLength(0)
    expect(smallWall.primarySlots.every((s) => [15, 0, -15].includes(s.elevationDeg))).toBe(true)
  })

  it('distributes the 53 photography items across the default 4 tiers (13-14-13-13) with default spacing', () => {
    const photography = layoutGalleryTiers(filterGalleryItems(GALLERY_DATA, 'photography'))
    const upper = photography.filter((i) => i.tier === 'upper')
    const upperMid = photography.filter((i) => i.tier === 'upper-mid')
    const lowerMid = photography.filter((i) => i.tier === 'lower-mid')
    const lower = photography.filter((i) => i.tier === 'lower')

    expect(upper).toHaveLength(13)
    expect(upperMid).toHaveLength(14)
    expect(lowerMid).toHaveLength(13)
    expect(lower).toHaveLength(13)

    // Identical vertical tier elevations to the default 60-item view
    for (const tier of ['upper', 'upper-mid', 'lower-mid', 'lower'] as const) {
      const defaultElev = GALLERY_DATA.find((i) => i.tier === tier)!.elevationDeg
      const filteredTier = photography.filter((i) => i.tier === tier)
      expect(filteredTier.every((i) => i.elevationDeg === defaultElev)).toBe(true)
    }

    // Exact 24-degree horizontal step, leaving blank space behind the camera (±168° unoccupied on 13-item rows)
    for (let i = 1; i < upper.length; i++) {
      expect(upper[i].azimuthDeg - upper[i - 1].azimuthDeg).toBeCloseTo(24, 4)
    }
    expect(upper[0].azimuthDeg).toBeCloseTo(-144, 4)
    expect(upper[upper.length - 1].azimuthDeg).toBeCloseTo(144, 4)

    const photoWall = computeWallSlots(photography, '5x12', 360, 1.55)
    const countsByRow = [0, 1, 2, 3, 4].map(
      (r) => photoWall.primarySlots.filter((s) => s.row === r).length
    )
    expect(countsByRow).toEqual([10, 11, 11, 11, 10])
    expect(resolveChamberArcDegrees(GALLERY_DATA.length, 360)).toBe(360)
  })
})
