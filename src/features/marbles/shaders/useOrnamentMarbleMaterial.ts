import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { MarbleSpec } from '@/features/marbles/data/marblesData'
import type { MarblesSceneParams } from '@/features/marbles/data/marblesTunerConfig'
import {
  createOrnamentMarbleUniforms,
  OrnamentMarbleUniforms,
  syncMarbleThemeUniform,
} from '@/features/marbles/shaders/ornamentMarbleShader'

/**
 * Shared uniform creation, theme-color synchronization, and unmount material disposal
 * for ornament marble meshes (`MarbleBadge` and `MarbleMeshSlot`).
 */
export function useOrnamentMarbleMaterial(
  initialSpec: Pick<MarbleSpec, 'imageAspect' | 'swirlPhase'>,
  primaryColorHex: string,
  initialParams?: MarblesSceneParams
) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null)

  const uniforms = useMemo<OrnamentMarbleUniforms>(
    () => createOrnamentMarbleUniforms(initialSpec, primaryColorHex, initialParams),
    // Uniform object identity must remain stable across frames for R3F <shaderMaterial>
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  useEffect(() => {
    syncMarbleThemeUniform(uniforms, matRef.current, primaryColorHex)
  }, [primaryColorHex, uniforms])

  useEffect(() => {
    const mat = matRef.current
    return () => {
      mat?.dispose()
    }
  }, [])

  return { matRef, uniforms }
}
