import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { createPadMaterial } from '@/features/marbles/shaders/skateparkShaders'

/**
 * Defers compiling the animated skatepark chevron pad GLSL shader until post-drop idle
 * so switching into Mayhem/Skatepark mode never stalls on first shader compilation.
 */
export function useSkateparkWarmup(
  gl: THREE.WebGLRenderer,
  camera: THREE.Camera,
  isSkateparkActive: boolean,
  theme: ThemeColor
): void {
  const warmedPadShaderRef = useRef(false)
  const themeRef = useRef(theme)
  themeRef.current = theme

  useEffect(() => {
    if (
      warmedPadShaderRef.current ||
      isSkateparkActive ||
      typeof window === 'undefined' ||
      !gl?.compile
    ) {
      return
    }

    const runWarmup = () => {
      if (warmedPadShaderRef.current) return
      warmedPadShaderRef.current = true
      try {
        const tempGeo = new THREE.PlaneGeometry(1, 1, 1, 1)
        const tempMat = createPadMaterial(themeRef.current, 1.0)
        const tempMesh = new THREE.Mesh(tempGeo, tempMat)
        const tempScene = new THREE.Scene()
        tempScene.add(tempMesh)
        gl.compile(tempScene, camera)
        tempGeo.dispose()
        tempMat.dispose()
      } catch {
        // Ignore in headless/non-WebGL environments
      }
    }

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(runWarmup, { timeout: 2400 })
      return () => win.cancelIdleCallback?.(idleId)
    }
    const timer = window.setTimeout(runWarmup, 2400)
    return () => window.clearTimeout(timer)
  }, [gl, camera, isSkateparkActive])
}
