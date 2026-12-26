import { describe, it, expect } from 'vitest'
import {
  MARBLE_SPECS,
  randomizeMarbleSpecs,
} from '@/features/marbles/data/marblesData'
import { pickGlitchingMarbleIndices } from '@/features/marbles/math/marbleGlitchMath'
import {
  MARBLE_FLOOR_Y,
  MARBLE_FRONT_STOP_Z,
  createMarbleStates,
  knockMarble,
  stepMarblePhysics,
} from '@/features/marbles/math/marblePhysics'
import type { MarbleBodyState } from '@/features/marbles/math/marblePhysicsTypes'

const IS_CI = Boolean(
  (globalThis as { process?: { env?: { CI?: string } } }).process?.env?.CI
)

function createTestRng(initialSeed: number): () => number {
  let seed = initialSeed
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function placeBodyOnFloor(b: MarbleBodyState, x: number, z: number, vx = 0, vz = 0): void {
  b.x = x
  b.y = MARBLE_FLOOR_Y + b.radius
  b.z = z
  b.vx = vx
  b.vy = 0
  b.vz = vz
}

describe('marblePhysics', () => {
  it('pulls falling marbles down onto the mesh floor, bounces, and rolls toward the camera', () => {
    const specs = randomizeMarbleSpecs(MARBLE_SPECS.slice(0, 8), createTestRng(2026))
    const bodies = createMarbleStates(specs)
    expect(bodies).toHaveLength(8)

    const initialZ = bodies.map((b) => b.z)

    for (let step = 0; step < 180; step++) {
      stepMarblePhysics(bodies, 1 / 60, MARBLE_FLOOR_Y)
    }

    bodies.forEach((b, idx) => {
      expect(b.y).toBeGreaterThanOrEqual(MARBLE_FLOOR_Y + b.radius - 0.0001)
      expect(b.z).toBeGreaterThan(initialZ[idx])
      expect(b.rotX).toBeGreaterThan(0)
      expect(Math.hypot(b.qx, b.qy, b.qz, b.qw)).toBeCloseTo(1, 5)
    })
  })

  it('stops all 46 unique marbles in front of the camera without dropping or spawning more', () => {
    const bodies = createMarbleStates(randomizeMarbleSpecs(MARBLE_SPECS, createTestRng(2026)))

    for (let step = 0; step < 1200; step++) {
      stepMarblePhysics(bodies, 1 / 60, MARBLE_FLOOR_Y)
    }

    expect(bodies).toHaveLength(46)
    bodies.forEach((b) => {
      expect(b.z).toBeLessThanOrEqual(MARBLE_FRONT_STOP_Z - b.radius + 0.001)
      expect(b.z).toBeGreaterThan(-2.35)
      expect(b.y).toBeGreaterThanOrEqual(MARBLE_FLOOR_Y + b.radius - 0.0001)
      expect(Math.abs(b.vx)).toBeLessThan(0.05)
      expect(Math.abs(b.vz)).toBeLessThan(0.05)
    })

    const snapshot = bodies.map((b) => ({ x: b.x, y: b.y, z: b.z }))
    for (let step = 0; step < 120; step++) {
      stepMarblePhysics(bodies, 1 / 60, MARBLE_FLOOR_Y)
    }
    bodies.forEach((b, idx) => {
      expect(Math.abs(b.x - snapshot[idx].x)).toBeLessThan(0.01)
      expect(Math.abs(b.y - snapshot[idx].y)).toBeLessThan(0.01)
      expect(Math.abs(b.z - snapshot[idx].z)).toBeLessThan(0.01)
    })
  })

  it('separates overlapping marbles via pairwise elastic collisions', () => {
    const bodies = createMarbleStates(MARBLE_SPECS.slice(0, 2))
    placeBodyOnFloor(bodies[0], 0, 0)
    placeBodyOnFloor(bodies[1], 0.05, 0)

    stepMarblePhysics(bodies, 1 / 60, MARBLE_FLOOR_Y)

    const dist = Math.hypot(
      bodies[1].x - bodies[0].x,
      bodies[1].y - bodies[0].y,
      bodies[1].z - bodies[0].z
    )
    expect(dist).toBeGreaterThanOrEqual(bodies[0].radius + bodies[1].radius - 0.001)
  })

  it('knocks a tapped marble backward and transfers momentum to neighboring marbles', () => {
    const single = createMarbleStates([MARBLE_SPECS[0]])
    placeBodyOnFloor(single[0], 0, 1.6)

    knockMarble(single, 0, { x: 0.1, y: single[0].y, z: 1.7 })
    expect(single[0].vz).toBeLessThan(-2.0)
    expect(single[0].vy).toBeGreaterThan(1.5)

    for (let step = 0; step < 15; step++) {
      stepMarblePhysics(single, 1 / 60, MARBLE_FLOOR_Y)
    }
    expect(single[0].z).toBeLessThan(1.4)

    const pair = createMarbleStates(MARBLE_SPECS.slice(0, 2))
    placeBodyOnFloor(pair[0], 0, 1.6)

    const initialBackZ = 1.6 - (pair[0].radius + pair[1].radius + 0.02)
    placeBodyOnFloor(pair[1], 0, initialBackZ)

    knockMarble(pair, 0)
    for (let step = 0; step < 20; step++) {
      stepMarblePhysics(pair, 1 / 60, MARBLE_FLOOR_Y)
    }
    expect(pair[1].z).toBeLessThan(initialBackZ)
  })

  it('moves and pops settled marbles when phone tilt and shake impulses are supplied', () => {
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    placeBodyOnFloor(bodies[0], 0, 1.5)

    stepMarblePhysics(bodies, 1 / 60, {
      floorY: MARBLE_FLOOR_Y,
      tiltAccelX: 6.0,
      tiltAccelZ: -5.0,
      shakeImpulseY: 2.5,
    })

    expect(bodies[0].vy).toBeGreaterThan(1.5)

    const tiltOpts = {
      floorY: MARBLE_FLOOR_Y,
      tiltAccelX: 6.0,
      tiltAccelZ: -5.0,
    }
    for (let step = 0; step < 30; step++) {
      stepMarblePhysics(bodies, 1 / 60, tiltOpts)
    }

    expect(bodies[0].x).toBeGreaterThan(0.1)
    expect(bodies[0].z).toBeLessThan(1.5)
  })

  it('keeps stacked and resting marbles completely settled with zero jitter across randomized mobile and desktop piles', () => {
    for (const laneHalfWidth of [1.8, 4.3]) {
      const stepOpts = { floorY: MARBLE_FLOOR_Y, laneHalfWidth }
      for (let run = 0; run < 8; run++) {
        const rng = createTestRng(1000 + run * 7919)
        const bodies = createMarbleStates(
          randomizeMarbleSpecs(MARBLE_SPECS, rng),
          laneHalfWidth
        )

        for (let step = 0; step < 2100; step++) {
          stepMarblePhysics(bodies, 1 / 60, stepOpts)
        }

        const settled = bodies.map((b) => ({ x: b.x, y: b.y, z: b.z }))

        let maxFrameDelta = 0
        for (let step = 0; step < 300; step++) {
          stepMarblePhysics(bodies, 1 / 60, stepOpts)
          for (let idx = 0; idx < bodies.length; idx++) {
            const b = bodies[idx]
            const d = Math.hypot(
              b.x - settled[idx].x,
              b.y - settled[idx].y,
              b.z - settled[idx].z
            )
            if (d > maxFrameDelta) maxFrameDelta = d
          }
        }

        expect(maxFrameDelta).toBe(0)
        bodies.forEach((b, idx) => {
          expect(b.isSleeping).toBe(true)
          expect(b.x).toBe(settled[idx].x)
          expect(b.y).toBe(settled[idx].y)
          expect(b.z).toBe(settled[idx].z)
        })
      }
    }
  }, IS_CI ? 30000 : 10000)

  it('rolls accurately without sliding at very slow sub-millimeter-per-frame speeds', () => {
    const spec = { ...MARBLE_SPECS[0], swirlPhase: 1.35, radius: 0.25 }
    const bodies = createMarbleStates([spec])
    const b = bodies[0]
    placeBodyOnFloor(b, 0, 1.5, 0.015, 0.015)
    b.hasJoinedPile = true
    b.isSleeping = false

    const startQx = b.qx
    const startQy = b.qy
    const startQz = b.qz
    const startQw = b.qw
    const startX = b.x
    const startZ = b.z

    const stepOpts = { floorY: MARBLE_FLOOR_Y }
    for (let i = 0; i < 10; i++) {
      stepMarblePhysics(bodies, 1 / 120, stepOpts)
    }

    const totalDist = Math.hypot(b.x - startX, b.z - startZ)
    expect(totalDist).toBeGreaterThan(0.0004)
    expect(totalDist).toBeLessThan(0.01)

    const dot = Math.abs(startQx * b.qx + startQy * b.qy + startQz * b.qz + startQw * b.qw)
    const rotatedAngle = 2 * Math.acos(Math.min(1, dot))
    expect(rotatedAngle).toBeCloseTo(totalDist / b.radius, 3)
  })

  it('rotates strictly around the world perpendicular axis regardless of initial swirlPhase', () => {
    const spec = { ...MARBLE_SPECS[0], swirlPhase: Math.PI * 0.7, radius: 0.3 }
    const bodies = createMarbleStates([spec])
    const b = bodies[0]
    placeBodyOnFloor(b, 0, 1.5, 1.8, 0)
    b.forwardSpeed = 0
    b.hasJoinedPile = true
    b.isSleeping = false

    const startX = b.x
    const startQ = { x: b.qx, y: b.qy, z: b.qz, w: b.qw }

    stepMarblePhysics(bodies, 1 / 60, { floorY: MARBLE_FLOOR_Y })

    const dx = b.x - startX
    expect(dx).toBeGreaterThan(0.01)
    const dqX = b.qx * startQ.w - b.qw * startQ.x - b.qy * startQ.z + b.qz * startQ.y
    const dqY = b.qy * startQ.w - b.qw * startQ.y - b.qz * startQ.x + b.qx * startQ.z
    const dqZ = b.qz * startQ.w - b.qw * startQ.z - b.qx * startQ.y + b.qy * startQ.x
    const dqW = b.qw * startQ.w + b.qx * startQ.x + b.qy * startQ.y + b.qz * startQ.z
    const expectedAngle = dx / b.radius
    expect(Math.abs(dqX)).toBeLessThan(1e-4)
    expect(Math.abs(dqY)).toBeLessThan(1e-4)
    expect(dqZ).toBeLessThan(0)
    expect(2 * Math.atan2(Math.abs(dqZ), dqW)).toBeCloseTo(expectedAngle, 4)
  })

  it('picks 1 to 4 unique marbles for full-sphere glitch bursts', () => {
    for (let i = 0; i < 30; i++) {
      const picked = pickGlitchingMarbleIndices(46)
      expect(picked.length).toBeGreaterThanOrEqual(1)
      expect(picked.length).toBeLessThanOrEqual(4)
      expect(new Set(picked).size).toBe(picked.length)
      picked.forEach((idx) => {
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(46)
      })
    }
  })
})
