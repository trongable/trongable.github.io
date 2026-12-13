import * as THREE from 'three'
import {
  BismuthParams,
  computeMeanOxideThicknessNm,
} from '@/features/bismuth/data/bismuthConfig'

export interface HopperStepSpec {
  outerHalf: number
  innerHalf: number
  height: number
  yCenter: number
  /** Bitmask (bits 0..3 for +Z, +X, -Z, -X arms) allowing spiral notches & keyhole gaps */
  armMask: number
  /** Slight per-arm extension asymmetry */
  armJitter: [number, number, number, number]
  growthBirth: number
  cavityAo: number
  oxideNm: number
}

export interface HopperUnitSpec {
  id: number
  generation: number
  matrix: THREE.Matrix4
  anchorWorld: THREE.Vector3
  steps: HopperStepSpec[]
}

export interface HopperClusterStats {
  unitCount: number
  stepCount: number
  barCount: number
  meanTerraceWidth: number
  meanOxideNm: number
  rhombohedralShearDeg: number
}

export interface HopperClusterPlan {
  units: HopperUnitSpec[]
  stats: HopperClusterStats
}

/**
 * Deterministic Mulberry32 PRNG for reproducible unique bismuth crystals.
 */
export function createBismuthRng(seed: number): () => number {
  let state = (Math.floor(seed) >>> 0) || 1
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

const ORTHOGONAL_DIRECTIONS: readonly THREE.Vector3[] = [
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(-1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, -1, 0),
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 0, -1),
]

/**
 * Computes Burton-Cabrera-Frank (BCF) & nucleation parameters from physical cooling variables:
 * - Slow cooling -> smaller undercooling ΔT -> wider critical terrace y0 and fewer, larger spires.
 * - Fast cooling -> larger ΔT -> exponential nucleation spike I, tighter steps, more sub-crystals.
 * - Purity -> controls rhombohedral strain jitter & spiral arm breaks.
 * - Pull temperature -> controls growth completion and Bi2O3 film thickness.
 * - Pool depth -> controls vertical funnel extent and daughter generations.
 */
export function generateHopperClusterPlan(params: BismuthParams): HopperClusterPlan {
  const rng = createBismuthRng(params.seed)
  const cooling = clamp(params.coolingRate, 0.15, 1.0)
  const purity = clamp(params.purity, 0.95, 0.9999)
  const depth = clamp(params.poolDepth, 0.4, 1.5)
  const pullTemp = clamp(params.pullTemp, 225, 266)

  const impurity = 1 - purity // ~0.0001 .. 0.05
  const tempCompletion = clamp(1 - (pullTemp - 225) / 55, 0.45, 1.0)
  const baseOxideNm = computeMeanOxideThicknessNm(pullTemp, params.oxideBias)

  // BCF critical terrace width scales inversely with undercooling/coolingRate
  const terraceStepWidth = (0.044 + (1 - cooling) * 0.056) * (0.85 + 0.22 * depth)
  const stepHeightBase = terraceStepWidth * (0.86 + rng() * 0.24)
  const wallRatio = clamp(0.62 + (1 - cooling) * 0.16, 0.56, 0.82)

  // Rhombohedral pseudo-cubic shear (real bismuth α ≈ 87.6° => ~2.4° off orthogonal)
  const rhombohedralShearDeg = 2.4 * (1 + impurity * 55)
  const shearRad = THREE.MathUtils.degToRad(rhombohedralShearDeg)

  // Nucleation count rises with cooling rate and pool depth
  const targetUnits = Math.round(
    clamp(4 + cooling * 11 + depth * 4 + impurity * 40, 4, 24)
  )

  const units: HopperUnitSpec[] = []
  let totalSteps = 0
  let totalBars = 0
  let terraceWidthAccum = 0
  let oxideAccum = 0

  const buildHopperSteps = (
    generation: number,
    scale: number,
    birthOffset: number,
    birthSpan: number
  ): HopperStepSpec[] => {
    const rawCount = Math.round(
      clamp((6 + (1 - cooling) * 5 + depth * 2.5) * tempCompletion * Math.pow(0.76, generation), 3, 12)
    )
    const steps: HopperStepSpec[] = []
    let currentInner = 0.022 * scale * (0.85 + rng() * 0.3)
    let currentY = -0.18 * scale * depth

    for (let s = 0; s < rawCount; s++) {
      const t = rawCount > 1 ? s / (rawCount - 1) : 1
      const bunching = 1 + (rng() - 0.5) * (0.12 + impurity * 6.5)
      const stepW = Math.max(0.022, terraceStepWidth * scale * bunching * (0.84 + 0.28 * t))
      const outerHalf = currentInner + stepW
      // Keep terraces interlocked with solid wall thickness so steps form continuous staircases
      const innerHalf = s === 0 ? 0.001 : Math.max(0.01, outerHalf - stepW * wallRatio)
      const height = Math.max(0.024, stepHeightBase * scale * (0.92 + 0.32 * t) * bunching)

      // Leave characteristic bismuth keyhole / spiral gaps on ~28-45% of outer rings
      let armMask = 0b1111
      const breakChance = 0.22 + impurity * 3.8 + (s > 1 ? 0.12 : 0)
      if (s > 1 && rng() < breakChance) {
        const dropBit = 1 << Math.floor(rng() * 4)
        armMask &= ~dropBit
        if (rng() < 0.18 + impurity * 2.5) {
          const secondBit = 1 << Math.floor(rng() * 4)
          if ((armMask & ~secondBit) !== 0) {
            armMask &= ~secondBit
          }
        }
      }

      const jitterScale = stepW * (0.06 + impurity * 3.5)
      const armJitter: [number, number, number, number] = [
        (rng() - 0.5) * jitterScale,
        (rng() - 0.5) * jitterScale,
        (rng() - 0.5) * jitterScale,
        (rng() - 0.5) * jitterScale,
      ]

      // Oxide thickness shifts subtly from sheltered inner cavities to exposed outer ledges
      const exposureShift = (t - 0.35) * 44 + (rng() - 0.5) * 22
      const oxideNm = clamp(baseOxideNm + exposureShift, 48, 340)

      // Outer rims and deeper cavity floors receive distinct analytical AO
      const cavityAo = clamp(0.36 + t * 0.62 - generation * 0.04, 0.32, 1.0)

      const growthBirth = clamp(birthOffset + t * birthSpan, 0, 0.86)

      steps.push({
        outerHalf,
        innerHalf,
        height,
        yCenter: currentY + height * 0.5,
        armMask,
        armJitter,
        growthBirth,
        cavityAo,
        oxideNm,
      })

      terraceWidthAccum += stepW
      oxideAccum += oxideNm
      totalSteps += 1
      for (let b = 0; b < 4; b++) {
        if ((armMask & (1 << b)) !== 0) totalBars += 1
      }

      // Interlock next terrace directly against this step's outer edge with slight overlap
      currentInner = outerHalf - stepW * 0.24
      currentY += height * 0.88
    }

    return steps
  }

  // Primary root crystal tilted naturally to expose hollow terraced mouth toward viewer
  const rootMatrix = new THREE.Matrix4()
  const rootQuat = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
      THREE.MathUtils.degToRad(26 + (rng() - 0.5) * 20),
      THREE.MathUtils.degToRad(34 + (rng() - 0.5) * 30),
      THREE.MathUtils.degToRad(-14 + (rng() - 0.5) * 18)
    )
  )
  const shearMatrix = new THREE.Matrix4().set(
    1, Math.tan(shearRad * 0.5), 0, 0,
    0, 1, Math.tan(shearRad * 0.35), 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  )
  rootMatrix.makeRotationFromQuaternion(rootQuat).multiply(shearMatrix)

  const rootSteps = buildHopperSteps(0, 1.0, 0.0, 0.48)
  units.push({
    id: 0,
    generation: 0,
    matrix: rootMatrix,
    anchorWorld: new THREE.Vector3(0, 0, 0),
    steps: rootSteps,
  })

  // Queue daughter hoppers attached along parent outer corner ledges
  const upAxis = new THREE.Vector3(0, 1, 0)
  const minAttachDistSq = Math.pow(terraceStepWidth * 1.15, 2)
  let parentIdx = 0
  let safetyCounter = 0

  while (units.length < targetUnits && safetyCounter < targetUnits * 18) {
    safetyCounter++
    const parent = units[parentIdx % units.length]
    parentIdx++
    if (parent.generation >= 3 || parent.steps.length === 0) continue

    const attachStep = parent.steps[Math.min(parent.steps.length - 1, Math.max(1, Math.floor(rng() * parent.steps.length)))]
    const dir = ORTHOGONAL_DIRECTIONS[Math.floor(rng() * ORTHOGONAL_DIRECTIONS.length)]

    // Local attachment point near outer corner of chosen terrace
    const cornerSignX = rng() < 0.5 ? 1 : -1
    const cornerSignZ = rng() < 0.5 ? 1 : -1
    const localAttach = new THREE.Vector3(
      cornerSignX * attachStep.outerHalf * 0.78,
      attachStep.yCenter + attachStep.height * 0.25,
      cornerSignZ * attachStep.outerHalf * 0.78
    )

    const worldAttach = localAttach.clone().applyMatrix4(parent.matrix)

    // Avoid piling two daughter seeds on almost the exact same point
    const tooClose = units.some((u) => u.anchorWorld.distanceToSquared(worldAttach) < minAttachDistSq)
    if (tooClose) continue

    const childGen = parent.generation + 1
    const childScale = clamp(Math.pow(0.74, childGen) * (0.8 + rng() * 0.42) * (1.05 - cooling * 0.22), 0.28, 0.92)
    const childBirthOffset = clamp(attachStep.growthBirth + 0.08 + rng() * 0.12, 0.12, 0.72)

    const childQuat = new THREE.Quaternion().setFromUnitVectors(upAxis, dir)
    // Occasional 57° bismuth twin orientation
    if (rng() < 0.28 + impurity * 4) {
      const twinAxis = new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize()
      childQuat.premultiply(new THREE.Quaternion().setFromAxisAngle(twinAxis, THREE.MathUtils.degToRad(57.2)))
    }

    const parentRot = new THREE.Quaternion().setFromRotationMatrix(parent.matrix)
    const finalQuat = parentRot.multiply(childQuat)
    const childMatrix = new THREE.Matrix4()
      .makeRotationFromQuaternion(finalQuat)
      .setPosition(worldAttach)

    const childSteps = buildHopperSteps(childGen, childScale, childBirthOffset, 0.28)
    units.push({
      id: units.length,
      generation: childGen,
      matrix: childMatrix,
      anchorWorld: worldAttach,
      steps: childSteps,
    })
  }

  return {
    units,
    stats: {
      unitCount: units.length,
      stepCount: totalSteps,
      barCount: totalBars,
      meanTerraceWidth: totalSteps > 0 ? terraceWidthAccum / totalSteps : 0,
      meanOxideNm: totalSteps > 0 ? oxideAccum / totalSteps : baseOxideNm,
      rhombohedralShearDeg,
    },
  }
}

// 6 faces * 2 triangles * 3 vertices = 36 vertices per rectangular terrace bar
const VERTS_PER_BAR = 36

/**
 * Emits an axis-aligned local box transformed by `unitMatrix` into pre-allocated flat BufferGeometry arrays.
 */
function writeTransformedBox(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  unitMatrix: THREE.Matrix4,
  normalMatrix: THREE.Matrix3,
  growthCenterWorld: THREE.Vector3,
  growthBirth: number,
  oxideNm: number,
  cavityAo: number,
  posArr: Float32Array,
  normArr: Float32Array,
  birthArr: Float32Array,
  centerArr: Float32Array,
  oxideArr: Float32Array,
  aoArr: Float32Array,
  vertexCursor: number,
  scratchVec: THREE.Vector3,
  scratchNorm: THREE.Vector3
): number {
  const faces: Array<{
    n: [number, number, number]
    c: [
      [number, number, number],
      [number, number, number],
      [number, number, number],
      [number, number, number],
    ]
    aoBias: number
  }> = [
    // +X
    { n: [1, 0, 0], c: [[maxX, minY, maxZ], [maxX, minY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ]], aoBias: 1.0 },
    // -X
    { n: [-1, 0, 0], c: [[minX, minY, minZ], [minX, minY, maxZ], [minX, maxY, maxZ], [minX, maxY, minZ]], aoBias: 0.94 },
    // +Y (top terrace lip)
    { n: [0, 1, 0], c: [[minX, maxY, maxZ], [maxX, maxY, maxZ], [maxX, maxY, minZ], [minX, maxY, minZ]], aoBias: 1.05 },
    // -Y (underside step)
    { n: [0, -1, 0], c: [[minX, minY, minZ], [maxX, minY, minZ], [maxX, minY, maxZ], [minX, minY, maxZ]], aoBias: 0.78 },
    // +Z
    { n: [0, 0, 1], c: [[minX, minY, maxZ], [maxX, minY, maxZ], [maxX, maxY, maxZ], [minX, maxY, maxZ]], aoBias: 1.0 },
    // -Z
    { n: [0, 0, -1], c: [[maxX, minY, minZ], [minX, minY, minZ], [minX, maxY, minZ], [maxX, maxY, minZ]], aoBias: 0.94 },
  ]

  const triIndices = [0, 1, 2, 0, 2, 3]
  let cursor = vertexCursor

  for (let f = 0; f < 6; f++) {
    const face = faces[f]
    scratchNorm.set(face.n[0], face.n[1], face.n[2]).applyMatrix3(normalMatrix).normalize()
    const faceAo = clamp(cavityAo * face.aoBias, 0.3, 1.0)

    for (let t = 0; t < 6; t++) {
      const corner = face.c[triIndices[t]]
      scratchVec.set(corner[0], corner[1], corner[2]).applyMatrix4(unitMatrix)

      const p3 = cursor * 3
      posArr[p3] = scratchVec.x
      posArr[p3 + 1] = scratchVec.y
      posArr[p3 + 2] = scratchVec.z

      normArr[p3] = scratchNorm.x
      normArr[p3 + 1] = scratchNorm.y
      normArr[p3 + 2] = scratchNorm.z

      centerArr[p3] = growthCenterWorld.x
      centerArr[p3 + 1] = growthCenterWorld.y
      centerArr[p3 + 2] = growthCenterWorld.z

      birthArr[cursor] = growthBirth
      oxideArr[cursor] = oxideNm
      aoArr[cursor] = faceAo

      cursor++
    }
  }

  return cursor
}

export interface BuiltBismuthCrystal {
  geometry: THREE.BufferGeometry
  stats: HopperClusterStats
}

/**
 * Generates a single merged, centered, flat-faceted BufferGeometry representing a unique
 * bismuth hopper crystal cluster with custom per-vertex growth and thin-film attributes.
 */
export function buildBismuthGeometry(params: BismuthParams): BuiltBismuthCrystal {
  const plan = generateHopperClusterPlan(params)
  const totalVertices = plan.stats.barCount * VERTS_PER_BAR

  const posArr = new Float32Array(totalVertices * 3)
  const normArr = new Float32Array(totalVertices * 3)
  const centerArr = new Float32Array(totalVertices * 3)
  const birthArr = new Float32Array(totalVertices)
  const oxideArr = new Float32Array(totalVertices)
  const aoArr = new Float32Array(totalVertices)

  const normalMatrix = new THREE.Matrix3()
  const scratchVec = new THREE.Vector3()
  const scratchNorm = new THREE.Vector3()
  const barCenterLocal = new THREE.Vector3()
  const barCenterWorld = new THREE.Vector3()

  let cursor = 0

  for (let u = 0; u < plan.units.length; u++) {
    const unit = plan.units[u]
    normalMatrix.getNormalMatrix(unit.matrix)

    for (let s = 0; s < unit.steps.length; s++) {
      const step = unit.steps[s]
      const halfH = step.height * 0.5
      const minY = step.yCenter - halfH
      const maxY = step.yCenter + halfH
      const outer = step.outerHalf
      const inner = step.innerHalf

      // 4 rectangular bars forming a hollow square-annulus terrace ring:
      // 0: +Z wall, 1: +X wall, 2: -Z wall, 3: -X wall
      for (let b = 0; b < 4; b++) {
        if ((step.armMask & (1 << b)) === 0) continue
        const j = step.armJitter[b]

        let minX = 0
        let maxX = 0
        let minZ = 0
        let maxZ = 0

        if (b === 0) {
          minX = -outer - j
          maxX = outer + j
          minZ = inner
          maxZ = outer + Math.max(0, j * 0.5)
        } else if (b === 1) {
          minX = inner
          maxX = outer + Math.max(0, j * 0.5)
          minZ = -inner - j * 0.4
          maxZ = inner + j * 0.4
        } else if (b === 2) {
          minX = -outer - j
          maxX = outer + j
          minZ = -outer - Math.max(0, j * 0.5)
          maxZ = -inner
        } else {
          minX = -outer - Math.max(0, j * 0.5)
          maxX = -inner
          minZ = -inner - j * 0.4
          maxZ = inner + j * 0.4
        }

        barCenterLocal.set((minX + maxX) * 0.5, step.yCenter, (minZ + maxZ) * 0.5)
        barCenterWorld.copy(barCenterLocal).applyMatrix4(unit.matrix)

        cursor = writeTransformedBox(
          minX,
          maxX,
          minY,
          maxY,
          minZ,
          maxZ,
          unit.matrix,
          normalMatrix,
          barCenterWorld,
          step.growthBirth,
          step.oxideNm,
          step.cavityAo,
          posArr,
          normArr,
          birthArr,
          centerArr,
          oxideArr,
          aoArr,
          cursor,
          scratchVec,
          scratchNorm
        )
      }
    }
  }

  // Center crystal bounding box at origin and normalize radius so it frames cleanly
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.BufferAttribute(posArr, 3))
  geom.setAttribute('normal', new THREE.BufferAttribute(normArr, 3))
  geom.setAttribute('aGrowthCenter', new THREE.BufferAttribute(centerArr, 3))
  geom.setAttribute('aGrowthBirth', new THREE.BufferAttribute(birthArr, 1))
  geom.setAttribute('aOxideThicknessNm', new THREE.BufferAttribute(oxideArr, 1))
  geom.setAttribute('aCavityAo', new THREE.BufferAttribute(aoArr, 1))

  geom.computeBoundingBox()
  geom.computeBoundingSphere()

  if (geom.boundingBox) {
    const center = new THREE.Vector3()
    const size = new THREE.Vector3()
    geom.boundingBox.getCenter(center)
    geom.boundingBox.getSize(size)
    const maxDim = Math.max(size.x, size.y, size.z, 0.001)
    const targetSpan = 2.35 * clamp(0.72 + params.poolDepth * 0.26, 0.78, 1.15)
    const normScale = targetSpan / maxDim

    for (let i = 0; i < totalVertices; i++) {
      const idx = i * 3
      posArr[idx] = (posArr[idx] - center.x) * normScale
      posArr[idx + 1] = (posArr[idx + 1] - center.y) * normScale
      posArr[idx + 2] = (posArr[idx + 2] - center.z) * normScale

      centerArr[idx] = (centerArr[idx] - center.x) * normScale
      centerArr[idx + 1] = (centerArr[idx + 1] - center.y) * normScale
      centerArr[idx + 2] = (centerArr[idx + 2] - center.z) * normScale
    }

    geom.attributes.position.needsUpdate = true
    geom.attributes.aGrowthCenter.needsUpdate = true
    geom.computeBoundingBox()
    geom.computeBoundingSphere()
  }

  return {
    geometry: geom,
    stats: plan.stats,
  }
}
