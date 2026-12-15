import { describe, it, expect } from 'vitest'
import { generateSkateparkLayout } from '@/features/marbles/math/marbleSkatepark'
import {
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_ARENA_HALF_Z,
  SKATEPARK_ARENA_MAX_Z,
  SKATEPARK_ARENA_MIN_Z,
  SKATEPARK_CENTER_X,
  SKATEPARK_CENTER_Z,
  evaluateRampHeight,
  evaluateRampSlope,
} from '@/features/marbles/math/marbleSkateparkTypes'
import { buildRampGeometries } from '@/features/marbles/scene/rampGeometryBuilder'

describe('marbleSkatepark', () => {
  it('expands the arena 4x (2x width, 2x depth) with center hub and 16 inward-pointing border pads', () => {
    const layout = generateSkateparkLayout(42)

    expect(SKATEPARK_ARENA_HALF_X).toBe(15.6)
    expect(SKATEPARK_ARENA_HALF_Z).toBe(12.8)
    expect(SKATEPARK_ARENA_MAX_Z - SKATEPARK_ARENA_MIN_Z).toBeCloseTo(25.6, 5)

    const cardinalPads = layout.pads.filter((p) => p.isCenterCardinal)
    expect(cardinalPads).toHaveLength(4)

    const dirs = cardinalPads.map((p) => [p.dirX, p.dirZ])
    expect(dirs).toContainEqual([0, -1]) // North
    expect(dirs).toContainEqual([0, 1]) // South
    expect(dirs).toContainEqual([1, 0]) // East
    expect(dirs).toContainEqual([-1, 0]) // West

    cardinalPads.forEach((pad) => {
      expect(Math.hypot(pad.x - SKATEPARK_CENTER_X, pad.z - SKATEPARK_CENTER_Z)).toBeLessThan(1.4)
    })

    // Perimeter border pads line North, South, East, West walls pointing inward (4 strips per wall = 16)
    const borderPads = layout.pads.filter((p) => p.isBorderPad)
    expect(borderPads).toHaveLength(16)
    const borderDirs = borderPads.map((p) => [p.dirX, p.dirZ])
    expect(borderDirs).toContainEqual([0, 1]) // North wall pointing inward (+Z)
    expect(borderDirs).toContainEqual([0, -1]) // South wall pointing inward (-Z)
    expect(borderDirs).toContainEqual([1, 0]) // West wall pointing inward (+X)
    expect(borderDirs).toContainEqual([-1, 0]) // East wall pointing inward (-X)
  })

  it('generates more ramps with inward-biased edge orientation and zero pad-to-ramp-back traps', () => {
    const layoutA = generateSkateparkLayout(101)
    const layoutB = generateSkateparkLayout(202)

    expect(layoutA.ramps.length).toBeGreaterThanOrEqual(14)
    expect(layoutA.pads.length).toBeGreaterThanOrEqual(24)

    // Different seeds produce varied procedural ramp directions/positions
    expect(
      layoutA.ramps.map((r) => [r.x, r.z, r.dirX, r.dirZ])
    ).not.toEqual(layoutB.ramps.map((r) => [r.x, r.z, r.dirX, r.dirZ]))

    // Every ramp points strictly orthogonally (N/S/E/W) and has booster strength
    layoutA.ramps.forEach((ramp) => {
      const isOrtho =
        (Math.abs(ramp.dirX) === 1 && ramp.dirZ === 0) ||
        (ramp.dirX === 0 && Math.abs(ramp.dirZ) === 1)
      expect(isOrtho).toBe(true)
      expect(ramp.boostAccel).toBeGreaterThanOrEqual(50)
    })

    // Spacious minimum separation between any two ramps
    for (let i = 0; i < layoutA.ramps.length; i++) {
      for (let j = i + 1; j < layoutA.ramps.length; j++) {
        const a = layoutA.ramps[i]
        const b = layoutA.ramps[j]
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2.2)
      }
    }

    // Edge ramps across seeds statistically point inward and never point flat backs straight into nearby pads
    let edgeTotal = 0
    let edgeInward = 0
    for (const seed of [11, 42, 77, 101, 202, 505, 1337, 4242]) {
      const layout = generateSkateparkLayout(seed)
      layout.ramps.forEach((ramp) => {
        const nx = (ramp.x - SKATEPARK_CENTER_X) / SKATEPARK_ARENA_HALF_X
        const nz = (ramp.z - SKATEPARK_CENTER_Z) / SKATEPARK_ARENA_HALF_Z
        const edgeFactor = Math.max(Math.abs(nx), Math.abs(nz))
        if (edgeFactor >= 0.55) {
          edgeTotal += 1
          if (ramp.dirX * nx + ramp.dirZ * nz < -0.25) {
            edgeInward += 1
          }
        }

        // Verify no pad blasts straight into this ramp's flat back wall within trap distance
        const backX = ramp.x + ramp.dirX * (ramp.length * 0.5)
        const backZ = ramp.z + ramp.dirZ * (ramp.length * 0.5)
        layout.pads.forEach((pad) => {
          if (pad.dirX === -ramp.dirX && pad.dirZ === -ramp.dirZ) {
            const relX = backX - pad.x
            const relZ = backZ - pad.z
            const along = relX * pad.dirX + relZ * pad.dirZ
            const across = Math.abs(-relX * pad.dirZ + relZ * pad.dirX)
            const hitsBackTrap =
              along >= -0.2 && along <= 3.8 && across <= pad.width * 0.5 + ramp.width * 0.5
            expect(hitsBackTrap).toBe(false)
          }
        })
      })
    }
    expect(edgeTotal).toBeGreaterThan(20)
    expect(edgeInward / edgeTotal).toBeGreaterThan(0.65)

    // Ramp curve starts flush at 0 and rises steeply at the lip
    const sample = layoutA.ramps[0]
    expect(evaluateRampHeight(sample, 0)).toBe(0)
    expect(evaluateRampHeight(sample, 1)).toBeCloseTo(sample.height, 5)
    expect(evaluateRampSlope(sample, 1)).toBeGreaterThan(evaluateRampSlope(sample, 0.1))
  })

  it('subdivides ramp deck and chevron boost strip on a shared inner X grid to prevent convex lens occlusion', () => {
    const layout = generateSkateparkLayout(1337)
    const ramp = layout.ramps[0]
    const built = buildRampGeometries(ramp)

    const deckPos = built.deckGeo.getAttribute('position')
    const stripPos = built.boostStripGeo.getAttribute('position')

    // 13 length rows * 7 width columns for deck, 13 * 5 shared inner columns for strip
    expect(deckPos.count).toBe(13 * 7)
    expect(stripPos.count).toBe(13 * 5)

    // Every boost strip vertex matches an exact (x, z) vertex on the deck with +0.022 vertical clearance
    const deckLookup = new Map<string, number>()
    for (let i = 0; i < deckPos.count; i++) {
      const key = `${deckPos.getX(i).toFixed(5)},${deckPos.getZ(i).toFixed(5)}`
      deckLookup.set(key, deckPos.getY(i))
    }

    for (let i = 0; i < stripPos.count; i++) {
      const key = `${stripPos.getX(i).toFixed(5)},${stripPos.getZ(i).toFixed(5)}`
      const deckY = deckLookup.get(key)
      expect(deckY).toBeDefined()
      expect(stripPos.getY(i) - deckY!).toBeCloseTo(0.022, 5)
    }

    built.deckGeo.dispose()
    built.boostStripGeo.dispose()
    built.sideWallsGeo.dispose()
    built.backWallGeo.dispose()
    built.wireGeo.dispose()
    built.lipGeo.dispose()
  })
})
