import { describe, it, expect } from 'vitest'
import { MARBLE_SPECS, randomizeMarbleSpecs } from '../data/marblesData'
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
    const bodies = createMarbleStates(MARBLE_SPECS)
    expect(bodies).toHaveLength(14)

    const initialZ = bodies.map((b) => b.z)

    for (let step = 0; step < 240; step++) {
      stepMarblePhysics(bodies, 1 / 60, ABOUT_FLOOR_Y)
    }

    bodies.forEach((b, idx) => {
      expect(b.y).toBeGreaterThanOrEqual(ABOUT_FLOOR_Y + b.radius - 0.0001)
      expect(b.z).toBeGreaterThan(initialZ[idx])
      expect(b.rotX).toBeGreaterThan(0)
      expect(Math.hypot(b.qx, b.qy, b.qz, b.qw)).toBeCloseTo(1, 5)
    })
  })

  it('stops all 14 unique marbles in front of the camera without dropping or spawning more', () => {
    const bodies = createMarbleStates(MARBLE_SPECS)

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
    const bodies = createMarbleStates(MARBLE_SPECS.slice(0, 2))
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
    const single = createMarbleStates([MARBLE_SPECS[0]])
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

    const pair = createMarbleStates(MARBLE_SPECS.slice(0, 2))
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
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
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
          randomizeMarbleSpecs(MARBLE_SPECS, rng),
          laneHalfWidth
        )

        for (let step = 0; step < 1080; step++) {
          stepMarblePhysics(bodies, 1 / 60, { floorY: ABOUT_FLOOR_Y, laneHalfWidth })
        }

        const settled = bodies.map((b) => ({ x: b.x, y: b.y, z: b.z }))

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
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    bodies[0].x = 0.8
    bodies[0].z = 1.5
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].hasJoinedPile = true
    bodies[0].isSleeping = true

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

    const bodies = createMarbleStates([MARBLE_SPECS[0], MARBLE_SPECS[1]])
    bodies[0].x = eastPad.x
    bodies[0].z = eastPad.z
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].isSleeping = true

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

    const allBodies = createMarbleStates(MARBLE_SPECS)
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

  it('rolls accurately without sliding at very slow sub-millimeter-per-frame speeds', () => {
    const spec = { ...MARBLE_SPECS[0], swirlPhase: 1.35, radius: 0.25 }
    const bodies = createMarbleStates([spec])
    const b = bodies[0]
    b.x = 0
    b.y = ABOUT_FLOOR_Y + b.radius
    b.z = 1.5
    b.vx = 0.015
    b.vy = 0
    b.vz = 0.015
    b.hasJoinedPile = true
    b.isSleeping = false

    const startQx = b.qx
    const startQy = b.qy
    const startQz = b.qz
    const startQw = b.qw
    const startX = b.x
    const startZ = b.z

    for (let i = 0; i < 10; i++) {
      stepMarblePhysics(bodies, 1 / 120, { floorY: ABOUT_FLOOR_Y })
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
    b.x = 0
    b.y = ABOUT_FLOOR_Y + b.radius
    b.z = 1.5
    b.vx = 1.8
    b.vy = 0
    b.vz = 0
    b.forwardSpeed = 0
    b.hasJoinedPile = true
    b.isSleeping = false

    const startX = b.x
    const startQ = { x: b.qx, y: b.qy, z: b.qz, w: b.qw }

    stepMarblePhysics(bodies, 1 / 60, { floorY: ABOUT_FLOOR_Y })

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

  it('sinks marbles accurately into a concave floor dip and keeps colliding pairs inside the dip', () => {
    const bodies = createMarbleStates([MARBLE_SPECS[0], MARBLE_SPECS[1]])
    bodies[0].x = -0.15
    bodies[0].z = 1.5
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].hasJoinedPile = true
    bodies[0].isSleeping = true

    bodies[1].x = 0.25
    bodies[1].z = 1.5
    bodies[1].y = ABOUT_FLOOR_Y + bodies[1].radius
    bodies[1].vx = 0
    bodies[1].vy = 0
    bodies[1].vz = 0
    bodies[1].hasJoinedPile = true
    bodies[1].isSleeping = true

    // Cursor activates a concave well directly under the sleeping pair (zero horizontal force to isolate slope + heightfield)
    for (let i = 0; i < 120; i++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        cursorWorldX: 0,
        cursorWorldZ: 1.5,
        cursorActive: true,
        gravityWellStrength: 0,
        gravityWellRadius: 2.8,
        floorLensMode: 'concave',
        floorLensStrength: 0.9,
        floorLensIntensity: 1,
        // Keep floorLensAmp active even with gravityWellStrength=0 by testing via explicit floorLensStrength + default well
      })
    }
    // Note: when gravityWellStrength=0, well depth scales to 0 (flat floor)
    expect(bodies[0].y).toBeCloseTo(ABOUT_FLOOR_Y + bodies[0].radius, 3)

    // With gravity well strength active (4.5 -> 1x floorLensStrength = -0.9 dip):
    for (let i = 0; i < 180; i++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        cursorWorldX: 0,
        cursorWorldZ: 1.5,
        cursorActive: true,
        gravityWellStrength: 4.5,
        gravityWellRadius: 2.8,
        floorLensMode: 'concave',
        floorLensStrength: 0.9,
        floorLensIntensity: 1,
      })
    }

    bodies.forEach((b) => {
      // Sunk deep below flat floor level (ABOUT_FLOOR_Y + b.radius) and not snapped up by collisions
      expect(b.y).toBeLessThan(ABOUT_FLOOR_Y + b.radius - 0.65)
      expect(b.y).toBeGreaterThanOrEqual(ABOUT_FLOOR_Y - 0.9 + b.radius - 0.01)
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
    const bodies = createMarbleStates([MARBLE_SPECS[0], MARBLE_SPECS[1]])
    // Marble 0 sits at the convex peak; Marble 1 sits slightly off-center on the +X slope
    bodies[0].x = 0
    bodies[0].z = 1.5
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 0
    bodies[0].vy = 0
    bodies[0].vz = 0
    bodies[0].hasJoinedPile = true
    bodies[0].isSleeping = true

    bodies[1].x = 0.6
    bodies[1].z = 1.5
    bodies[1].y = ABOUT_FLOOR_Y + bodies[1].radius
    bodies[1].vx = 0
    bodies[1].vy = 0
    bodies[1].vz = 0
    bodies[1].hasJoinedPile = true
    bodies[1].isSleeping = true

    for (let i = 0; i < 60; i++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        cursorWorldX: 0,
        cursorWorldZ: 1.5,
        cursorActive: true,
        gravityWellStrength: 4.5,
        gravityWellRadius: 2.8,
        floorLensMode: 'convex',
        floorLensStrength: 0.8,
        floorLensIntensity: 1,
      })
    }

    // Peak marble is lifted cleanly onto the +0.8 convex dome
    expect(bodies[0].y).toBeCloseTo(ABOUT_FLOOR_Y + 0.8 + bodies[0].radius, 2)
    // Off-center marble slides outward down the +X slope and stays on/above the dome
    expect(bodies[1].x).toBeGreaterThan(0.75)
    expect(bodies[1].y).toBeGreaterThan(ABOUT_FLOOR_Y + bodies[1].radius + 0.05)
  })

  it('conforms skatepark ramp contact height to curved floor displacement', () => {
    const layout = generateSkateparkLayout(77)
    const eastRamp = layout.ramps.find((r) => r.id === 'ramp-cardinal-east')!
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    bodies[0].x = eastRamp.x
    bodies[0].z = eastRamp.z
    bodies[0].y = ABOUT_FLOOR_Y + bodies[0].radius
    bodies[0].vx = 6.0
    bodies[0].vy = 0
    bodies[0].vz = 0

    stepMarblePhysics(bodies, 1 / 60, {
      floorY: ABOUT_FLOOR_Y,
      mayhemMode: true,
      ramps: layout.ramps,
      acceleratorPads: layout.pads,
    })
    const flatRampY = bodies[0].y

    const bodiesConvex = createMarbleStates([MARBLE_SPECS[0]])
    bodiesConvex[0].x = eastRamp.x
    bodiesConvex[0].z = eastRamp.z
    bodiesConvex[0].y = ABOUT_FLOOR_Y + 0.7 + bodiesConvex[0].radius
    bodiesConvex[0].vx = 6.0
    bodiesConvex[0].vy = 0
    bodiesConvex[0].vz = 0

    stepMarblePhysics(bodiesConvex, 1 / 60, {
      floorY: ABOUT_FLOOR_Y,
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

  it('lets sleeping marbles roll smoothly without premature sleep-latch braking when woken by a gravity well', () => {
    const bodies = createMarbleStates([MARBLE_SPECS[0]])
    const b = bodies[0]
    b.x = -0.7
    b.z = 1.5
    b.y = ABOUT_FLOOR_Y + b.radius
    b.vx = 0
    b.vy = 0
    b.vz = 0
    b.hasJoinedPile = true
    b.isSleeping = true

    // Brief concave pulse pulls the marble toward the cursor, then cursor leaves so it coasts across the floor
    for (let i = 0; i < 12; i++) {
      stepMarblePhysics(bodies, 1 / 60, {
        floorY: ABOUT_FLOOR_Y,
        cursorWorldX: 0.4,
        cursorWorldZ: 1.5,
        cursorActive: true,
        gravityWellStrength: 8.0,
        gravityWellRadius: 2.0,
        gravityWellSign: 1,
        floorLensMode: 'concave',
        floorLensStrength: 0.55,
        floorLensIntensity: 1,
      })
    }

    const xAfterPulse = b.x
    const speedAfterPulse = Math.hypot(b.vx, b.vz)
    expect(speedAfterPulse).toBeGreaterThan(0.5)

    // Coast for 1 full second with no cursor active: marble keeps rolling smoothly (> 40% distance beyond pulse)
    for (let i = 0; i < 60; i++) {
      stepMarblePhysics(bodies, 1 / 60, { floorY: ABOUT_FLOOR_Y })
    }

    expect(b.x - xAfterPulse).toBeGreaterThan(0.35)
    expect(b.isSleeping).toBe(false)
  })
})
