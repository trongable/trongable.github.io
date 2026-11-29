import * as THREE from 'three'
import type { MediaKind } from '@/features/gallery/data/galleryData'
import { computeSphericalPosition, type WallSlotSpec } from '@/features/gallery/data/galleryLayout'

/**
 * Raw sRGB passthrough shaders for CurvedMediaPanel.
 * Keeps `NoColorSpace` textures in sRGB space (`GL_RGBA8` + `-0.75` LOD bias)
 * to prevent `GL_SRGB8_ALPHA8` linear-light mipmap contrast washout and match
 * the 2D theater viewer 1:1. Supports `object-fit: cover` UV cropping (`uUvScale`)
 * and old CRT television blink-on transitions (`uTvBlink`).
 */
export const SCREEN_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const SCREEN_FRAGMENT_SHADER = `
uniform sampler2D uMap;
uniform bool uHasMap;
uniform float uOpacity;
uniform float uBrightness;
uniform vec2 uBlurVec;
uniform vec2 uUvScale;
uniform float uTvBlink;
uniform vec3 uThemePrimary;
varying vec2 vUv;

void main() {
  vec2 centered = vUv - 0.5;
  vec2 baseUv = centered * uUvScale + 0.5;

  vec4 texel;
  if (!uHasMap) {
    texel = vec4(0.09, 0.086, 0.114, 1.0);
  } else if (dot(uBlurVec, uBlurVec) < 0.000001) {
    texel = texture2D(uMap, clamp(baseUv, vec2(0.002), vec2(0.998)), -0.75);
  } else {
    // 10-tap asymmetric front-weighted directional blur trailing behind panel motion
    vec4 sum = vec4(0.0);
    float totalWeight = 0.0;
    for (int i = 0; i < 10; i++) {
      float t = float(i) / 9.0;
      float w = 1.0 - 0.65 * t;
      vec2 sampleUv = clamp(baseUv + uBlurVec * t * uUvScale, vec2(0.004), vec2(0.996));
      sum += texture2D(uMap, sampleUv, -0.35) * w;
      totalWeight += w;
    }
    texel = sum / totalWeight;
  }

  vec3 color = texel.rgb * uBrightness;

  // Classic CRT monitor blink-on: pinpoint dot -> horizontal scanline -> vertical snap-open
  if (uTvBlink < 0.999) {
    float halfW;
    float halfH;
    float flash = 0.0;

    if (uTvBlink < 0.06) {
      float dotT = clamp(uTvBlink / 0.06, 0.0, 1.0);
      halfW = 0.025 * dotT;
      halfH = 0.025 * dotT;
      flash = dotT * 0.9;
    } else if (uTvBlink < 0.42) {
      float hT = clamp((uTvBlink - 0.06) / 0.36, 0.0, 1.0);
      halfW = mix(0.025, 0.505, pow(hT, 0.65));
      halfH = 0.016;
      flash = 0.85;
    } else {
      float vT = clamp((uTvBlink - 0.42) / 0.58, 0.0, 1.0);
      float easeV = 1.0 - pow(1.0 - vT, 3.0);
      halfW = 0.505;
      halfH = mix(0.016, 0.505, easeV);
      flash = (1.0 - easeV) * 0.55;
    }

    float dx = abs(centered.x);
    float dy = abs(centered.y);
    if (dx > halfW || dy > halfH || uTvBlink <= 0.001) {
      color = vec3(0.047, 0.043, 0.063);
    } else {
      float edgeY = smoothstep(max(0.0, halfH - 0.025), halfH, dy);
      float edgeX = smoothstep(max(0.0, halfW - 0.025), halfW, dx);
      float phosphorMask = max(flash, max(edgeY, edgeX) * (1.0 - uTvBlink));
      vec3 phosphorColor = mix(uThemePrimary, vec3(1.0), 0.75);
      color = mix(color, phosphorColor, clamp(phosphorMask, 0.0, 1.0));
    }
  }

  gl_FragColor = vec4(color, texel.a * uOpacity);
}
`

export interface CurvedPanelGeometries {
  screenGeo: THREE.PlaneGeometry
  borderGeo: THREE.BufferGeometry
  reticleGeo: THREE.BufferGeometry
  playRingGeo: THREE.BufferGeometry | null
  playTriangleGeo: THREE.BufferGeometry | null
  screenFlatX: Float32Array
  screenFlatY: Float32Array
  screenCurvedX: Float32Array
  screenCurvedY: Float32Array
  screenCurvedZ: Float32Array
  screenWallX: Float32Array
  screenWallY: Float32Array
  screenWallZ: Float32Array
  borderFlatX: Float32Array
  borderFlatY: Float32Array
  borderCurvedX: Float32Array
  borderCurvedY: Float32Array
  borderCurvedZ: Float32Array
  borderWallX: Float32Array
  borderWallY: Float32Array
  borderWallZ: Float32Array
  restBoundCenter: THREE.Vector3
  restBoundRadius: number
  wallBoundCenter: THREE.Vector3
  wallBoundRadius: number
}

/**
 * Interpolates a panel's screen and perimeter border geometries across planar
 * (`curveFactor = 0, wallFactor = 0`), cylindrical (`curveFactor = 1, wallFactor = 0`),
 * and double-curved spherical wall cell (`wallFactor = 1`) shapes with zero heap allocations.
 */
export function applyPanelShape(
  geos: CurvedPanelGeometries,
  curveFactor: number,
  wallFactor = 0
): void {
  const c = Math.max(0, Math.min(1, curveFactor))
  const w = Math.max(0, Math.min(1, wallFactor))

  const screenPos = geos.screenGeo.attributes.position
  const screenLen = Math.min(screenPos.count, geos.screenFlatX.length)
  for (let i = 0; i < screenLen; i++) {
    const fx = geos.screenFlatX[i]
    const fy = geos.screenFlatY[i]
    const cx = geos.screenCurvedX[i]
    const cy = geos.screenCurvedY[i]
    const cz = geos.screenCurvedZ[i]
    const baseX = fx + c * (cx - fx)
    const baseY = fy + c * (cy - fy)
    const baseZ = c * cz
    screenPos.setXYZ(
      i,
      baseX + w * (geos.screenWallX[i] - baseX),
      baseY + w * (geos.screenWallY[i] - baseY),
      baseZ + w * (geos.screenWallZ[i] - baseZ)
    )
  }
  screenPos.needsUpdate = true

  const borderPos = geos.borderGeo.attributes.position
  const borderLen = Math.min(borderPos.count, geos.borderFlatX.length)
  for (let i = 0; i < borderLen; i++) {
    const fx = geos.borderFlatX[i]
    const fy = geos.borderFlatY[i]
    const cx = geos.borderCurvedX[i]
    const cy = geos.borderCurvedY[i]
    const cz = geos.borderCurvedZ[i]
    const baseX = fx + c * (cx - fx)
    const baseY = fy + c * (cy - fy)
    const baseZ = c * cz
    borderPos.setXYZ(
      i,
      baseX + w * (geos.borderWallX[i] - baseX),
      baseY + w * (geos.borderWallY[i] - baseY),
      baseZ + w * (geos.borderWallZ[i] - baseZ)
    )
  }
  borderPos.needsUpdate = true

  const boundRadius = geos.restBoundRadius + w * (geos.wallBoundRadius - geos.restBoundRadius)
  if (geos.screenGeo.boundingSphere) {
    geos.screenGeo.boundingSphere.center.lerpVectors(geos.restBoundCenter, geos.wallBoundCenter, w)
    geos.screenGeo.boundingSphere.radius = boundRadius
  }
  if (geos.borderGeo.boundingSphere) {
    geos.borderGeo.boundingSphere.center.lerpVectors(geos.restBoundCenter, geos.wallBoundCenter, w)
    geos.borderGeo.boundingSphere.radius = boundRadius
  }
}

/**
 * Interpolates a panel's screen and perimeter border geometries between planar
 * (`curveFactor = 0`) and cylindrical sphere curvature `Rh` (`curveFactor = 1`)
 * with zero per-frame heap allocations.
 */
export function applyPanelCurvature(geos: CurvedPanelGeometries, curveFactor: number): void {
  applyPanelShape(geos, curveFactor, 0)
}

/**
 * Builds the curved screen, perimeter border, and optional video play-icon
 * geometries aligned to the sphere latitude radius `Rh`, caching planar, cylindrical,
 * and double-curved spherical wall coordinates for allocation-free runtime morphing.
 */
export function buildCurvedPanelGeometries(
  panelWidth: number,
  panelHeight: number,
  Rh: number,
  mediaType: MediaKind,
  wallSlot?: WallSlotSpec,
  wallRadius?: number
): CurvedPanelGeometries {
  const segX = 16
  const segY = 6
  const screenGeo = new THREE.PlaneGeometry(panelWidth, panelHeight, segX, segY)
  const posAttr = screenGeo.attributes.position

  const hw = panelWidth / 2
  const hh = panelHeight / 2
  const clampedHw = Math.min(hw, Rh * 0.99)
  const alphaMax = Math.asin(clampedHw / Rh)

  // Precompute local transform for double-curved wall patch if wallSlot is supplied
  const hasWallTarget = Boolean(wallSlot && wallRadius && wallRadius > 0)
  const wallCenter = new THREE.Vector3()
  const invWallQuat = new THREE.Quaternion()
  const scratchWallWorld = new THREE.Vector3()
  if (hasWallTarget && wallSlot && wallRadius) {
    computeSphericalPosition(wallRadius, wallSlot.azimuthDeg, wallSlot.elevationDeg, wallCenter)
    const dummy = new THREE.Object3D()
    dummy.position.copy(wallCenter)
    dummy.lookAt(0, 0, 0)
    invWallQuat.copy(dummy.quaternion).invert()
  }

  const computeLocalPoint = (
    uNorm: number,
    vNorm: number,
    out: { fx: number; fy: number; cx: number; cy: number; cz: number; wx: number; wy: number; wz: number }
  ) => {
    const alpha = uNorm * alphaMax
    const fx = (alpha / alphaMax) * clampedHw
    const fy = vNorm * hh
    const cx = Rh * Math.sin(alpha)
    const cy = fy
    const cz = Rh * (1 - Math.cos(alpha))

    out.fx = fx
    out.fy = fy
    out.cx = cx
    out.cy = cy
    out.cz = cz

    if (hasWallTarget && wallSlot && wallRadius) {
      const azimDeg = wallSlot.azimuthDeg + uNorm * wallSlot.cellHalfAzimDeg
      const elevDeg = wallSlot.elevationDeg + vNorm * wallSlot.cellHalfElevDeg
      computeSphericalPosition(wallRadius, azimDeg, elevDeg, scratchWallWorld)
      scratchWallWorld.sub(wallCenter).applyQuaternion(invWallQuat)
      out.wx = scratchWallWorld.x
      out.wy = scratchWallWorld.y
      out.wz = scratchWallWorld.z
    } else {
      out.wx = cx
      out.wy = cy
      out.wz = cz
    }
  }

  const screenFlatX = new Float32Array(posAttr.count)
  const screenFlatY = new Float32Array(posAttr.count)
  const screenCurvedX = new Float32Array(posAttr.count)
  const screenCurvedY = new Float32Array(posAttr.count)
  const screenCurvedZ = new Float32Array(posAttr.count)
  const screenWallX = new Float32Array(posAttr.count)
  const screenWallY = new Float32Array(posAttr.count)
  const screenWallZ = new Float32Array(posAttr.count)

  const pt = { fx: 0, fy: 0, cx: 0, cy: 0, cz: 0, wx: 0, wy: 0, wz: 0 }
  for (let i = 0; i < posAttr.count; i++) {
    const rawX = posAttr.getX(i)
    const rawY = posAttr.getY(i)
    const uNorm = hw > 0 ? rawX / hw : 0
    const vNorm = hh > 0 ? rawY / hh : 0
    computeLocalPoint(uNorm, vNorm, pt)

    screenFlatX[i] = pt.fx
    screenFlatY[i] = pt.fy
    screenCurvedX[i] = pt.cx
    screenCurvedY[i] = pt.cy
    screenCurvedZ[i] = pt.cz
    screenWallX[i] = pt.wx
    screenWallY[i] = pt.wy
    screenWallZ[i] = pt.wz

    posAttr.setXYZ(i, pt.cx, pt.cy, pt.cz)
  }
  posAttr.needsUpdate = true
  screenGeo.computeVertexNormals()

  const borderPoints: THREE.Vector3[] = []
  const borderFlatXArr: number[] = []
  const borderFlatYArr: number[] = []
  const borderCurvedXArr: number[] = []
  const borderCurvedYArr: number[] = []
  const borderCurvedZArr: number[] = []
  const borderWallXArr: number[] = []
  const borderWallYArr: number[] = []
  const borderWallZArr: number[] = []

  const pushBorderGridPt = (uNorm: number, vNorm: number) => {
    computeLocalPoint(uNorm, vNorm, pt)
    borderPoints.push(new THREE.Vector3(pt.cx, pt.cy, pt.cz))
    borderFlatXArr.push(pt.fx)
    borderFlatYArr.push(pt.fy)
    borderCurvedXArr.push(pt.cx)
    borderCurvedYArr.push(pt.cy)
    borderCurvedZArr.push(pt.cz)
    borderWallXArr.push(pt.wx)
    borderWallYArr.push(pt.wy)
    borderWallZArr.push(pt.wz)
  }

  for (let i = 0; i <= segX; i++) pushBorderGridPt(-1 + (2 * i) / segX, -1)
  for (let i = 1; i <= segY; i++) pushBorderGridPt(1, -1 + (2 * i) / segY)
  for (let i = segX - 1; i >= 0; i--) pushBorderGridPt(-1 + (2 * i) / segX, 1)
  for (let i = segY - 1; i >= 0; i--) pushBorderGridPt(-1, -1 + (2 * i) / segY)

  const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPoints)
  const borderFlatX = new Float32Array(borderFlatXArr)
  const borderFlatY = new Float32Array(borderFlatYArr)
  const borderCurvedX = new Float32Array(borderCurvedXArr)
  const borderCurvedY = new Float32Array(borderCurvedYArr)
  const borderCurvedZ = new Float32Array(borderCurvedZArr)
  const borderWallX = new Float32Array(borderWallXArr)
  const borderWallY = new Float32Array(borderWallYArr)
  const borderWallZ = new Float32Array(borderWallZArr)

  // Precompute conservative local bounding spheres for resting and wall states so Three.js
  // frustum culling only culls panels when 100% off-screen (never prematurely at viewport edges).
  const restBox = new THREE.Box3()
  const wallBox = new THREE.Box3()
  const vTmp = new THREE.Vector3()
  for (let i = 0; i < posAttr.count; i++) {
    restBox.expandByPoint(vTmp.set(screenFlatX[i], screenFlatY[i], 0))
    restBox.expandByPoint(vTmp.set(screenCurvedX[i], screenCurvedY[i], screenCurvedZ[i]))
    wallBox.expandByPoint(vTmp.set(screenWallX[i], screenWallY[i], screenWallZ[i]))
  }
  const restBoundCenter = restBox.getCenter(new THREE.Vector3())
  const wallBoundCenter = wallBox.getCenter(new THREE.Vector3())
  let restMaxR2 = 0
  let wallMaxR2 = 0
  for (let i = 0; i < posAttr.count; i++) {
    restMaxR2 = Math.max(
      restMaxR2,
      vTmp.set(screenFlatX[i], screenFlatY[i], 0).distanceToSquared(restBoundCenter),
      vTmp
        .set(screenCurvedX[i], screenCurvedY[i], screenCurvedZ[i])
        .distanceToSquared(restBoundCenter)
    )
    wallMaxR2 = Math.max(
      wallMaxR2,
      vTmp.set(screenWallX[i], screenWallY[i], screenWallZ[i]).distanceToSquared(wallBoundCenter)
    )
  }
  const restBoundRadius = Math.sqrt(restMaxR2) + 0.005
  const wallBoundRadius = Math.sqrt(wallMaxR2) + 0.005

  screenGeo.computeBoundingSphere()
  borderGeo.computeBoundingSphere()
  if (screenGeo.boundingSphere) {
    screenGeo.boundingSphere.center.copy(restBoundCenter)
    screenGeo.boundingSphere.radius = restBoundRadius
  }
  if (borderGeo.boundingSphere) {
    borderGeo.boundingSphere.center.copy(restBoundCenter)
    borderGeo.boundingSphere.radius = restBoundRadius
  }

  // 4 orthogonal 90° L-bracket corner reticles curved along Rh
  const pad = 0.045
  const leg = 0.14
  const zOffset = 0.012
  const outerHw = Math.min(hw + pad, Rh * 0.99)
  const innerHw = Math.max(0, outerHw - leg)
  const alphaPad = Math.asin(outerHw / Rh)
  const alphaInner = Math.asin(innerHw / Rh)
  const yOuter = hh + pad
  const yInner = Math.max(0, yOuter - leg)

  const reticlePoints: THREE.Vector3[] = []
  const signs = [-1, 1] as const
  for (const sx of signs) {
    for (const sy of signs) {
      const aOut = sx * alphaPad
      const aIn = sx * alphaInner
      const xOut = Rh * Math.sin(aOut)
      const zOut = Rh * (1 - Math.cos(aOut)) + zOffset
      const xIn = Rh * Math.sin(aIn)
      const zIn = Rh * (1 - Math.cos(aIn)) + zOffset

      // Vertical bracket leg
      reticlePoints.push(
        new THREE.Vector3(xOut, sy * yOuter, zOut),
        new THREE.Vector3(xOut, sy * yInner, zOut)
      )
      // Horizontal bracket leg
      reticlePoints.push(
        new THREE.Vector3(xOut, sy * yOuter, zOut),
        new THREE.Vector3(xIn, sy * yOuter, zIn)
      )
    }
  }
  const reticleGeo = new THREE.BufferGeometry().setFromPoints(reticlePoints)

  let playRingGeo: THREE.BufferGeometry | null = null
  let playTriangleGeo: THREE.BufferGeometry | null = null

  if (mediaType === 'video') {
    const ringPts: THREE.Vector3[] = []
    const rSegs = 32
    for (let i = 0; i <= rSegs; i++) {
      const a = (i / rSegs) * Math.PI * 2
      ringPts.push(new THREE.Vector3(0.20 * Math.cos(a), 0.20 * Math.sin(a), 0.02))
    }
    playRingGeo = new THREE.BufferGeometry().setFromPoints(ringPts)

    playTriangleGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.06, 0.085, 0.02),
      new THREE.Vector3(0.095, 0, 0.02),
      new THREE.Vector3(-0.06, -0.085, 0.02),
    ])
  }

  return {
    screenGeo,
    borderGeo,
    reticleGeo,
    playRingGeo,
    playTriangleGeo,
    screenFlatX,
    screenFlatY,
    screenCurvedX,
    screenCurvedY,
    screenCurvedZ,
    screenWallX,
    screenWallY,
    screenWallZ,
    borderFlatX,
    borderFlatY,
    borderCurvedX,
    borderCurvedY,
    borderCurvedZ,
    borderWallX,
    borderWallY,
    borderWallZ,
    restBoundCenter,
    restBoundRadius,
    wallBoundCenter,
    wallBoundRadius,
  }
}

/**
 * Creates a procedural grid fallback CanvasTexture in `NoColorSpace` for offline
 * or pre-load panel rendering.
 */
export function createFallbackPanelTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 320
    canvas.height = 180
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#17161d'
      ctx.fillRect(0, 0, 320, 180)
      ctx.strokeStyle = '#2a2836'
      ctx.lineWidth = 1
      for (let x = 0; x < 320; x += 32) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, 180)
        ctx.stroke()
      }
      for (let y = 0; y < 180; y += 18) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(320, y)
        ctx.stroke()
      }
    }
    const fallbackTex = new THREE.CanvasTexture(canvas)
    fallbackTex.colorSpace = THREE.NoColorSpace
    fallbackTex.needsUpdate = true
    return fallbackTex
  } catch {
    return null
  }
}

/**
 * Computes directional UV motion-blur vector trailing behind a panel's apparent
 * tangent-plane velocity. Mutates `out` in place (zero allocations).
 */
export function computePanelSurfaceBlur(
  deltaPanelLocal: THREE.Vector3,
  delta: number,
  panelWidth: number,
  panelHeight: number,
  sphereRadius: number,
  out: { x: number; y: number }
): void {
  const safeDelta = Math.max(delta, 0.004)
  const uvAngularWidth = Math.max(0.05, panelWidth / sphereRadius)
  const uvAngularHeight = Math.max(0.05, panelHeight / sphereRadius)
  let bx = (-deltaPanelLocal.x / (safeDelta * uvAngularWidth)) * 0.018
  let by = (-deltaPanelLocal.y / (safeDelta * uvAngularHeight)) * 0.018

  const rawMag = Math.hypot(bx, by)
  if (rawMag < 0.003) {
    bx = 0
    by = 0
  } else if (rawMag > 0.18) {
    const clampRatio = 0.18 / rawMag
    bx *= clampRatio
    by *= clampRatio
  }

  out.x = bx
  out.y = by
}
