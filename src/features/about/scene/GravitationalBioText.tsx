import React, { useCallback, useEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { buildBioParagraphs, DCHC_LINK } from '@/features/about/data/aboutData'
import { AboutBioParams, DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import type { BioLayoutMode } from '@/features/about/data/bioLayoutMetrics'
import {
  BIO_TEXT_FRAGMENT_SHADER,
  BIO_TEXT_VERTEX_SHADER,
} from '@/features/about/shaders/bioTextShader'
import {
  createBioUniforms,
  syncBioParamUniforms,
} from '@/features/about/shaders/bioTextUniforms'
import { useBioTextTexture } from '@/features/about/scene/useBioTextTexture'
import type { SkyExcludeRect } from '@/features/effects/glitchGenerators'
import { getClampedMaxAnisotropy } from '@/utils/webglUtils'
import { setDocumentCursor } from '@/utils/domInteraction'
import {
  computeBioExcludeRect,
  findBioHoverTarget,
  hasBioExcludeRectChanged,
} from '@/features/about/scene/bioBoundsMath'

export interface GravitationalBioTextProps {
  theme: ThemeColor
  isPaused?: boolean
  isDismissed?: boolean
  backdropActive?: boolean
  positionY: number
  positionZ: number
  planeWidth: number
  planeHeight: number
  layoutMode: BioLayoutMode
  params?: AboutBioParams
  onContentBoundsChange?: (bounds: SkyExcludeRect) => void
}

const NULL_RAYCAST: THREE.Object3D['raycast'] = () => {}

export const GravitationalBioText: React.FC<GravitationalBioTextProps> = ({
  theme,
  isPaused = false,
  isDismissed = false,
  backdropActive = false,
  positionY,
  positionZ,
  planeWidth,
  planeHeight,
  layoutMode,
  params = DEFAULT_ABOUT_BIO_PARAMS,
  onContentBoundsChange,
}) => {
  const { gl, camera, size } = useThree()
  const maxAnisotropy = getClampedMaxAnisotropy(gl)
  const maxTextureSize = gl?.capabilities?.maxTextureSize ?? 4096

  const groupRef = useRef<THREE.Group>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const flyProgressRef = useRef(0)
  const backdropStrengthRef = useRef(backdropActive ? 1 : 0)

  const isHoveringRef = useRef(false)
  const targetSwellUvRef = useRef(new THREE.Vector2(0.5, 0.5))
  const currentSwellUvRef = useRef(new THREE.Vector2(0.5, 0.5))
  const swellStrengthRef = useRef(0)
  const linkHoveredRef = useRef(false)
  const hoveredSocialIdxRef = useRef(-1)
  const lastReportedBoundsRef = useRef<SkyExcludeRect | null>(null)

  const reportContentBounds = useCallback(
    (uvRect: [number, number, number, number]) => {
      if (!onContentBoundsChange) return
      const cam = camera && 'fov' in camera ? (camera as THREE.PerspectiveCamera) : undefined
      const next = computeBioExcludeRect(uvRect, {
        cssW: size?.width || 1280,
        cssH: size?.height || 800,
        fovDeg: cam?.fov ?? 46,
        camX: cam?.position?.x ?? 0,
        camY: cam?.position?.y ?? 0,
        camZ: cam?.position?.z ?? 6.2,
        positionY,
        positionZ,
        planeWidth,
        planeHeight,
      })

      if (hasBioExcludeRectChanged(lastReportedBoundsRef.current, next)) {
        lastReportedBoundsRef.current = next
        onContentBoundsChange(next)
      }
    },
    [camera, size?.width, size?.height, positionY, positionZ, planeWidth, planeHeight, onContentBoundsChange]
  )

  const paragraphs = useMemo(() => buildBioParagraphs(), [])
  const uniforms = useMemo(createBioUniforms, [])

  const { linkUvRectRef, socialRegionsRef } = useBioTextTexture({
    paragraphs,
    layoutMode,
    maxAnisotropy,
    maxTextureSize,
    uniforms,
    matRef,
    reportContentBounds,
  })

  const textGeometry = useMemo(
    () => new THREE.PlaneGeometry(planeWidth, planeHeight, 128, 112),
    [planeWidth, planeHeight]
  )

  const hitGeometry = useMemo(
    () => new THREE.PlaneGeometry(planeWidth, planeHeight, 1, 1),
    [planeWidth, planeHeight]
  )

  useEffect(() => {
    return () => {
      textGeometry.dispose()
      hitGeometry.dispose()
    }
  }, [textGeometry, hitGeometry])

  useEffect(() => {
    const aspect = planeWidth / Math.max(0.1, planeHeight)
    syncBioParamUniforms(uniforms, theme.primary, theme.highlight, aspect, params)
    if (matRef.current?.uniforms) {
      syncBioParamUniforms(
        matRef.current.uniforms,
        theme.primary,
        theme.highlight,
        aspect,
        params
      )
    }
  }, [theme.primary, theme.highlight, planeWidth, planeHeight, params, uniforms])

  useEffect(() => {
    const mat = matRef.current
    return () => {
      mat?.dispose()
      setDocumentCursor('default')
    }
  }, [])

  useFrame((_, delta) => {
    if (isPaused) return

    const dt = Math.min(delta, 0.05)
    const targetFly = isDismissed ? 1.0 : 0.0
    flyProgressRef.current = THREE.MathUtils.damp(
      flyProgressRef.current,
      targetFly,
      isDismissed ? 8.5 : 6.5,
      dt
    )
    const flyP = flyProgressRef.current
    if (groupRef.current) {
      groupRef.current.position.set(0, positionY + flyP * 2.35, positionZ + flyP * 5.6)
      groupRef.current.scale.setScalar(1 + flyP * 0.55)
      groupRef.current.visible = flyP < 0.992
    }

    const activeHover = !isDismissed && flyP < 0.25 && isHoveringRef.current
    const targetStrength = params.swellEnabled && activeHover ? 1.0 : 0.0
    swellStrengthRef.current = THREE.MathUtils.damp(
      swellStrengthRef.current,
      targetStrength,
      activeHover ? 10 : 5.5,
      dt
    )

    if (swellStrengthRef.current > 0.001 || activeHover) {
      currentSwellUvRef.current.x = THREE.MathUtils.damp(
        currentSwellUvRef.current.x,
        targetSwellUvRef.current.x,
        13,
        dt
      )
      currentSwellUvRef.current.y = THREE.MathUtils.damp(
        currentSwellUvRef.current.y,
        targetSwellUvRef.current.y,
        13,
        dt
      )
    }

    const linkTarget = !isDismissed && linkHoveredRef.current ? 1.0 : 0.0
    backdropStrengthRef.current = THREE.MathUtils.damp(
      backdropStrengthRef.current,
      backdropActive ? 1.0 : 0.0,
      7.5,
      dt
    )
    uniforms.uBackdropStrength.value = backdropStrengthRef.current
    if (matRef.current?.uniforms) {
      matRef.current.uniforms.uSwellCenter.value.copy(currentSwellUvRef.current)
      matRef.current.uniforms.uSwellStrength.value = swellStrengthRef.current
      matRef.current.uniforms.uFlyProgress.value = flyP
      matRef.current.uniforms.uGlobalOpacity.value =
        1.0 - THREE.MathUtils.smoothstep(flyP, 0.12, 0.88)
      matRef.current.uniforms.uBackdropStrength.value = backdropStrengthRef.current
      matRef.current.uniforms.uLinkHovered.value = THREE.MathUtils.damp(
        matRef.current.uniforms.uLinkHovered.value,
        linkTarget,
        12,
        dt
      )
      matRef.current.uniforms.uHoveredSocialIndex.value = isDismissed ? -1 : hoveredSocialIdxRef.current
    }
  })

  useEffect(() => {
    if (isDismissed) {
      isHoveringRef.current = false
      linkHoveredRef.current = false
      hoveredSocialIdxRef.current = -1
      setDocumentCursor('default')
    }
  }, [isDismissed])

  const findHoveredTarget = (u: number, v: number) =>
    findBioHoverTarget(u, v, linkUvRectRef.current, socialRegionsRef.current)

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (isDismissed || flyProgressRef.current > 0.25) return
    e.stopPropagation()
    if (!e.uv) return
    if (!isHoveringRef.current) {
      currentSwellUvRef.current.set(e.uv.x, e.uv.y)
    }
    isHoveringRef.current = true
    targetSwellUvRef.current.set(e.uv.x, e.uv.y)

    const { overDchc, socialIdx } = findHoveredTarget(e.uv.x, e.uv.y)
    linkHoveredRef.current = overDchc
    hoveredSocialIdxRef.current = socialIdx
    setDocumentCursor(overDchc || socialIdx >= 0 ? 'pointer' : 'default')
  }

  const handlePointerOut = () => {
    isHoveringRef.current = false
    linkHoveredRef.current = false
    hoveredSocialIdxRef.current = -1
    setDocumentCursor('default')
  }

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (isDismissed || flyProgressRef.current > 0.25) return
    if (!e.uv) return
    const { overDchc, socialIdx } = findHoveredTarget(e.uv.x, e.uv.y)
    if (overDchc) {
      e.stopPropagation()
      window.open(DCHC_LINK.url, '_blank', 'noopener,noreferrer')
    } else if (socialIdx >= 0 && socialRegionsRef.current[socialIdx]) {
      e.stopPropagation()
      window.open(socialRegionsRef.current[socialIdx].url, '_blank', 'noopener,noreferrer')
    }
  }

  return (
    <group
      ref={groupRef}
      position={[0, positionY, positionZ]}
      data-testid="gravitational-bio-text"
    >
      <mesh geometry={textGeometry} renderOrder={5}>
        <shaderMaterial
          ref={matRef}
          vertexShader={BIO_TEXT_VERTEX_SHADER}
          fragmentShader={BIO_TEXT_FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent={true}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      <mesh
        geometry={hitGeometry}
        position={[0, 0, 0.02]}
        data-testid="gravitational-bio-hit"
        raycast={isDismissed ? NULL_RAYCAST : THREE.Mesh.prototype.raycast}
        onPointerMove={handlePointerMove}
        onPointerOver={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshBasicMaterial transparent={true} opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
