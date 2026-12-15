import { describe, it, expect } from 'vitest'
import { MARBLE_SPECS } from '@/features/marbles/data/marblesData'
import {
  MARBLE_FLOOR_Y,
  createMarbleStates,
  kickMarblesForMayhem,
  stepMarblePhysics,
} from '@/features/marbles/math/marblePhysics'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
import {
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
  evaluateRampHeight,
} from '@/features/marbles/math/marbleSkateparkTypes'

describe('marbleSkateparkPhysics', () => {
  it('accelerates marbles across pads, launches them up ramps, and never sleeps in mayhemMode', () => {
    const layout = generateSkateparkLayout(77)
    const eastPad = layout.pads.find((p) => p.id === 'pad-center-east')!
    const eastRamp = layout.ramps.find((r) => r.id === 'ramp-cardinal-east')!
    const mayhemOpts = {
      floorY: MARBLE_FLOOR_Y,
      mayhemMode: true,
      ramps: layout.ramps,
      acceleratorPads: layout.pads,
    }

    const bodies = createMarbleStates([MARBLE_SPECS[0], MARBLE_SPECS[1]])
    bodies[0].x = eastPad.x
    bodies[0].z = eastPad.z
    bodies[0].y = MARBLE_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].isSleeping = true

    for (let i = 0; i < 12; i++) {
      stepMarblePhysics(bodies, 1 / 60, mayhemOpts)
    }
    expect(bodies[0].isSleeping).toBe(false)
    expect(bodies[0].vx).toBeGreaterThan(5.0)

    bodies[0].x = eastRamp.x
    bodies[0].z = eastRamp.z
    bodies[0].y = MARBLE_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 7.5
    bodies[0].vy = 0
    bodies[0].vz = 0
    for (let i = 0; i < 6; i++) {
      stepMarblePhysics(bodies, 1 / 60, mayhemOpts)
    }
    expect(bodies[0].y).toBeGreaterThan(MARBLE_FLOOR_Y + bodies[0].radius + 0.05)
    expect(bodies[0].vy).toBeGreaterThan(0.2)

    const allBodies = createMarbleStates(MARBLE_SPECS)
    allBodies.forEach((b) => {
      b.isSleeping = true
      b.y = MARBLE_FLOOR_Y + b.radius
      b.vx = 0
      b.vy = 0
      b.vz = 0
    })
    kickMarblesForMayhem(allBodies)
    for (let i = 0; i < 240; i++) {
      stepMarblePhysics(allBodies, 1 / 60, mayhemOpts)
    }
    allBodies.forEach((b) => {
      expect(b.isSleeping).toBe(false)
    })
  })

  it('conforms skatepark ramp contact height to curved floor displacement', () => {
    const layout = generateSkateparkLayout(77)
    const eastRamp = layout.ramps.find((r) => r.id === 'ramp-cardinal-east')!
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    bodies[0].x = eastRamp.x
    bodies[0].z = eastRamp.z
    bodies[0].y = MARBLE_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 6.0
    bodies[0].vy = 0
    bodies[0].vz = 0

    stepMarblePhysics(bodies, 1 / 60, {
      floorY: MARBLE_FLOOR_Y,
      mayhemMode: true,
      ramps: layout.ramps,
      acceleratorPads: layout.pads,
    })
    const flatRampY = bodies[0].y

    const bodiesConvex = createMarbleStates([MARBLE_SPECS[0]])
    bodiesConvex[0].x = eastRamp.x
    bodiesConvex[0].z = eastRamp.z
    bodiesConvex[0].y = MARBLE_FLOOR_Y + 0.7 + bodiesConvex[0].radius
    bodiesConvex[0].vx = 6.0
    bodiesConvex[0].vy = 0
    bodiesConvex[0].vz = 0

    stepMarblePhysics(bodiesConvex, 1 / 60, {
      floorY: MARBLE_FLOOR_Y,
      mayhemMode: true,
      ramps: layout.ramps,
      acceleratorPads: layout.pads,
      cursorWorldX: eastRamp.x,
      cursorWorldZ: eastRamp.z,
      cursorActive: true,
      gravityWellStrength: 4.5,
      gravityWellRadius: 2.8,
      floorLensMode: 'convex',
      floorLensStrength: 0.7,
      floorLensIntensity: 1,
    })

    expect(bodiesConvex[0].y).toBeGreaterThan(flatRampY + 0.55)
  })

  it('prevents clipping through ramp decks, side walls, back walls, and during 46-marble mayhem', () => {
    const layout = generateSkateparkLayout(77)
    const eastRamp = layout.ramps.find((r) => r.id === 'ramp-cardinal-east')!
    const isolatedRampOpts = {
      floorY: MARBLE_FLOOR_Y,
      mayhemMode: true,
      ramps: [eastRamp],
      acceleratorPads: [],
    }

    // 1. High-speed downward drop directly onto steep upper ramp deck (no drop-through hole)
    const dropBodies = createMarbleStates([MARBLE_SPECS[0]])
    dropBodies[0].x = eastRamp.x + eastRamp.length * 0.35
    dropBodies[0].z = eastRamp.z
    dropBodies[0].y = MARBLE_FLOOR_Y + eastRamp.height + 0.35
    dropBodies[0].vx = 0
    dropBodies[0].vy = -9.5
    dropBodies[0].vz = 0

    for (let i = 0; i < 15; i++) {
      stepMarblePhysics(dropBodies, 1 / 60, isolatedRampOpts)
      const along = dropBodies[0].x - eastRamp.x
      const u = Math.max(0, Math.min(1, (along + eastRamp.length * 0.5) / eastRamp.length))
      if (Math.abs(along) <= eastRamp.length * 0.5) {
        const deckY = MARBLE_FLOOR_Y + evaluateRampHeight(eastRamp, u)
        expect(dropBodies[0].y).toBeGreaterThanOrEqual(deckY + dropBodies[0].radius * 0.55)
      }
    }

    // 2. Lateral impact against solid side wall bounces outward instead of entering ramp interior
    const sideBodies = createMarbleStates([MARBLE_SPECS[0]])
    sideBodies[0].x = eastRamp.x + eastRamp.length * 0.2
    sideBodies[0].z = eastRamp.z + eastRamp.width * 0.5 + sideBodies[0].radius + 0.04
    sideBodies[0].y = MARBLE_FLOOR_Y + sideBodies[0].radius
    sideBodies[0].vx = 0
    sideBodies[0].vy = 0
    sideBodies[0].vz = -8.0

    for (let i = 0; i < 6; i++) {
      stepMarblePhysics(sideBodies, 1 / 60, isolatedRampOpts)
      expect(sideBodies[0].z).toBeGreaterThanOrEqual(
        eastRamp.z + eastRamp.width * 0.5 + sideBodies[0].radius - 0.01
      )
    }
    expect(sideBodies[0].vz).toBeGreaterThan(0)

    // 3. Perpendicular back-wall impact rebounds and adds lateral slide to avoid stalling
    const backBodies = createMarbleStates([MARBLE_SPECS[0]])
    backBodies[0].x = eastRamp.x + eastRamp.length * 0.5 + backBodies[0].radius + 0.03
    backBodies[0].z = eastRamp.z
    backBodies[0].y = MARBLE_FLOOR_Y + backBodies[0].radius
    backBodies[0].vx = -7.0
    backBodies[0].vy = 0
    backBodies[0].vz = 0

    stepMarblePhysics(backBodies, 1 / 60, isolatedRampOpts)
    expect(backBodies[0].vx).toBeGreaterThan(1.0)
    expect(Math.abs(backBodies[0].vz)).toBeGreaterThan(0.2)

    // 4. Full 46-marble 600-step mayhem run stays inside 4x arena and never penetrates inside any ramp
    const allBodies = createMarbleStates(MARBLE_SPECS)
    const fullMayhemOpts = {
      floorY: MARBLE_FLOOR_Y,
      mayhemMode: true,
      ramps: layout.ramps,
      acceleratorPads: layout.pads,
    }
    kickMarblesForMayhem(allBodies)
    for (let step = 0; step < 600; step++) {
      stepMarblePhysics(allBodies, 1 / 60, fullMayhemOpts)
    }
    allBodies.forEach((b) => {
      expect(Math.abs(b.x)).toBeLessThanOrEqual(SKATEPARK_ARENA_HALF_X - b.radius + 0.01)
      expect(b.z).toBeGreaterThanOrEqual(SKATEPARK_ARENA_MIN_Z + b.radius - 0.01)
      expect(b.z).toBeLessThanOrEqual(SKATEPARK_ARENA_MAX_Z - b.radius + 0.01)
      layout.ramps.forEach((ramp) => {
        const dx = b.x - ramp.x
        const dz = b.z - ramp.z
        const along = dx * ramp.dirX + dz * ramp.dirZ
        const across = -dx * ramp.dirZ + dz * ramp.dirX
        const halfLen = ramp.length * 0.5
        const halfW = ramp.width * 0.5
        if (Math.abs(along) < halfLen - 0.05 && Math.abs(across) < halfW - 0.05) {
          const u = (along + halfLen) / ramp.length
          const deckY = MARBLE_FLOOR_Y + evaluateRampHeight(ramp, u)
          expect(b.y).toBeGreaterThanOrEqual(deckY + b.radius * 0.45)
        }
      })
    })
  })
})
