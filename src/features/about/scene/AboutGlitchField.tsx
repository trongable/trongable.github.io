import React, { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useThree } from '@react-three/fiber'
import {
  GlitchFrame,
  GlitchShape,
  LoadCurve,
  computeLoadProgress,
  generateBlockyShape,
  generateRandomFrame,
} from '@/features/effects/glitchGenerators'
import { GLITCH_MEMORY_IMAGES } from '@/features/effects/GpuGlitchOverlay'
import { ABOUT_FLOOR_Y } from '@/features/about/math/marblePhysics'
import { isReducedMotionEnabled } from '@/utils/mediaQueries'

export interface AboutGlitchFieldProps {
  isActive: boolean
  isPaused?: boolean
  duration?: number
  primaryColor?: string
  imageProbability?: number
  glitchImages?: string[]
  bioZ?: number
  floorY?: number
}

const GLITCH_CELL_COUNT = 3
const CANVAS_W = 640
const CANVAS_H = 360
const CAMERA_Z = 6.2

interface GlitchCellResources {
  geo: THREE.PlaneGeometry
  canvas: HTMLCanvasElement | null
  texture: THREE.CanvasTexture | null
  mat: THREE.MeshBasicMaterial
}

function drawGlitchCell(
  ctx: CanvasRenderingContext2D,
  shape: GlitchShape,
  frame: GlitchFrame,
  primaryColor: string,
  loadedImage: HTMLImageElement | null
): void {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
  ctx.save()

  if (shape.clipPath && shape.clipPath.startsWith('polygon(')) {
    const coords = shape.clipPath
      .slice('polygon('.length, -1)
      .split(',')
      .map((pair) => {
        const [xStr, yStr] = pair.trim().split(/\s+/)
        return {
          x: (parseFloat(xStr) / 100) * CANVAS_W,
          y: (parseFloat(yStr) / 100) * CANVAS_H,
        }
      })

    if (coords.length > 0) {
      ctx.beginPath()
      ctx.moveTo(coords[0].x, coords[0].y)
      for (let i = 1; i < coords.length; i++) {
        ctx.lineTo(coords[i].x, coords[i].y)
      }
      ctx.closePath()
      ctx.clip()
    }
  } else {
    const x = (parseFloat(shape.left) / 100) * CANVAS_W
    const y = (parseFloat(shape.top) / 100) * CANVAS_H
    const w = (parseFloat(shape.width) / 100) * CANVAS_W
    const h = (parseFloat(shape.height) / 100) * CANVAS_H
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
  }

  if (loadedImage) {
    ctx.save()
    ctx.globalAlpha = 0.24 + (Math.abs(frame.screenShiftX) % 5) * 0.03
    ctx.filter = 'grayscale(100%) contrast(150%) brightness(75%)'
    ctx.drawImage(loadedImage, 0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
  }

  if (frame.showInversionFlash) {
    ctx.save()
    ctx.globalAlpha = 0.52
    ctx.fillStyle = primaryColor
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    ctx.restore()
  }

  for (const slice of frame.slices) {
    const sy = (parseFloat(slice.top) / 100) * CANVAS_H
    const sh = Math.max(2, (parseFloat(slice.height) / 100) * CANVAS_H)
    ctx.save()
    ctx.globalAlpha = 0.72
    ctx.fillStyle = slice.background
    ctx.fillRect(0, sy, CANVAS_W, sh)
    ctx.restore()
  }

  for (const block of frame.blocks) {
    const bx = (parseFloat(block.left) / 100) * CANVAS_W + frame.screenShiftX * 0.6
    const by = (parseFloat(block.top) / 100) * CANVAS_H
    const bw = (parseFloat(block.width) / 100) * CANVAS_W
    const bh = Math.max(2, (parseFloat(block.height) / 100) * CANVAS_H)
    ctx.save()
    ctx.globalAlpha = block.opacity * 0.85
    ctx.fillStyle = block.background.startsWith('#') ? block.background : primaryColor
    ctx.fillRect(bx, by, bw, bh)
    ctx.restore()
  }

  ctx.restore()
}

/**
 * 3D WebGL orthogonal glitch planes that always spawn in the background behind the text
 * (`z < bioZ`) and strictly above the mesh floor (`y - halfHeight > floorY`).
 */
export const AboutGlitchField: React.FC<AboutGlitchFieldProps> = ({
  isActive,
  isPaused = false,
  duration = 360,
  primaryColor = '#e2f872',
  imageProbability = 1.0,
  glitchImages = GLITCH_MEMORY_IMAGES,
  bioZ = -0.4,
  floorY = ABOUT_FLOOR_Y,
}) => {
  const { gl } = useThree()
  const maxAnisotropy = Math.min(4, gl?.capabilities?.getMaxAnisotropy?.() ?? 2)
  const meshRefs = useRef<Array<THREE.Mesh | null>>([])
  const preloadedImagesRef = useRef<Record<string, HTMLImageElement>>({})

  const cells = useMemo<GlitchCellResources[]>(() => {
    return Array.from({ length: GLITCH_CELL_COUNT }, () => {
      const geo = new THREE.PlaneGeometry(1, 1, 1, 1)
      let canvas: HTMLCanvasElement | null = null
      let texture: THREE.CanvasTexture | null = null

      if (typeof document !== 'undefined') {
        canvas = document.createElement('canvas')
        canvas.width = CANVAS_W
        canvas.height = CANVAS_H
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

      return { geo, canvas, texture, mat }
    })
  }, [maxAnisotropy])

  useEffect(() => {
    if (typeof Image === 'undefined') return
    glitchImages.forEach((src) => {
      if (!preloadedImagesRef.current[src]) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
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
          ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)
          cell.texture.needsUpdate = true
        }
      })
    }

    if (!isActive || isPaused || isReducedMotionEnabled()) {
      clearAllCells()
      return
    }

    const curves: LoadCurve[] = ['surge', 'creep', 'stepped', 'linear', 'surge', 'creep']
    const staggerMs = Math.min(90, Math.floor(duration * 0.2))
    const timers: number[] = []
    const intervals: number[] = []

    clearAllCells()

    cells.forEach((cell, idx) => {
      // Strictly behind the bio text plane (z < bioZ) and above the mesh floor
      const maxBgZ = bioZ - 0.8
      const minBgZ = -6.5
      const zPos = THREE.MathUtils.lerp(minBgZ, maxBgZ, Math.random())
      const distToCam = Math.max(2.0, CAMERA_Z - zPos)
      const scaleH = distToCam * 0.42
      const scaleW = scaleH * (CANVAS_W / CANVAS_H)
      const xPos = (Math.random() * 2 - 1) * distToCam * 0.34
      const minCenterY = floorY + 0.18 + scaleH * 0.5
      const maxCenterY = Math.max(minCenterY + 0.25, distToCam * 0.26)
      const yPos = THREE.MathUtils.lerp(minCenterY, maxCenterY, Math.random())

      const mesh = meshRefs.current[idx]
      if (mesh) {
        mesh.position.set(xPos, yPos, zPos)
        mesh.scale.set(scaleW, scaleH, 1)
        // Always render behind the depthWrite=false bio text plane (renderOrder=4)
        mesh.renderOrder = 3
      }

      const ctx = cell.canvas?.getContext('2d')
      const texture = cell.texture
      if (!ctx || !texture) return

      let chosenImg: HTMLImageElement | null = null
      if (glitchImages.length > 0 && Math.random() < imageProbability) {
        const src = glitchImages[Math.floor(Math.random() * glitchImages.length)]
        const cached = preloadedImagesRef.current[src] ?? null
        if (cached && cached.complete && cached.naturalWidth > 0) {
          chosenImg = cached
        }
      }

      const shape = generateBlockyShape()
      const loadCurve = curves[Math.floor(Math.random() * curves.length)]
      const frameInterval = 65 + Math.floor(Math.random() * 65)

      const startCell = () => {
        const startTime = Date.now()
        drawGlitchCell(ctx, shape, generateRandomFrame(0.1, primaryColor), primaryColor, chosenImg)
        texture.needsUpdate = true

        const intervalId = window.setInterval(() => {
          const elapsed = Date.now() - startTime
          const progress = computeLoadProgress(elapsed, duration, loadCurve)
          drawGlitchCell(
            ctx,
            shape,
            generateRandomFrame(progress, primaryColor),
            primaryColor,
            chosenImg
          )
          texture.needsUpdate = true
        }, frameInterval)
        intervals.push(intervalId)
      }

      if (idx === 0) {
        startCell()
      } else {
        timers.push(window.setTimeout(startCell, staggerMs * idx))
      }
    })

    return () => {
      timers.forEach((id) => window.clearTimeout(id))
      intervals.forEach((id) => window.clearInterval(id))
    }
  }, [isActive, isPaused, duration, primaryColor, imageProbability, glitchImages, cells, bioZ, floorY])

  const visible = isActive && !isPaused && !isReducedMotionEnabled()

  return (
    <group data-testid="about-glitch-field" visible={visible} raycast={() => null}>
      {cells.map((cell, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            meshRefs.current[idx] = el
          }}
          data-testid={`about-glitch-cell-${idx}`}
          geometry={cell.geo}
          material={cell.mat}
          visible={visible}
          raycast={() => null}
        />
      ))}
    </group>
  )
}
