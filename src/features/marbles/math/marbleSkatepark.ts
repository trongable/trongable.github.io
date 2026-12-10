export const SKATEPARK_CENTER_X = 0
export const SKATEPARK_CENTER_Z = -2.3
export const SKATEPARK_ARENA_HALF_X = 15.6
export const SKATEPARK_ARENA_HALF_Z = 12.8
export const SKATEPARK_ARENA_MIN_Z = SKATEPARK_CENTER_Z - SKATEPARK_ARENA_HALF_Z
export const SKATEPARK_ARENA_MAX_Z = SKATEPARK_CENTER_Z + SKATEPARK_ARENA_HALF_Z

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

const BACK_WALL_CORRIDOR_CLEARANCE = 4.2

function corridorHitsRampBack(
  padX: number,
  padZ: number,
  padDirX: number,
  padDirZ: number,
  padHalfW: number,
  corridorLen: number,
  ramp: RampSpec
): boolean {
  // Only opposing directions drive marbles squarely into the flat back wall
  if (padDirX !== -ramp.dirX || padDirZ !== -ramp.dirZ) return false
  const backX = ramp.x + ramp.dirX * (ramp.length * 0.5)
  const backZ = ramp.z + ramp.dirZ * (ramp.length * 0.5)
  const relX = backX - padX
  const relZ = backZ - padZ
  const along = relX * padDirX + relZ * padDirZ
  const across = Math.abs(-relX * padDirZ + relZ * padDirX)
  return along >= -0.4 && along <= corridorLen && across <= padHalfW + ramp.width * 0.5 + 0.5
}

function pickBiasedOrthogonalDir(
  rx: number,
  rz: number,
  cx: number,
  cz: number,
  rng: () => number,
  canUseDir: (dx: number, dz: number) => boolean
): [number, number] | null {
  const nx = (rx - cx) / SKATEPARK_ARENA_HALF_X
  const nz = (rz - cz) / SKATEPARK_ARENA_HALF_Z
  const edgeFactor = Math.max(Math.abs(nx), Math.abs(nz))

  const weighted: Array<{ dir: [number, number]; weight: number }> = []
  let totalWeight = 0

  for (let i = 0; i < ORTHOGONAL_DIRS.length; i++) {
    const dir = ORTHOGONAL_DIRS[i]
    const [dx, dz] = dir
    if (!canUseDir(dx, dz)) continue

    const outwardDot = dx * nx + dz * nz
    let w = 1.0
    if (edgeFactor >= 0.52) {
      // Near edges: strongly favor inward directions, forbid pointing flat backs at nearby border pads
      if (dx * nx > 0.42 || dz * nz > 0.42) {
        w = 0
      } else if (outwardDot < -0.3) {
        w = 1.5 + 6.0 * edgeFactor
      } else {
        w = 1.0
      }
    } else if (outwardDot < -0.25) {
      w = 1.6
    }

    if (w > 0) {
      weighted.push({ dir: [dx, dz], weight: w })
      totalWeight += w
    }
  }

  if (totalWeight <= 0) return null
  let roll = rng() * totalWeight
  for (let i = 0; i < weighted.length; i++) {
    roll -= weighted[i].weight
    if (roll <= 0) return weighted[i].dir
  }
  return weighted[weighted.length - 1].dir
}

/**
 * Procedurally generates a 4x-area (2x width x 2x depth) orthogonal floor skatepark around `(0, -2.3)`:
 * - Center square hub of 4 cardinal accelerator pads pointing N (-Z), S (+Z), E (+X), W (-X)
 * - Full perimeter border lining of inward-pointing accelerator pads along all 4 arena walls
 * - Inner cardinal launch ramps + numerous procedural inner/edge ramps with inward-biased edge
 *   directions and anti-clump corridor clearances so pads never trap marbles against flat ramp backs
 */
export function generateSkateparkLayout(seed: number = 1337): SkateparkLayout {
  const rng = createSeededRng(seed)
  const cx = SKATEPARK_CENTER_X
  const cz = SKATEPARK_CENTER_Z

  // 1. Center square of 4 cardinal accelerator pads pointing outward in all 4 directions
  const hubOffset = 1.15
  const pads: AcceleratorPadSpec[] = [
    makePad('pad-center-north', cx, cz - hubOffset, 0, -1, 1.12, 1.24, 78, 13.2, {
      isCenterCardinal: true,
    }),
    makePad('pad-center-south', cx, cz + hubOffset, 0, 1, 1.12, 1.24, 78, 13.0, {
      isCenterCardinal: true,
    }),
    makePad('pad-center-east', cx + hubOffset, cz, 1, 0, 1.12, 1.24, 78, 13.2, {
      isCenterCardinal: true,
    }),
    makePad('pad-center-west', cx - hubOffset, cz, -1, 0, 1.12, 1.24, 78, 13.2, {
      isCenterCardinal: true,
    }),
  ]

  // 2. Perimeter border accelerator strips along all 4 walls (4 strips/wall), pointing strictly inward
  const borderWidth = 1.05
  const northZ = SKATEPARK_ARENA_MIN_Z + 0.56
  const southZ = SKATEPARK_ARENA_MAX_Z - 0.56
  const westX = -SKATEPARK_ARENA_HALF_X + 0.56
  const eastX = SKATEPARK_ARENA_HALF_X - 0.56

  const nsCenters = [-11.4, -3.8, 3.8, 11.4]
  const nsTags = ['w2', 'w1', 'e1', 'e2']
  nsCenters.forEach((bx, idx) => {
    pads.push(
      makePad(`pad-border-north-${nsTags[idx]}`, bx, northZ, 0, 1, 6.8, borderWidth, 74, 12.2, {
        isBorderPad: true,
      }),
      makePad(`pad-border-south-${nsTags[idx]}`, bx, southZ, 0, -1, 6.8, borderWidth, 74, 12.2, {
        isBorderPad: true,
      })
    )
  })

  const ewOffsets = [-9.2, -3.1, 3.1, 9.2]
  const ewTags = ['n2', 'n1', 's1', 's2']
  ewOffsets.forEach((dz, idx) => {
    pads.push(
      makePad(`pad-border-west-${ewTags[idx]}`, westX, cz + dz, 1, 0, 5.5, borderWidth, 74, 12.2, {
        isBorderPad: true,
      }),
      makePad(`pad-border-east-${ewTags[idx]}`, eastX, cz + dz, -1, 0, 5.5, borderWidth, 74, 12.2, {
        isBorderPad: true,
      })
    )
  })

  // 3. Four inner cardinal launch ramps with generous runway clearance before the 2x outer walls
  const ramps: RampSpec[] = [
    makeRamp('ramp-cardinal-north', cx, cz - 5.2, 0, -1, 1.75, 2.25, 1.25, true),
    makeRamp('ramp-cardinal-south', cx, cz + 5.2, 0, 1, 1.75, 2.25, 1.25, true),
    makeRamp('ramp-cardinal-east', cx + 5.7, cz, 1, 0, 1.75, 2.25, 1.28, true),
    makeRamp('ramp-cardinal-west', cx - 5.7, cz, -1, 0, 1.75, 2.25, 1.28, true),
  ]

  // Maintain wide minimum clearance so marbles can roll smoothly between all ramps
  const occupiedRamps: Array<{ x: number; z: number; r: number }> = [
    { x: cx, z: cz, r: 2.5 },
    ...ramps.map((r) => ({ x: r.x, z: r.z, r: 1.7 })),
  ]
  const occupiedPads: Array<{ x: number; z: number; r: number }> = [
    { x: cx, z: cz, r: 2.1 },
    ...ramps.map((r) => ({ x: r.x, z: r.z, r: 1.35 })),
  ]

  const isRampClear = (x: number, z: number, radius: number): boolean => {
    if (
      Math.abs(x) > SKATEPARK_ARENA_HALF_X - 2.1 ||
      z < SKATEPARK_ARENA_MIN_Z + 2.1 ||
      z > SKATEPARK_ARENA_MAX_Z - 2.1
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
      Math.abs(x) > SKATEPARK_ARENA_HALF_X - 1.65 ||
      z < SKATEPARK_ARENA_MIN_Z + 1.65 ||
      z > SKATEPARK_ARENA_MAX_Z - 1.65
    ) {
      return false
    }
    for (let i = 0; i < occupiedPads.length; i++) {
      const o = occupiedPads[i]
      if (Math.hypot(x - o.x, z - o.z) < o.r + radius) return false
    }
    return true
  }

  const isRampBackSafeFromPads = (candidate: RampSpec): boolean => {
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i]
      if (
        corridorHitsRampBack(
          p.x,
          p.z,
          p.dirX,
          p.dirZ,
          p.width * 0.5,
          BACK_WALL_CORRIDOR_CLEARANCE,
          candidate
        )
      ) {
        return false
      }
    }
    return true
  }

  const isPadSafeFromRampBacks = (
    px: number,
    pz: number,
    dirX: number,
    dirZ: number,
    halfW: number
  ): boolean => {
    for (let i = 0; i < ramps.length; i++) {
      if (
        corridorHitsRampBack(
          px,
          pz,
          dirX,
          dirZ,
          halfW,
          BACK_WALL_CORRIDOR_CLEARANCE,
          ramps[i]
        )
      ) {
        return false
      }
    }
    return true
  }

  // 4. Procedural inner-quadrant, mid-wing, and outer-edge ramps with inward edge bias
  const candidateZones: Array<{
    tag: string
    xMin: number
    xMax: number
    zMin: number
    zMax: number
  }> = [
    // 4 inner quadrant zones
    { tag: 'q-ne', xMin: 3.4, xMax: 6.4, zMin: cz - 5.2, zMax: cz - 2.6 },
    { tag: 'q-nw', xMin: -6.4, xMax: -3.4, zMin: cz - 5.2, zMax: cz - 2.6 },
    { tag: 'q-se', xMin: 3.4, xMax: 6.4, zMin: cz + 2.6, zMax: cz + 5.2 },
    { tag: 'q-sw', xMin: -6.4, xMax: -3.4, zMin: cz + 2.6, zMax: cz + 5.2 },
    // 4 outer corner zones (strong inward bias)
    { tag: 'c-ne', xMin: 9.2, xMax: 12.8, zMin: cz - 10.1, zMax: cz - 6.8 },
    { tag: 'c-nw', xMin: -12.8, xMax: -9.2, zMin: cz - 10.1, zMax: cz - 6.8 },
    { tag: 'c-se', xMin: 9.2, xMax: 12.8, zMin: cz + 6.8, zMax: cz + 10.1 },
    { tag: 'c-sw', xMin: -12.8, xMax: -9.2, zMin: cz + 6.8, zMax: cz + 10.1 },
    // 4 outer cardinal edge zones (strong inward bias toward interior)
    { tag: 'e-n', xMin: -2.4, xMax: 2.4, zMin: cz - 10.4, zMax: cz - 8.2 },
    { tag: 'e-s', xMin: -2.4, xMax: 2.4, zMin: cz + 8.2, zMax: cz + 10.4 },
    { tag: 'e-e', xMin: 10.2, xMax: 13.0, zMin: cz - 2.2, zMax: cz + 2.2 },
    { tag: 'e-w', xMin: -13.0, xMax: -10.2, zMin: cz - 2.2, zMax: cz + 2.2 },
    // 4 mid-outer wing zones
    { tag: 'w-nne', xMin: 4.5, xMax: 8.2, zMin: cz - 10.2, zMax: cz - 7.4 },
    { tag: 'w-nnw', xMin: -8.2, xMax: -4.5, zMin: cz - 10.2, zMax: cz - 7.4 },
    { tag: 'w-sse', xMin: 4.5, xMax: 8.2, zMin: cz + 7.4, zMax: cz + 10.2 },
    { tag: 'w-ssw', xMin: -8.2, xMax: -4.5, zMin: cz + 7.4, zMax: cz + 10.2 },
  ]

  candidateZones.forEach((zone) => {
    const rx = zone.xMin + rng() * (zone.xMax - zone.xMin)
    const rz = zone.zMin + rng() * (zone.zMax - zone.zMin)
    const rampLen = 1.5 + rng() * 0.35
    const rampW = 1.55 + rng() * 0.4
    const rampH = 0.92 + rng() * 0.28

    if (!isRampClear(rx, rz, 1.45)) return

    const pickedDir = pickBiasedOrthogonalDir(rx, rz, cx, cz, rng, (dx, dz) => {
      const probe = makeRamp(`probe-${zone.tag}`, rx, rz, dx, dz, rampLen, rampW, rampH)
      return isRampBackSafeFromPads(probe)
    })
    if (!pickedDir) return

    const [dirX, dirZ] = pickedDir
    const ramp = makeRamp(`ramp-${zone.tag}`, rx, rz, dirX, dirZ, rampLen, rampW, rampH)
    ramps.push(ramp)
    occupiedRamps.push({ x: rx, z: rz, r: 1.55 })
    occupiedPads.push({ x: rx, z: rz, r: 1.3 })

    // Feeder accelerator pad placed cleanly behind the low entry edge, verified against ramp backs
    const leadDist = rampLen * 0.5 + 1.3 + rng() * 0.45
    const px = rx - dirX * leadDist
    const pz = rz - dirZ * leadDist
    if (isPadClear(px, pz, 0.9) && isPadSafeFromRampBacks(px, pz, dirX, dirZ, 0.55)) {
      pads.push(makePad(`pad-${zone.tag}`, px, pz, dirX, dirZ, 1.05, 1.25, 74, 12.4))
      occupiedPads.push({ x: px, z: pz, r: 1.0 })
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
