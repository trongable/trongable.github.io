import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import {
  DEFAULT_BISMUTH_PARAMS,
  computeCoolingTelemetry,
  computeMeanOxideThicknessNm,
  parseSeedQueryParam,
} from '@/features/bismuth/data/bismuthConfig'
import {
  buildBismuthGeometry,
  createBismuthRng,
  generateHopperClusterPlan,
} from '@/features/bismuth/math/bismuthCrystalMath'

describe('Bismuth Crystal Math & Physics', () => {
  describe('Deterministic Seeding', () => {
    it('produces identical sequence for identical seeds and distinct sequences for different seeds', () => {
      const rngA1 = createBismuthRng(4217)
      const rngA2 = createBismuthRng(4217)
      const rngB = createBismuthRng(9001)

      const seqA1 = Array.from({ length: 8 }, () => rngA1())
      const seqA2 = Array.from({ length: 8 }, () => rngA2())
      const seqB = Array.from({ length: 8 }, () => rngB())

      expect(seqA1).toEqual(seqA2)
      expect(seqA1).not.toEqual(seqB)
    })

    it('generates distinct hopper cluster topologies for different seeds', () => {
      const planA = generateHopperClusterPlan({ ...DEFAULT_BISMUTH_PARAMS, seed: 1234 })
      const planB = generateHopperClusterPlan({ ...DEFAULT_BISMUTH_PARAMS, seed: 5678 })

      expect(planA.units.length).toBeGreaterThanOrEqual(4)
      expect(planB.units.length).toBeGreaterThanOrEqual(4)
      expect(planA.units[0].steps[0].outerHalf).not.toBeCloseTo(planB.units[0].steps[0].outerHalf, 5)
    })
  })

  describe('BCF Kinetics & Cooling Variables', () => {
    it('slow cooling yields wider mean terrace steps and fewer nucleation units than fast cooling', () => {
      const slow = generateHopperClusterPlan({
        ...DEFAULT_BISMUTH_PARAMS,
        coolingRate: 0.15,
      })
      const fast = generateHopperClusterPlan({
        ...DEFAULT_BISMUTH_PARAMS,
        coolingRate: 1.0,
      })

      expect(slow.stats.meanTerraceWidth).toBeGreaterThan(fast.stats.meanTerraceWidth)
      expect(slow.stats.unitCount).toBeLessThan(fast.stats.unitCount)
    })

    it('higher purity produces lower rhombohedral shear distortion than lower purity', () => {
      const pure = generateHopperClusterPlan({
        ...DEFAULT_BISMUTH_PARAMS,
        purity: 0.9999,
      })
      const impure = generateHopperClusterPlan({
        ...DEFAULT_BISMUTH_PARAMS,
        purity: 0.95,
      })

      expect(pure.stats.rhombohedralShearDeg).toBeLessThan(impure.stats.rhombohedralShearDeg)
    })

    it('higher pullTemp increases mean Bi2O3 oxide thickness in nanometers', () => {
      const coolPull = computeMeanOxideThicknessNm(226)
      const hotPull = computeMeanOxideThicknessNm(264)

      expect(coolPull).toBeGreaterThanOrEqual(45)
      expect(hotPull).toBeGreaterThan(coolPull + 100)
      expect(hotPull).toBeLessThanOrEqual(340)
    })

    it('computes cooling telemetry from melting point down to pullTemp across growth stages', () => {
      const start = computeCoolingTelemetry(0, DEFAULT_BISMUTH_PARAMS)
      const mid = computeCoolingTelemetry(0.5, DEFAULT_BISMUTH_PARAMS)
      const ox = computeCoolingTelemetry(0.9, DEFAULT_BISMUTH_PARAMS)
      const done = computeCoolingTelemetry(1.0, DEFAULT_BISMUTH_PARAMS)

      expect(start.tempC).toBeCloseTo(271.5, 2)
      expect(start.stage).toBe('nucleating')
      expect(mid.stage).toBe('growing')
      expect(ox.stage).toBe('oxidizing')
      expect(done.stage).toBe('solid')
      expect(done.tempC).toBeCloseTo(DEFAULT_BISMUTH_PARAMS.pullTemp, 2)
    })

    it('parses valid URL seeds and rejects invalid seeds', () => {
      expect(parseSeedQueryParam('7777', 4217)).toBe(7777)
      expect(parseSeedQueryParam('abc', 4217)).toBe(4217)
      expect(parseSeedQueryParam('-5', 4217)).toBe(4217)
      expect(parseSeedQueryParam(undefined, 4217)).toBe(4217)
    })
  })

  describe('Merged BufferGeometry Builder', () => {
    it('builds centered geometry with finite positions, unit normals, and bounded attributes', () => {
      const { geometry, stats } = buildBismuthGeometry(DEFAULT_BISMUTH_PARAMS)

      expect(stats.barCount).toBeGreaterThan(20)
      const pos = geometry.getAttribute('position') as THREE.BufferAttribute
      const norm = geometry.getAttribute('normal') as THREE.BufferAttribute
      const birth = geometry.getAttribute('aGrowthBirth') as THREE.BufferAttribute
      const oxide = geometry.getAttribute('aOxideThicknessNm') as THREE.BufferAttribute
      const ao = geometry.getAttribute('aCavityAo') as THREE.BufferAttribute

      expect(pos.count).toBe(stats.barCount * 36)
      for (let i = 0; i < pos.count; i += 19) {
        expect(Number.isFinite(pos.getX(i))).toBe(true)
        expect(Number.isFinite(pos.getY(i))).toBe(true)
        expect(Number.isFinite(pos.getZ(i))).toBe(true)

        const nx = norm.getX(i)
        const ny = norm.getY(i)
        const nz = norm.getZ(i)
        expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 3)

        expect(birth.getX(i)).toBeGreaterThanOrEqual(0)
        expect(birth.getX(i)).toBeLessThanOrEqual(1)
        expect(oxide.getX(i)).toBeGreaterThanOrEqual(45)
        expect(oxide.getX(i)).toBeLessThanOrEqual(340)
        expect(ao.getX(i)).toBeGreaterThanOrEqual(0.3)
        expect(ao.getX(i)).toBeLessThanOrEqual(1.0)
      }

      const center = new THREE.Vector3()
      geometry.boundingBox?.getCenter(center)
      expect(center.length()).toBeLessThan(0.01)

      geometry.dispose()
    })

    it('scales overall bounding span with poolDepth', () => {
      const shallow = buildBismuthGeometry({ ...DEFAULT_BISMUTH_PARAMS, poolDepth: 0.45 })
      const deep = buildBismuthGeometry({ ...DEFAULT_BISMUTH_PARAMS, poolDepth: 1.45 })

      const shallowSize = new THREE.Vector3()
      const deepSize = new THREE.Vector3()
      shallow.geometry.boundingBox?.getSize(shallowSize)
      deep.geometry.boundingBox?.getSize(deepSize)

      expect(Math.max(deepSize.x, deepSize.y, deepSize.z)).toBeGreaterThan(
        Math.max(shallowSize.x, shallowSize.y, shallowSize.z)
      )

      shallow.geometry.dispose()
      deep.geometry.dispose()
    })
  })
})
