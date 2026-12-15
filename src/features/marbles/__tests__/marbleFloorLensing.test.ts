import { describe, it, expect } from 'vitest'
import { MARBLE_SPECS, randomizeMarbleSpecs } from '@/features/marbles/data/marblesData'
import {
  MARBLE_FLOOR_Y,
  createMarbleStates,
  stepMarblePhysics,
} from '@/features/marbles/math/marblePhysics'
import type { MarbleBodyState } from '@/features/marbles/math/marblePhysicsTypes'

function createTestRng(initialSeed: number): () => number {
  let seed = initialSeed
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

function placeSleepingMarbleOnFloor(b: MarbleBodyState, x: number, z: number): void {
  b.x = x
  b.z = z
  b.y = MARBLE_FLOOR_Y + b.radius
  b.vx = 0
  b.vy = 0
  b.vz = 0
  b.hasJoinedPile = true
  b.isSleeping = true
}

describe('marbleFloorLensing physics', () => {
  it('attracts marbles in concave mode, repels in convex mode, and wakes sleeping marbles', () => {
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    placeSleepingMarbleOnFloor(bodies[0], 0.8, 1.5)

    stepMarblePhysics(bodies, 1 / 60, {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 6.0,
      gravityWellRadius: 2.8,
      gravityWellSign: 1,
    })

    expect(bodies[0].isSleeping).toBe(false)
    expect(bodies[0].vx).toBeLessThan(0)
    expect(bodies[0].x).toBeLessThan(0.8)

    bodies[0].vx = 0
    bodies[0].vz = 0
    const xBeforeRepel = bodies[0].x
    stepMarblePhysics(bodies, 1 / 60, {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 6.0,
      gravityWellRadius: 2.8,
      gravityWellSign: -1,
    })

    expect(bodies[0].vx).toBeGreaterThan(0)
    expect(bodies[0].x).toBeGreaterThan(xBeforeRepel)

    bodies[0].vx = 0
    bodies[0].vz = 0
    bodies[0].isSleeping = true
    const xBeforeOff = bodies[0].x
    stepMarblePhysics(bodies, 1 / 60, {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: false,
      gravityWellStrength: 6.0,
      gravityWellRadius: 2.8,
      gravityWellSign: 1,
    })

    expect(bodies[0].isSleeping).toBe(true)
    expect(bodies[0].x).toBe(xBeforeOff)
  })

  it('sinks marbles accurately into a concave floor dip and keeps colliding pairs inside the dip', () => {
    const bodies = createMarbleStates([MARBLE_SPECS[0], MARBLE_SPECS[1]])
    placeSleepingMarbleOnFloor(bodies[0], -0.15, 1.5)
    placeSleepingMarbleOnFloor(bodies[1], 0.25, 1.5)

    const zeroStrengthWellOpts = {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 0,
      gravityWellRadius: 2.8,
      floorLensMode: 'concave' as const,
      floorLensStrength: 0.9,
      floorLensIntensity: 1,
    }
    // Cursor activates a concave well directly under the sleeping pair (zero horizontal force to isolate slope + heightfield)
    for (let i = 0; i < 120; i++) {
      stepMarblePhysics(bodies, 1 / 60, zeroStrengthWellOpts)
    }
    // Note: when gravityWellStrength=0, well depth scales to 0 (flat floor)
    expect(bodies[0].y).toBeCloseTo(MARBLE_FLOOR_Y + bodies[0].radius, 3)

    const activeDipOpts = {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 4.5,
      gravityWellRadius: 2.8,
      gravityWellSign: 1,
      floorLensMode: 'concave' as const,
      floorLensStrength: 0.9,
      floorLensIntensity: 1,
    }
    // With gravity well strength active (4.5 -> 1x floorLensStrength = -0.9 dip):
    for (let i = 0; i < 180; i++) {
      stepMarblePhysics(bodies, 1 / 60, activeDipOpts)
    }

    bodies.forEach((b) => {
      // Sunk deep below flat floor level (MARBLE_FLOOR_Y + b.radius) and not snapped up by collisions
      expect(b.y).toBeLessThan(MARBLE_FLOOR_Y + b.radius - 0.65)
      expect(b.y).toBeGreaterThanOrEqual(MARBLE_FLOOR_Y - 0.9 + b.radius - 0.01)
    })

    // Pair stays separated in 3D without snapping onto flat floor
    const pairDist = Math.hypot(
      bodies[1].x - bodies[0].x,
      bodies[1].y - bodies[0].y,
      bodies[1].z - bodies[0].z
    )
    expect(pairDist).toBeGreaterThanOrEqual(bodies[0].radius + bodies[1].radius - 0.005)
  })

  it('lifts marbles atop a convex floor dome and rolls off-center marbles down the slope', () => {
    const specs = randomizeMarbleSpecs(MARBLE_SPECS.slice(0, 2), createTestRng(2026))
    const bodies = createMarbleStates(specs)
    // Marble 0 sits at the convex peak; Marble 1 sits slightly off-center on the +X slope
    placeSleepingMarbleOnFloor(bodies[0], 0, 1.5)
    placeSleepingMarbleOnFloor(bodies[1], 0.6, 1.5)

    const convexOpts = {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 4.5,
      gravityWellRadius: 2.8,
      floorLensMode: 'convex' as const,
      floorLensStrength: 0.8,
      floorLensIntensity: 1,
    }
    for (let i = 0; i < 60; i++) {
      stepMarblePhysics(bodies, 1 / 60, convexOpts)
    }

    // Peak marble is lifted cleanly onto the +0.8 convex dome
    expect(bodies[0].y).toBeCloseTo(MARBLE_FLOOR_Y + 0.8 + bodies[0].radius, 2)
    // Off-center marble slides outward down the +X slope and stays on/above the dome
    expect(bodies[1].x).toBeGreaterThan(0.75)
    expect(bodies[1].y).toBeGreaterThan(MARBLE_FLOOR_Y + bodies[1].radius + 0.05)
  })

  it('lets sleeping marbles roll smoothly without premature sleep-latch braking when woken by a gravity well', () => {
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    const b = bodies[0]
    placeSleepingMarbleOnFloor(b, -0.7, 1.5)

    const pulseOpts = {
      floorY: MARBLE_FLOOR_Y,
      cursorWorldX: 0.4,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 8.0,
      gravityWellRadius: 2.0,
      gravityWellSign: 1,
      floorLensMode: 'concave' as const,
      floorLensStrength: 0.55,
      floorLensIntensity: 1,
    }
    // Brief concave pulse pulls the marble toward the cursor, then cursor leaves so it coasts across the floor
    for (let i = 0; i < 12; i++) {
      stepMarblePhysics(bodies, 1 / 60, pulseOpts)
    }

    const xAfterPulse = b.x
    const speedAfterPulse = Math.hypot(b.vx, b.vz)
    expect(speedAfterPulse).toBeGreaterThan(0.5)

    const coastOpts = { floorY: MARBLE_FLOOR_Y }
    // Coast for 1 full second with no cursor active: marble keeps rolling smoothly (> 40% distance beyond pulse)
    for (let i = 0; i < 60; i++) {
      stepMarblePhysics(bodies, 1 / 60, coastOpts)
    }

    expect(b.x - xAfterPulse).toBeGreaterThan(0.35)
    expect(b.isSleeping).toBe(false)
  })
})
