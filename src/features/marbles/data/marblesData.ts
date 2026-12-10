export interface MarbleSpec {
  id: string
  imageUrl: string
  imageWidth: number
  imageHeight: number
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

interface NumericRange {
  readonly min: number
  readonly max: number
}

interface MarbleMedia {
  readonly id: string
  readonly imageUrl: string
  readonly imageWidth: number
  readonly imageHeight: number
  readonly imageAspect: number
}

export const MARBLE_SPEC_RANGES = {
  radius: { min: 0.185, max: 0.39 } as NumericRange,
  spawnX: { min: -2.85, max: 2.85 } as NumericRange,
  spawnZ: { min: -7.2, max: -2.0 } as NumericRange,
  forwardSpeed: { min: 1.52, max: 2.04 } as NumericRange,
  lateralDrift: { min: -0.18, max: 0.18 } as NumericRange,
  restitution: { min: 0.4, max: 0.54 } as NumericRange,
  spawnY: { base: 3.1, step: 0.24, jitter: 0.18 },
  fullTurnRad: Math.PI * 2,
} as const

/** Natural [width, height] pixel dimensions for marble-01..marble-46 textures. */
const MARBLE_IMAGE_DIMENSIONS: readonly (readonly [number, number])[] = [
  [768, 1024], [768, 1024], [768, 1024], [768, 1020], [685, 1024],
  [767, 1024], [768, 1024], [768, 1024], [768, 576], [768, 1024],
  [768, 1024], [768, 942], [768, 576], [768, 960], [275, 314],
  [280, 318], [768, 503], [600, 600], [768, 505], [768, 721],
  [768, 1024], [768, 1024], [682, 1024], [410, 588], [768, 1024],
  [682, 1024], [682, 1024], [768, 512], [768, 576], [679, 1024],
  [768, 1024], [768, 1024], [768, 1024], [768, 767], [768, 1024],
  [768, 432], [768, 1024], [768, 1024], [768, 1024], [768, 1024],
  [768, 961], [768, 576], [768, 597], [768, 1024], [640, 640],
  [768, 1024],
]

const MARBLE_MEDIA: readonly MarbleMedia[] = MARBLE_IMAGE_DIMENSIONS.map(([width, height], idx) => {
  const id = `marble-${String(idx + 1).padStart(2, '0')}`
  return {
    id,
    imageUrl: `/images/marbles/${id}.webp`,
    imageWidth: width,
    imageHeight: height,
    imageAspect: width / height,
  }
})

function sampleRange(range: NumericRange, rng: () => number): number {
  return range.min + rng() * (range.max - range.min)
}

function sampleCenteredJitter(halfSpan: number, rng: () => number): number {
  return (rng() - 0.5) * 2 * halfSpan
}

function createLinearSpace(count: number, range: NumericRange): number[] {
  if (count <= 0) return []
  if (count === 1) return [(range.min + range.max) * 0.5]
  const span = range.max - range.min
  return Array.from({ length: count }, (_, i) => range.min + (i / (count - 1)) * span)
}

function roundToMilli(value: number): number {
  return Math.round(value * 1000) / 1000
}

function shuffleArray<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function buildSpecsFromMedia(
  mediaList: readonly MarbleMedia[],
  rng: () => number,
  shuffleMediaOrder: boolean
): MarbleSpec[] {
  const count = mediaList.length
  if (count === 0) return []

  const orderedMedia = shuffleMediaOrder ? shuffleArray(mediaList, rng) : mediaList
  const { radius, spawnX, spawnZ, forwardSpeed, lateralDrift, restitution, spawnY, fullTurnRad } =
    MARBLE_SPEC_RANGES

  const radiusStep = (radius.max - radius.min) / Math.max(1, count - 1)
  const radiusJitterHalf = radiusStep * 0.32
  const laneStep = (spawnX.max - spawnX.min) / Math.max(1, count - 1)
  const spawnXJitterHalf = laneStep * 0.5

  const shuffledRadii = shuffleArray(createLinearSpace(count, radius), rng)
  const shuffledLanes = shuffleArray(createLinearSpace(count, spawnX), rng)

  return orderedMedia.map((media, idx) => ({
    id: media.id,
    imageUrl: media.imageUrl,
    imageWidth: media.imageWidth,
    imageHeight: media.imageHeight,
    imageAspect: media.imageAspect,
    radius: roundToMilli(shuffledRadii[idx] + sampleCenteredJitter(radiusJitterHalf, rng)),
    spawnX: shuffledLanes[idx] + sampleCenteredJitter(spawnXJitterHalf, rng),
    spawnZ: sampleRange(spawnZ, rng),
    spawnY: spawnY.base + idx * spawnY.step + rng() * spawnY.jitter,
    forwardSpeed: sampleRange(forwardSpeed, rng),
    lateralDrift: sampleRange(lateralDrift, rng),
    restitution: sampleRange(restitution, rng),
    swirlPhase: rng() * fullTurnRad,
  }))
}

export const MARBLE_SPECS: MarbleSpec[] = buildSpecsFromMedia(MARBLE_MEDIA, Math.random, false)

/**
 * Randomizes marble photo order, radii, horizontal lanes, drop stagger heights,
 * and initial velocities on page load while keeping spacing physically clean.
 */
export function randomizeMarbleSpecs(
  baseSpecs: MarbleSpec[] = MARBLE_SPECS,
  rng: () => number = Math.random
): MarbleSpec[] {
  return buildSpecsFromMedia(baseSpecs, rng, true)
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

/**
 * Picks 1 to 4 distinct marble indices to receive RGB chromatic aberration
 * during a single glitch burst.
 */
export function pickGlitchingMarbleIndices(
  totalCount: number,
  rng: () => number = Math.random
): number[] {
  if (totalCount <= 0) return []
  const maxPick = Math.min(4, totalCount)
  const count = 1 + Math.floor(rng() * maxPick)
  const pool: number[] = []
  for (let i = 0; i < totalCount; i++) {
    pool.push(i)
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = pool[i]
    pool[i] = pool[j]
    pool[j] = tmp
  }
  return pool.slice(0, count)
}
