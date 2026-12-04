export const SKATEPARK_CENTER_X = 0
export const SKATEPARK_CENTER_Z = -2.3
export const SKATEPARK_ARENA_HALF_X = 7.8
export const SKATEPARK_ARENA_MIN_Z = -8.7
export const SKATEPARK_ARENA_MAX_Z = 4.1

export interface RampSpec {
  id: string
  x: number
  z: number
  dirX: number
  dirZ: number
  length: number
  width: number
  height: number
  angle: number
  boostAccel: number
  targetSpeed: number
  isCardinalReturn?: boolean
}

export interface AcceleratorPadSpec {
  id: string
  x: number
  z: number
  dirX: number
  dirZ: number
  width: number
  length: number
  angle: number
  boostAccel: number
  targetSpeed: number
  isCenterCardinal?: boolean
  isBorderPad?: boolean
}

export interface SkateparkLayout {
  seed: number
  centerX: number
  centerZ: number
  ramps: RampSpec[]
  pads: AcceleratorPadSpec[]
}

const ORTHOGONAL_DIRS: readonly [number, number][] = [
  [0, -1], // North (-Z)
  [0, 1], // South (+Z)
  [1, 0], // East (+X)
  [-1, 0], // West (-X)
]

function createSeededRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function makeRamp(
  id: string,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  length: number,
  width: number,
  height: number,
  isCardinalReturn?: boolean
): RampSpec {
  const mag = Math.hypot(dirX, dirZ) || 1
  const nx = Math.round(dirX / mag)
  const nz = Math.round(dirZ / mag)
  return {
    id,
    x,
    z,
    dirX: nx,
    dirZ: nz,
    length,
    width,
    height,
    angle: Math.atan2(nx, nz),
    boostAccel: 64,
    targetSpeed: 13.5,
    isCardinalReturn,
  }
}

function makePad(
  id: string,
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  width: number,
  length: number,
  boostAccel: number,
  targetSpeed: number,
  flags?: { isCenterCardinal?: boolean; isBorderPad?: boolean }
): AcceleratorPadSpec {
  const mag = Math.hypot(dirX, dirZ) || 1
  const nx = Math.round(dirX / mag)
  const nz = Math.round(dirZ / mag)
  return {
    id,
    x,
    z,
    dirX: nx,
    dirZ: nz,
    width,
    length,
    angle: Math.atan2(nx, nz),
    boostAccel,
    targetSpeed,
    isCenterCardinal: flags?.isCenterCardinal,
    isBorderPad: flags?.isBorderPad,
  }
}

/**
 * Evaluates a curved concave kicker ramp height at normalized position `u in [0, 1]`
 * (0 = flush low entry edge, 1 = raised launch lip).
 */
export function evaluateRampHeight(ramp: RampSpec, u: number): number {
  const clamped = Math.max(0, Math.min(1, u))
  return ramp.height * Math.pow(clamped, 1.75)
}

/**
 * Evaluates analytic dHeight / dAlong along the ramp direction for smooth 3D launch velocity.
 */
export function evaluateRampSlope(ramp: RampSpec, u: number): number {
  const clamped = Math.max(0.001, Math.min(1, u))
  return (1.75 * ramp.height * Math.pow(clamped, 0.75)) / Math.max(0.2, ramp.length)
}

/**
 * Procedurally generates a spacious orthogonal floor skatepark around `(0, -2.3)`:
 * - Center square hub of 4 cardinal accelerator pads pointing N (-Z), S (+Z), E (+X), W (-X)
 * - Full perimeter border lining of inward-pointing accelerator pads along all 4 arena walls
 * - Strictly orthogonal outer return ramps & generously spaced procedural quadrant ramps + feeder pads
 */
export function generateSkateparkLayout(seed: number = 1337): SkateparkLayout {
  const rng = createSeededRng(seed)
  const cx = SKATEPARK_CENTER_X
  const cz = SKATEPARK_CENTER_Z

  // 1. Center square of 4 cardinal accelerator pads pointing outward in all 4 directions
  const hubOffset = 1.15
  const pads: AcceleratorPadSpec[] = [
    makePad('pad-center-north', cx, cz - hubOffset, 0, -1, 1.12, 1.24, 78, 13.0, {
      isCenterCardinal: true,
    }),
    makePad('pad-center-south', cx, cz + hubOffset, 0, 1, 1.12, 1.24, 78, 12.6, {
      isCenterCardinal: true,
    }),
    makePad('pad-center-east', cx + hubOffset, cz, 1, 0, 1.12, 1.24, 78, 13.0, {
      isCenterCardinal: true,
    }),
    makePad('pad-center-west', cx - hubOffset, cz, -1, 0, 1.12, 1.24, 78, 13.0, {
      isCenterCardinal: true,
    }),
  ]

  // 2. Perimeter border accelerator strips along all 4 walls, pointing strictly inward
  const borderWidth = 1.05
  const northZ = SKATEPARK_ARENA_MIN_Z + 0.56
  const southZ = SKATEPARK_ARENA_MAX_Z - 0.56
  const westX = -SKATEPARK_ARENA_HALF_X + 0.56
  const eastX = SKATEPARK_ARENA_HALF_X - 0.56

  pads.push(
    makePad('pad-border-north-w', -3.6, northZ, 0, 1, 6.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-north-e', 3.6, northZ, 0, 1, 6.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-south-w', -3.6, southZ, 0, -1, 6.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-south-e', 3.6, southZ, 0, -1, 6.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-west-n', westX, cz - 2.9, 1, 0, 5.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-west-s', westX, cz + 2.9, 1, 0, 5.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-east-n', eastX, cz - 2.9, -1, 0, 5.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    }),
    makePad('pad-border-east-s', eastX, cz + 2.9, -1, 0, 5.4, borderWidth, 72, 11.8, {
      isBorderPad: true,
    })
  )

  // 3. Four cardinal launch ramps placed wide downrange with generous runway spacing
  const ramps: RampSpec[] = [
    makeRamp('ramp-cardinal-north', cx, cz - 4.75, 0, -1, 1.75, 2.25, 1.25, true),
    makeRamp('ramp-cardinal-south', cx, cz + 4.7, 0, 1, 1.7, 2.25, 1.2, true),
    makeRamp('ramp-cardinal-east', cx + 5.35, cz, 1, 0, 1.75, 2.25, 1.28, true),
    makeRamp('ramp-cardinal-west', cx - 5.35, cz, -1, 0, 1.75, 2.25, 1.28, true),
  ]

  // Maintain wide minimum clearance so marbles can roll smoothly between all ramps
  const occupiedRamps: Array<{ x: number; z: number; r: number }> = [
    { x: cx, z: cz, r: 2.3 },
    ...ramps.map((r) => ({ x: r.x, z: r.z, r: 1.55 })),
  ]
  const occupiedPads: Array<{ x: number; z: number; r: number }> = [
    { x: cx, z: cz, r: 1.9 },
    ...ramps.map((r) => ({ x: r.x, z: r.z, r: 1.25 })),
  ]

  const isRampClear = (x: number, z: number, radius: number): boolean => {
    if (
      Math.abs(x) > SKATEPARK_ARENA_HALF_X - 2.0 ||
      z < SKATEPARK_ARENA_MIN_Z + 2.0 ||
      z > SKATEPARK_ARENA_MAX_Z - 2.0
    ) {
      return false
    }
    for (let i = 0; i < occupiedRamps.length; i++) {
      const o = occupiedRamps[i]
      if (Math.hypot(x - o.x, z - o.z) < o.r + radius) return false
    }
    return true
  }

  const isPadClear = (x: number, z: number, radius: number): boolean => {
    if (
      Math.abs(x) > SKATEPARK_ARENA_HALF_X - 1.45 ||
      z < SKATEPARK_ARENA_MIN_Z + 1.45 ||
      z > SKATEPARK_ARENA_MAX_Z - 1.45
    ) {
      return false
    }
    for (let i = 0; i < occupiedPads.length; i++) {
      const o = occupiedPads[i]
      if (Math.hypot(x - o.x, z - o.z) < o.r + radius) return false
    }
    return true
  }

  // 4. Procedural strictly orthogonal quadrant ramps + aligned feeder accelerator pads
  const quadrantAnchors = [
    { qx: 1, qz: -1 }, // NE
    { qx: -1, qz: -1 }, // NW
    { qx: 1, qz: 1 }, // SE
    { qx: -1, qz: 1 }, // SW
  ]

  quadrantAnchors.forEach((quad, qIdx) => {
    // Choose an orthogonal direction cleanly across or outward-orthogonal in each quadrant
    const dirCandidates: readonly [number, number][] = [
      [quad.qx, 0],
      [0, quad.qz],
      [-quad.qx, 0],
      [0, -quad.qz],
    ]
    const pickIdx = Math.floor(rng() * 2) + (qIdx % 2)
    const [dirX, dirZ] = ORTHOGONAL_DIRS.find(
      ([dx, dz]) =>
        dx === dirCandidates[pickIdx % dirCandidates.length][0] &&
        dz === dirCandidates[pickIdx % dirCandidates.length][1]
    ) ?? [quad.qx, 0]

    const rx = cx + quad.qx * (3.75 + rng() * 0.85)
    const rz = cz + quad.qz * (3.15 + rng() * 0.75)
    const rampLen = 1.45 + rng() * 0.25
    const rampW = 1.45 + rng() * 0.25
    const rampH = 0.88 + rng() * 0.24

    if (isRampClear(rx, rz, 1.35)) {
      ramps.push(makeRamp(`ramp-quad-${qIdx}`, rx, rz, dirX, dirZ, rampLen, rampW, rampH))
      occupiedRamps.push({ x: rx, z: rz, r: 1.45 })
      occupiedPads.push({ x: rx, z: rz, r: 1.2 })

      // Feeder accelerator pad placed cleanly behind the low entry edge, aimed into the ramp
      const leadDist = rampLen * 0.5 + 1.25 + rng() * 0.35
      const px = rx - dirX * leadDist
      const pz = rz - dirZ * leadDist
      if (isPadClear(px, pz, 0.75)) {
        pads.push(makePad(`pad-quad-${qIdx}`, px, pz, dirX, dirZ, 1.0, 1.22, 74, 12.2))
        occupiedPads.push({ x: px, z: pz, r: 0.85 })
      }
    }
  })

  return {
    seed,
    centerX: cx,
    centerZ: cz,
    ramps,
    pads,
  }
}
