import { describe, it, expect } from 'vitest'
import {
  SKATEPARK_ARENA_HALF_X,
  SKATEPARK_CENTER_X,
  SKATEPARK_CENTER_Z,
  evaluateRampHeight,
  evaluateRampSlope,
  generateSkateparkLayout,
} from '../math/marbleSkatepark'
import { buildRampGeometries } from '../math/skateparkGeometry'

describe('marbleSkatepark', () => {
  it('generates a center square of 4 cardinal pads and inward-pointing border pads along all 4 walls', () => {
    const layout = generateSkateparkLayout(42)

    expect(SKATEPARK_ARENA_HALF_X).toBeGreaterThanOrEqual(7.0)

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

    // Perimeter border pads line North, South, East, West walls pointing inward
    const borderPads = layout.pads.filter((p) => p.isBorderPad)
    expect(borderPads.length).toBeGreaterThanOrEqual(8)
    const borderDirs = borderPads.map((p) => [p.dirX, p.dirZ])
    expect(borderDirs).toContainEqual([0, 1]) // North wall pointing inward (+Z)
    expect(borderDirs).toContainEqual([0, -1]) // South wall pointing inward (-Z)
    expect(borderDirs).toContainEqual([1, 0]) // West wall pointing inward (+X)
    expect(borderDirs).toContainEqual([-1, 0]) // East wall pointing inward (-X)
  })

  it('keeps all ramps strictly orthogonal with generous spacing and integrated ramp boosters', () => {
    const layoutA = generateSkateparkLayout(101)
    const layoutB = generateSkateparkLayout(202)

    expect(layoutA.ramps.length).toBeGreaterThanOrEqual(8)
    expect(layoutA.pads.length).toBeGreaterThanOrEqual(14)

    // Different seeds produce varied procedural quadrant ramp directions/positions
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
