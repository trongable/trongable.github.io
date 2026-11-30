import { describe, it, expect } from 'vitest'
import { ABOUT_MARBLE_SPECS, randomizeMarbleSpecs } from '../data/aboutData'
import {
  ABOUT_FLOOR_Y,
  MARBLE_FRONT_STOP_Z,
  createMarbleStates,
  kickMarblesForMayhem,
  knockMarble,
  stepMarblePhysics,
} from '../math/marblePhysics'
import { generateSkateparkLayout } from '../math/marbleSkatepark'
import { pickGlitchingMarbleIndices } from '../scene/MarbleCascade'

describe('marblePhysics', () => {
  it('pulls falling marbles down onto the mesh floor, bounces, and rolls toward the camera', () => {
    const bodies = createMarbleStates(ABOUT_MARBLE_SPECS)
    expect(bodies).toHaveLength(14)

    const initialZ = bodies.map((b) => b.z)

    for (let step = 0; step < 240; step++) {
      stepMarblePhysics(bodies, 1 / 60, ABOUT_FLOOR_Y)
    }

    bodies.forEach((b, idx) => {
      expect(b.y).toBeGreaterThanOrEqual(ABOUT_FLOOR_Y + b.radius - 0.0001)
      expect(b.z).toBeGreaterThan(initialZ[idx])
      expect(b.rotX).toBeGreaterThan(0)
    })
  })

  it('stops all 14 unique marbles in front of the camera without dropping or spawning more', () => {
    const bodies = createMarbleStates(ABOUT_MARBLE_SPECS)

    for (let step = 0; step < 720; step++) {
      stepMarblePhysics(bodies, 1 / 60, ABOUT_FLOOR_Y)
    }

    expect(bodies).toHaveLength(14)
    bodies.forEach((b) => {
      expect(b.z).toBeLessThanOrEqual(MARBLE_FRONT_STOP_Z - b.radius + 0.001)
      expect(b.z).toBeGreaterThan(-1.2)
      expect(b.y).toBeGreaterThanOrEqual(ABOUT_FLOOR_Y + b.radius - 0.0001)
      expect(Math.abs(b.vx)).toBeLessThan(0.05)
      expect(Math.abs(b.vz)).toBeLessThan(0.05)
    })

    const snapshot = bodies.map((b) => ({ x: b.x, y: b.y, z: b.z }))
    for (let step = 0; step < 120; step++) {
      stepMarblePhysics(bodies, 1 / 60, ABOUT_FLOOR_Y)
    }
    bodies.forEach((b, idx) => {
      expect(Math.abs(b.x - snapshot[idx].x)).toBeLessThan(0.01)
      expect(Math.abs(b.y - snapshot[idx].y)).toBeLessThan(0.01)
      expect(Math.abs(b.z - snapshot[idx].z)).toBeLessThan(0.01)
    })
  })

  it('separates overlapping marbles via pairwise elastic collisions', () => {
    const bodies = createMarbleStates(ABOUT_MARBLE_SPECS.slice(0, 2))
    bodies[0].x = 0
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].z = 0
    bodies[1].x = 0.05
    bodies[1].y = ABOUT_FLOOR_Y + bodies[1].radius
    bodies[1].z = 0

    stepMarblePhysics(bodies, 1 / 60, ABOUT_FLOOR_Y)

    const dist = Math.hypot(
      bodies[1].x - bodies[0].x,
      bodies[1].y - bodies[0].y,
      bodies[1].z - bodies[0].z
    )
    expect(dist).toBeGreaterThanOrEqual(bodies[0].radius + bodies[1].radius - 0.001)
  })

  it('knocks a tapped marble backward and transfers momentum to neighboring marbles', () => {
    // 1. Unobstructed knock-back moves the tapped marble backward and pops it upward
    const single = createMarbleStates([ABOUT_MARBLE_SPECS[0]])
    single[0].x = 0
    single[0].y = ABOUT_FLOOR_Y + single[0].radius
    single[0].z = 1.6
    single[0].vx = 0
    single[0].vz = 0

    knockMarble(single, 0, { x: 0.1, y: single[0].y, z: 1.7 })
    expect(single[0].vz).toBeLessThan(-2.0)
    expect(single[0].vy).toBeGreaterThan(1.5)

    for (let step = 0; step < 15; step++) {
      stepMarblePhysics(single, 1 / 60, ABOUT_FLOOR_Y)
    }
    expect(single[0].z).toBeLessThan(1.4)

    // 2. Knocking a marble into another marble transfers backward momentum to the neighbor
    const pair = createMarbleStates(ABOUT_MARBLE_SPECS.slice(0, 2))
    pair[0].x = 0
    pair[0].y = ABOUT_FLOOR_Y + pair[0].radius
    pair[0].z = 1.6
    pair[0].vx = 0
    pair[0].vz = 0

    const initialBackZ = 1.6 - (pair[0].radius + pair[1].radius + 0.02)
    pair[1].x = 0
    pair[1].y = ABOUT_FLOOR_Y + pair[1].radius
    pair[1].z = initialBackZ
    pair[1].vx = 0
    pair[1].vz = 0

    knockMarble(pair, 0)
    for (let step = 0; step < 20; step++) {
      stepMarblePhysics(pair, 1 / 60, ABOUT_FLOOR_Y)
    }
    expect(pair[1].z).toBeLessThan(initialBackZ)
  })

  it('moves and pops settled marbles when phone tilt and shake impulses are supplied', () => {
    const bodies = createMarbleStates([ABOUT_MARBLE_SPECS[0]])
    bodies[0].x = 0
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].z = 1.5
    bodies[0].vx = 0
    bodies[0].vz = 0

    stepMarblePhysics(bodies, 1 / 60, {
      floorY: ABOUT_FLOOR_Y,
      tiltAccelX: 6.0,
      tiltAccelZ: -5.0,
      shakeImpulseY: 2.5,
    })

    expect(bodies[0].vy).toBeGreaterThan(1.5)

    for (let step = 0; step < 30; step++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        tiltAccelX: 6.0,
        tiltAccelZ: -5.0,
      })
    }

    expect(bodies[0].x).toBeGreaterThan(0.1)
    expect(bodies[0].z).toBeLessThan(1.5)
  })

  it('keeps stacked and resting marbles completely settled with zero jitter across randomized mobile and desktop piles', () => {
    for (const laneHalfWidth of [1.15, 2.7]) {
      for (let run = 0; run < 8; run++) {
        let seed = 1000 + run * 7919
        const rng = () => {
          seed = (seed * 1664525 + 1013904223) % 4294967296
          return seed / 4294967296
        }

        const bodies = createMarbleStates(
          randomizeMarbleSpecs(ABOUT_MARBLE_SPECS, rng),
          laneHalfWidth
        )

        // Settle for 18 seconds (16 staggered marbles)
        for (let step = 0; step < 1080; step++) {
          stepMarblePhysics(bodies, 1 / 60, { floorY: ABOUT_FLOOR_Y, laneHalfWidth })
        }

        const settled = bodies.map((b) => ({ x: b.x, y: b.y, z: b.z }))

        // Run another 5 seconds undisturbed — zero jitter or skipping allowed
        let maxFrameDelta = 0
        for (let step = 0; step < 300; step++) {
          const prev = bodies.map((b) => ({ x: b.x, y: b.y, z: b.z }))
          stepMarblePhysics(bodies, 1 / 60, { floorY: ABOUT_FLOOR_Y, laneHalfWidth })
          bodies.forEach((b, idx) => {
            const d = Math.hypot(b.x - prev[idx].x, b.y - prev[idx].y, b.z - prev[idx].z)
            if (d > maxFrameDelta) maxFrameDelta = d
          })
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
  })

  it('attracts marbles in concave mode, repels in convex mode, and wakes sleeping marbles', () => {
    const bodies = createMarbleStates([ABOUT_MARBLE_SPECS[0]])
    bodies[0].x = 0.8
    bodies[0].z = 1.5
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].hasJoinedPile = true
    bodies[0].isSleeping = true

    // Concave (sign = +1): wakes sleeping marble and pulls it toward cursor (0, 1.5)
    stepMarblePhysics(bodies, 1 / 60, {
      floorY: ABOUT_FLOOR_Y,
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

    // Convex (sign = -1): pushes marble away from cursor (0, 1.5)
    bodies[0].vx = 0
    bodies[0].vz = 0
    const xBeforeRepel = bodies[0].x
    stepMarblePhysics(bodies, 1 / 60, {
      floorY: ABOUT_FLOOR_Y,
      cursorWorldX: 0,
      cursorWorldZ: 1.5,
      cursorActive: true,
      gravityWellStrength: 6.0,
      gravityWellRadius: 2.8,
      gravityWellSign: -1,
    })

    expect(bodies[0].vx).toBeGreaterThan(0)
    expect(bodies[0].x).toBeGreaterThan(xBeforeRepel)

    // Inactive cursor: sleeping marble remains asleep with zero motion
    bodies[0].vx = 0
    bodies[0].vz = 0
    bodies[0].isSleeping = true
    const xBeforeOff = bodies[0].x
    stepMarblePhysics(bodies, 1 / 60, {
      floorY: ABOUT_FLOOR_Y,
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

  it('accelerates marbles across pads, launches them up ramps, and never sleeps in mayhemMode', () => {
    const layout = generateSkateparkLayout(77)
    const eastPad = layout.pads.find((p) => p.id === 'pad-center-east')!
    const eastRamp = layout.ramps.find((r) => r.id === 'ramp-cardinal-east')!

    const bodies = createMarbleStates([ABOUT_MARBLE_SPECS[0], ABOUT_MARBLE_SPECS[1]])
    bodies[0].x = eastPad.x
    bodies[0].z = eastPad.z
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].isSleeping = true

    // Step across pad boost: marble wakes immediately and receives strong directional kick
    for (let i = 0; i < 12; i++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        mayhemMode: true,
        ramps: layout.ramps,
        acceleratorPads: layout.pads,
      })
    }
    expect(bodies[0].isSleeping).toBe(false)
    expect(bodies[0].vx).toBeGreaterThan(5.0)

    // Place marble entering the East curved ramp at high speed -> climbs and launches upward
    bodies[0].x = eastRamp.x
    bodies[0].z = eastRamp.z
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 7.5
    bodies[0].vy = 0
    bodies[0].vz = 0
    for (let i = 0; i < 6; i++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        mayhemMode: true,
        ramps: layout.ramps,
        acceleratorPads: layout.pads,
      })
    }
    expect(bodies[0].y).toBeGreaterThan(ABOUT_FLOOR_Y + bodies[0].radius + 0.05)
    expect(bodies[0].vy).toBeGreaterThan(0.2)

    // Verify mayhemMode + kickMarblesForMayhem keeps marbles awake & moving indefinitely
    const allBodies = createMarbleStates(ABOUT_MARBLE_SPECS)
    allBodies.forEach((b) => {
      b.isSleeping = true
      b.y = ABOUT_FLOOR_Y + b.radius
      b.vx = 0
      b.vy = 0
      b.vz = 0
    })
    kickMarblesForMayhem(allBodies)
    for (let i = 0; i < 240; i++) {
      stepMarblePhysics(allBodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        mayhemMode: true,
        ramps: layout.ramps,
        acceleratorPads: layout.pads,
      })
    }
    allBodies.forEach((b) => {
      expect(b.isSleeping).toBe(false)
    })
  })

  it('picks 1 to 4 unique marbles for full-sphere glitch bursts', () => {
    for (let i = 0; i < 30; i++) {
      const picked = pickGlitchingMarbleIndices(14)
      expect(picked.length).toBeGreaterThanOrEqual(1)
      expect(picked.length).toBeLessThanOrEqual(4)
      expect(new Set(picked).size).toBe(picked.length)
      picked.forEach((idx) => {
        expect(idx).toBeGreaterThanOrEqual(0)
        expect(idx).toBeLessThan(14)
      })
    }
  })
})
