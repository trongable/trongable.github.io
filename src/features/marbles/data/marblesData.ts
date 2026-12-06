export interface MarbleSpec {
  id: string
  imageUrl: string
  imageAspect: number
  radius: number
  spawnX: number
  spawnZ: number
  spawnY: number
  forwardSpeed: number
  lateralDrift: number
  restitution: number
  swirlPhase: number
}

export const MARBLE_SPECS: MarbleSpec[] = [
  {
    id: 'marble-01',
    imageUrl: '/images/about/marble-01.webp',
    imageAspect: 768 / 1024,
    radius: 0.26,
    spawnX: -1.35,
    spawnZ: -1.8,
    spawnY: 3.6,
    forwardSpeed: 1.85,
    lateralDrift: 0.16,
    restitution: 0.46,
    swirlPhase: 0.2,
  },
  {
    id: 'marble-02',
    imageUrl: '/images/about/marble-02.webp',
    imageAspect: 768 / 1024,
    radius: 0.35,
    spawnX: -0.55,
    spawnZ: -3.2,
    spawnY: 4.8,
    forwardSpeed: 1.65,
    lateralDrift: -0.1,
    restitution: 0.42,
    swirlPhase: 1.1,
  },
  {
    id: 'marble-03',
    imageUrl: '/images/about/marble-03.webp',
    imageAspect: 768 / 1024,
    radius: 0.21,
    spawnX: 0.4,
    spawnZ: -1.5,
    spawnY: 4.1,
    forwardSpeed: 2.05,
    lateralDrift: -0.14,
    restitution: 0.52,
    swirlPhase: 2.0,
  },
  {
    id: 'marble-04',
    imageUrl: '/images/about/marble-04.webp',
    imageAspect: 768 / 1020,
    radius: 0.39,
    spawnX: 1.15,
    spawnZ: -4.0,
    spawnY: 5.9,
    forwardSpeed: 1.55,
    lateralDrift: -0.18,
    restitution: 0.4,
    swirlPhase: 2.9,
  },
  {
    id: 'marble-05',
    imageUrl: '/images/about/marble-05.webp',
    imageAspect: 685 / 1024,
    radius: 0.29,
    spawnX: 1.55,
    spawnZ: -2.4,
    spawnY: 5.2,
    forwardSpeed: 1.75,
    lateralDrift: -0.2,
    restitution: 0.48,
    swirlPhase: 3.7,
  },
  {
    id: 'marble-06',
    imageUrl: '/images/about/marble-06.webp',
    imageAspect: 767 / 1024,
    radius: 0.32,
    spawnX: -1.1,
    spawnZ: -4.8,
    spawnY: 7.0,
    forwardSpeed: 1.7,
    lateralDrift: 0.18,
    restitution: 0.45,
    swirlPhase: 4.5,
  },
  {
    id: 'marble-07',
    imageUrl: '/images/about/marble-07.webp',
    imageAspect: 768 / 1024,
    radius: 0.23,
    spawnX: 0.65,
    spawnZ: -5.4,
    spawnY: 8.1,
    forwardSpeed: 1.95,
    lateralDrift: -0.12,
    restitution: 0.5,
    swirlPhase: 5.4,
  },
  {
    id: 'marble-08',
    imageUrl: '/images/about/marble-08.webp',
    imageAspect: 768 / 1024,
    radius: 0.28,
    spawnX: -1.45,
    spawnZ: -2.8,
    spawnY: 8.7,
    forwardSpeed: 1.8,
    lateralDrift: 0.14,
    restitution: 0.44,
    swirlPhase: 0.6,
  },
  {
    id: 'marble-09',
    imageUrl: '/images/about/marble-09.webp',
    imageAspect: 768 / 576,
    radius: 0.34,
    spawnX: -0.2,
    spawnZ: -4.2,
    spawnY: 9.2,
    forwardSpeed: 1.6,
    lateralDrift: 0.08,
    restitution: 0.43,
    swirlPhase: 1.5,
  },
  {
    id: 'marble-10',
    imageUrl: '/images/about/marble-10.webp',
    imageAspect: 768 / 1024,
    radius: 0.22,
    spawnX: 0.95,
    spawnZ: -2.1,
    spawnY: 9.7,
    forwardSpeed: 2.0,
    lateralDrift: -0.15,
    restitution: 0.49,
    swirlPhase: 2.4,
  },
  {
    id: 'marble-11',
    imageUrl: '/images/about/marble-11.webp',
    imageAspect: 768 / 1024,
    radius: 0.25,
    spawnX: 1.35,
    spawnZ: -3.5,
    spawnY: 10.3,
    forwardSpeed: 1.88,
    lateralDrift: -0.16,
    restitution: 0.47,
    swirlPhase: 4.0,
  },
  {
    id: 'marble-12',
    imageUrl: '/images/about/marble-12.webp',
    imageAspect: 768 / 942,
    radius: 0.31,
    spawnX: -0.4,
    spawnZ: -1.9,
    spawnY: 10.9,
    forwardSpeed: 1.72,
    lateralDrift: 0.11,
    restitution: 0.45,
    swirlPhase: 4.9,
  },
  {
    id: 'marble-13',
    imageUrl: '/images/about/marble-13.webp',
    imageAspect: 768 / 576,
    radius: 0.33,
    spawnX: -1.25,
    spawnZ: -3.9,
    spawnY: 11.5,
    forwardSpeed: 1.66,
    lateralDrift: 0.17,
    restitution: 0.42,
    swirlPhase: 0.9,
  },
  {
    id: 'marble-14',
    imageUrl: '/images/about/marble-14.webp',
    imageAspect: 768 / 960,
    radius: 0.27,
    spawnX: 0.85,
    spawnZ: -4.8,
    spawnY: 12.1,
    forwardSpeed: 1.82,
    lateralDrift: -0.13,
    restitution: 0.48,
    swirlPhase: 2.2,
  },
]

const BASE_MARBLE_RADII = [
  0.20, 0.21, 0.22, 0.23, 0.24, 0.25, 0.26,
  0.27, 0.28, 0.29, 0.31, 0.33, 0.35, 0.37,
]

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

/**
 * Randomizes marble photo order, radii, horizontal lanes, drop stagger heights,
 * and initial velocities on page load while keeping spacing physically clean.
 */
export function randomizeMarbleSpecs(
  baseSpecs: MarbleSpec[] = MARBLE_SPECS,
  rng: () => number = Math.random
): MarbleSpec[] {
  const shuffledMedia = shuffleArray(
    baseSpecs.map((s) => ({ id: s.id, imageUrl: s.imageUrl, imageAspect: s.imageAspect })),
    rng
  )
  const shuffledRadii = shuffleArray(BASE_MARBLE_RADII, rng)
  const laneOffsets = shuffleArray(
    [-1.5, -1.27, -1.04, -0.81, -0.58, -0.35, -0.12, 0.12, 0.35, 0.58, 0.81, 1.04, 1.27, 1.5],
    rng
  )

  return shuffledMedia.map((media, idx) => {
    const baseR = shuffledRadii[idx % shuffledRadii.length]
    const radius = Math.round((baseR + (rng() - 0.5) * 0.024) * 1000) / 1000
    const spawnX = laneOffsets[idx % laneOffsets.length] + (rng() - 0.5) * 0.18
    const spawnY = 3.4 + idx * 0.52 + rng() * 0.28
    const spawnZ = -5.4 + rng() * 3.8
    const forwardSpeed = 1.52 + rng() * 0.52
    const lateralDrift = (rng() - 0.5) * 0.36
    const restitution = 0.40 + rng() * 0.14
    const swirlPhase = rng() * Math.PI * 2

    return {
      id: media.id,
      imageUrl: media.imageUrl,
      imageAspect: media.imageAspect,
      radius,
      spawnX,
      spawnZ,
      spawnY,
      forwardSpeed,
      lateralDrift,
      restitution,
      swirlPhase,
    }
  })
}

/**
 * Selects a marble index strictly different from `excludeIndex` when multiple marbles exist.
 */
export function pickDistinctMarbleIndex(
  excludeIndex: number,
  totalCount: number,
  rng: () => number = Math.random
): number {
  if (totalCount <= 1) return 0
  const offset = 1 + Math.floor(rng() * (totalCount - 1))
  return (excludeIndex + offset) % totalCount
}
