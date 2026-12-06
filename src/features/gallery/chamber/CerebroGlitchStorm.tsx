import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import {
  LoadCurve,
  computeLoadProgress,
  generateBlockyShape,
  generateRandomFrame,
} from '@/features/effects/glitchGenerators'
import { GLITCH_MEMORY_IMAGES } from '@/features/effects/GpuGlitchOverlay'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'
import {
  STORM_CANVAS_H,
  STORM_CANVAS_W,
  createCheckerPattern,
  createScanlinePattern,
  drawGlitchStormFrame,
  preprocessMemoryImage,
  projectSphericalPatch,
} from '@/features/gallery/chamber/glitchStormCanvas'

export interface CerebroGlitchStormProps {
  isActive: boolean
  isPaused?: boolean
  isWallMode?: boolean
  duration?: number
  primaryColor?: string
  imageProbability?: number
  sphereRadius: number
  glitchImages?: string[]
}

const STORM_CELL_COUNT = 3

interface StormCellResources {
  geo: THREE.PlaneGeometry
  gridU: Float32Array
  gridV: Float32Array
  canvas: HTMLCanvasElement | null
  texture: THREE.CanvasTexture | null
  scanlinePattern: CanvasPattern | null
  mat: THREE.MeshBasicMaterial
}

/**
 * Background WebGL chained orthogonal glitch lightning storm rendered behind gallery panels
 * (`r = sphereRadius`) and in front of chamber walls (`r = sphereRadius + 0.3`).
 * Spawns anywhere around the 360° sphere and conforms to local spherical curvature per segment.
 */
export const CerebroGlitchStorm: React.FC<CerebroGlitchStormProps> = ({
  isActive,
  isPaused = false,
  isWallMode = false,
  duration = 360,
  primaryColor = '#e2f872',
  imageProbability = 1.0,
  sphereRadius,
  glitchImages = GLITCH_MEMORY_IMAGES,
}) => {
  const { gl } = useThree()
  const maxAnisotropy = getClampedMaxAnisotropy(gl)
  const groupRef = useRef<THREE.Group>(null)
  const meshRefs = useRef<Array<THREE.Mesh | null>>([])
  const preloadedImagesRef = useRef<Record<string, HTMLCanvasElement | HTMLImageElement>>({})
  const stormRadius = sphereRadius + (isWallMode ? 0.4 : 0.15)

  const cells = useMemo<StormCellResources[]>(() => {
    return Array.from({ length: STORM_CELL_COUNT }, () => {
      const geo = new THREE.PlaneGeometry(1, 1, 20, 14)
      const pos = geo.attributes.position
      const gridU = new Float32Array(pos.count)
      const gridV = new Float32Array(pos.count)
      for (let i = 0; i < pos.count; i++) {
        gridU[i] = pos.getX(i)
        gridV[i] = pos.getY(i)
      }
      projectSphericalPatch(geo, gridU, gridV, stormRadius, 0, 0)

      let canvas: HTMLCanvasElement | null = null
      let texture: THREE.CanvasTexture | null = null
      let scanlinePattern: CanvasPattern | null = null
      if (typeof document !== 'undefined') {
        canvas = document.createElement('canvas')
        canvas.width = STORM_CANVAS_W
        canvas.height = STORM_CANVAS_H
        const ctx = canvas.getContext('2d')
        if (ctx) {
          scanlinePattern = createScanlinePattern(ctx)
        }
        texture = new THREE.CanvasTexture(canvas)
        texture.colorSpace = THREE.NoColorSpace
        texture.minFilter = THREE.LinearFilter
        texture.magFilter = THREE.LinearFilter
        texture.anisotropy = maxAnisotropy
      }

      const mat = new THREE.MeshBasicMaterial({
        map: texture ?? undefined,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })

      return { geo, gridU, gridV, canvas, texture, scanlinePattern, mat }
    })
  }, [stormRadius, maxAnisotropy])

  useEffect(() => {
    if (typeof Image === 'undefined') return
    glitchImages.forEach((src) => {
      if (!preloadedImagesRef.current[src]) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          const processed = preprocessMemoryImage(img)
          if (processed) {
            preloadedImagesRef.current[src] = processed
          }
        }
        img.src = src
        preloadedImagesRef.current[src] = img
      }
    })
  }, [glitchImages])

  useEffect(() => {
    return () => {
      cells.forEach((cell) => {
        cell.geo.dispose()
        cell.mat.dispose()
        cell.texture?.dispose()
      })
    }
  }, [cells])

  useEffect(() => {
    const clearAllCells = () => {
      cells.forEach((cell) => {
        const ctx = cell.canvas?.getContext('2d')
        if (ctx && cell.texture) {
          ctx.clearRect(0, 0, STORM_CANVAS_W, STORM_CANVAS_H)
          cell.texture.needsUpdate = true
        }
      })
    }

    if (!isActive || isPaused || isReducedMotionEnabled()) {
      clearAllCells()
      return
    }

    // Pick arbitrary root anywhere across the 360° sphere and extend a 3-cell lightning chain
    let theta = (Math.random() * 2 - 1) * Math.PI
    let phi = THREE.MathUtils.degToRad((Math.random() * 2 - 1) * 48)
    const dirSign = Math.random() > 0.5 ? 1 : -1
    const staggerMs = Math.min(100, Math.floor(duration * 0.22))
    const curves: LoadCurve[] = ['surge', 'creep', 'stepped', 'linear', 'surge', 'creep']

    const timers: number[] = []
    const intervals: number[] = []

    clearAllCells()

    cells.forEach((cell, idx) => {
      if (idx > 0) {
        const stepTheta =
          dirSign *
          (THREE.MathUtils.degToRad(26 + Math.random() * 12) / Math.max(0.35, Math.cos(phi)))
        const stepPhi = (Math.random() - 0.5) * THREE.MathUtils.degToRad(24)
        theta += stepTheta
        phi = THREE.MathUtils.clamp(
          phi + stepPhi,
          THREE.MathUtils.degToRad(-54),
          THREE.MathUtils.degToRad(54)
        )
      }

      projectSphericalPatch(cell.geo, cell.gridU, cell.gridV, stormRadius, theta, phi)

      const ctx = cell.canvas?.getContext('2d')
      const texture = cell.texture
      if (!ctx || !texture) return

      let chosenImg: HTMLCanvasElement | HTMLImageElement | null = null
      if (glitchImages.length > 0 && Math.random() < imageProbability) {
        const chosenSrc = glitchImages[Math.floor(Math.random() * glitchImages.length)]
        const cached = preloadedImagesRef.current[chosenSrc] ?? null
        if (cached instanceof HTMLImageElement) {
          chosenImg = cached.complete && cached.naturalWidth > 0 ? cached : null
        } else {
          chosenImg = cached
        }
      }

      const checkerPattern = createCheckerPattern(ctx, primaryColor)
      const shape = generateBlockyShape()
      const loadCurve = curves[Math.floor(Math.random() * curves.length)]
      const frameInterval = 75 + Math.floor(Math.random() * 65)

      const startCell = () => {
        const startTime = Date.now()
        drawGlitchStormFrame(
          ctx,
          shape,
          generateRandomFrame(0.1, primaryColor),
          primaryColor,
          cell.scanlinePattern,
          checkerPattern,
          chosenImg
        )
        texture.needsUpdate = true

        const intervalId = window.setInterval(() => {
          const elapsed = Date.now() - startTime
          const progress = computeLoadProgress(elapsed, duration, loadCurve)
          drawGlitchStormFrame(
            ctx,
            shape,
            generateRandomFrame(progress, primaryColor),
            primaryColor,
            cell.scanlinePattern,
            checkerPattern,
            chosenImg
          )
          texture.needsUpdate = true
        }, frameInterval)
        intervals.push(intervalId)
      }

      if (idx === 0) {
        startCell()
      } else {
        const timerId = window.setTimeout(startCell, staggerMs * idx)
        timers.push(timerId)
      }
    })

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      intervals.forEach((id) => window.clearInterval(id))
    }
  }, [isActive, isPaused, duration, primaryColor, imageProbability, glitchImages, cells, stormRadius])

  const stormVisible = isActive && !isPaused && !isReducedMotionEnabled()

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.visible = stormVisible
    }
    meshRefs.current.forEach((mesh) => {
      if (mesh) mesh.visible = stormVisible
    })
  }, [stormVisible])

  return (
    <group
      ref={groupRef}
      data-testid="cerebro-glitch-storm"
      renderOrder={2}
      visible={stormVisible}
      raycast={() => null}
    >
      {cells.map((cell, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el
          }}
          data-testid={`cerebro-glitch-storm-cell-${idx}`}
          geometry={cell.geo}
          material={cell.mat}
          renderOrder={2}
          visible={stormVisible}
          raycast={() => null}
        />
      ))}
    </group>
  )
}
