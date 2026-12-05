import React, { useEffect, useMemo, useRef } from 'react'
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ThemeColor } from '@/context/ThemeContext'
import { buildBioParagraphs, DCHC_LINK } from '@/features/about/data/aboutData'
import { AboutBioParams, DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'
import {
  BIO_TEXT_FRAGMENT_SHADER,
  BIO_TEXT_VERTEX_SHADER,
  BioLayoutMode,
  SocialUvRegion,
  buildBioCanvasTexture,
} from '@/features/about/shaders/bioTextShader'
import type { SkyExcludeRect } from '@/features/effects/glitchGenerators'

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

function isUvInRect(u: number, v: number, rect: [number, number, number, number]): boolean {
  return u >= rect[0] && u <= rect[2] && v >= rect[1] && v <= rect[3]
}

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
  const maxAnisotropy = Math.min(4, gl?.capabilities?.getMaxAnisotropy?.() ?? 2)
  const maxTextureSize = gl?.capabilities?.maxTextureSize ?? 4096

  const groupRef = useRef<THREE.Group>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const hitMeshRef = useRef<THREE.Mesh>(null)
  const flyProgressRef = useRef(0)
  const backdropStrengthRef = useRef(backdropActive ? 1 : 0)

  const isHoveringRef = useRef(false)
  const targetSwellUvRef = useRef(new THREE.Vector2(0.5, 0.5))
  const currentSwellUvRef = useRef(new THREE.Vector2(0.5, 0.5))
  const swellStrengthRef = useRef(0)
  const linkHoveredRef = useRef(false)
  const hoveredSocialIdxRef = useRef(-1)
  const linkUvRectRef = useRef<[number, number, number, number]>([0, 0, 0, 0])
  const contentUvRectRef = useRef<[number, number, number, number]>([0.1, 0.1, 0.9, 0.9])
  const socialRegionsRef = useRef<SocialUvRegion[]>([])
  const lastReportedBoundsRef = useRef<SkyExcludeRect | null>(null)
  const textureRef = useRef<THREE.CanvasTexture | null>(null)

  const reportContentBounds = (uvRect: [number, number, number, number]) => {
    if (!onContentBoundsChange) return
    const cssW = size?.width || 1280
    const cssH = size?.height || 800
    const aspect = cssW / Math.max(1, cssH)
    const cam = camera as THREE.PerspectiveCamera | undefined
    const fovDeg = cam?.fov ?? 46
    const camZ = cam?.position?.z ?? 6.2
    const camY = cam?.position?.y ?? 0
    const camX = cam?.position?.x ?? 0
    const dist = Math.max(0.5, camZ - positionZ)
    const halfViewH = Math.tan((fovDeg * Math.PI) / 360) * dist
    const halfViewW = halfViewH * aspect

    const [uMin, vMin, uMax, vMax] = uvRect
    const worldLeft = (uMin - 0.5) * planeWidth - camX
    const worldRight = (uMax - 0.5) * planeWidth - camX
    const worldBottom = positionY + (vMin - 0.5) * planeHeight - camY
    const worldTop = positionY + (vMax - 0.5) * planeHeight - camY

    const padX = 2.5
    const padY = 3.0
    const next: SkyExcludeRect = {
      left: THREE.MathUtils.clamp((0.5 + worldLeft / (2 * halfViewW)) * 100 - padX, 0, 100),
      right: THREE.MathUtils.clamp((0.5 + worldRight / (2 * halfViewW)) * 100 + padX, 0, 100),
      top: THREE.MathUtils.clamp((0.5 - worldTop / (2 * halfViewH)) * 100 - padY, 0, 100),
      bottom: THREE.MathUtils.clamp((0.5 - worldBottom / (2 * halfViewH)) * 100 + padY, 0, 100),
    }

    const prev = lastReportedBoundsRef.current
    if (
      !prev ||
      Math.abs(prev.top - next.top) >= 0.5 ||
      Math.abs(prev.left - next.left) >= 0.5 ||
      Math.abs(prev.right - next.right) >= 0.5 ||
      Math.abs(prev.bottom - next.bottom) >= 0.5
    ) {
      lastReportedBoundsRef.current = next
      onContentBoundsChange(next)
    }
  }

  const paragraphs = useMemo(() => buildBioParagraphs(), [])

  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uPrimaryColor: { value: new THREE.Color(theme.primary) },
      uHighlightColor: { value: new THREE.Color(theme.highlight) },
      uSwellCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uSwellStrength: { value: 0 },
      uSwellRadius: { value: params.swellRadius },
      uMaxBulge: { value: params.swellBulge },
      uRadialLensing: { value: params.swellLensing },
      uSwellRingOpacity: { value: params.swellRingOpacity },
      uSwellGlowOpacity: { value: params.swellGlowOpacity },
      uTextSharpness: { value: params.textSharpness },
      uFlyProgress: { value: 0 },
      uGlobalOpacity: { value: 1 },
      uAspect: { value: planeWidth / Math.max(0.1, planeHeight) },
      uLinkUvRect: { value: new THREE.Vector4(0, 0, 0, 0) },
      uContentUvRect: { value: new THREE.Vector4(0, 0, 0, 0) },
      uBackdropStrength: { value: backdropActive ? 1 : 0 },
      uSocialUvRect0: { value: new THREE.Vector4(0, 0, 0, 0) },
      uSocialUvRect1: { value: new THREE.Vector4(0, 0, 0, 0) },
      uSocialUvRect2: { value: new THREE.Vector4(0, 0, 0, 0) },
      uLinkHovered: { value: 0 },
      uHoveredSocialIndex: { value: -1 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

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
    let active = true

    const applyTexture = () => {
      if (!active) return
      const built = buildBioCanvasTexture(paragraphs, layoutMode, maxTextureSize)
      if (built.texture) {
        built.texture.anisotropy = maxAnisotropy
      }
      const prevTex = textureRef.current
      textureRef.current = built.texture
      linkUvRectRef.current = built.linkUvRect
      contentUvRectRef.current = built.contentUvRect
      socialRegionsRef.current = built.socialRegions
      reportContentBounds(built.contentUvRect)

      const syncRects = (targetUniforms: typeof uniforms) => {
        targetUniforms.uMap.value = built.texture
        targetUniforms.uLinkUvRect.value.set(
          built.linkUvRect[0],
          built.linkUvRect[1],
          built.linkUvRect[2],
          built.linkUvRect[3]
        )
        targetUniforms.uContentUvRect.value.set(
          built.contentUvRect[0],
          built.contentUvRect[1],
          built.contentUvRect[2],
          built.contentUvRect[3]
        )
        const r0 = built.socialRegions[0]?.uvRect ?? [0, 0, 0, 0]
        const r1 = built.socialRegions[1]?.uvRect ?? [0, 0, 0, 0]
        const r2 = built.socialRegions[2]?.uvRect ?? [0, 0, 0, 0]
        targetUniforms.uSocialUvRect0.value.set(r0[0], r0[1], r0[2], r0[3])
        targetUniforms.uSocialUvRect1.value.set(r1[0], r1[1], r1[2], r1[3])
        targetUniforms.uSocialUvRect2.value.set(r2[0], r2[1], r2[2], r2[3])
      }

      syncRects(uniforms)
      if (matRef.current?.uniforms) {
        syncRects(matRef.current.uniforms as unknown as typeof uniforms)
      }
      prevTex?.dispose()
    }

    applyTexture()

    if (typeof document !== 'undefined' && document.fonts) {
      const fontReady =
        typeof document.fonts.load === 'function'
          ? document.fonts.load('italic 400 37px "Newsreader"').then(() => document.fonts.ready)
          : document.fonts.ready
      fontReady.then(() => {
        if (active) applyTexture()
      })
    }

    return () => {
      active = false
      textureRef.current?.dispose()
      textureRef.current = null
    }
  }, [paragraphs, layoutMode, maxAnisotropy, maxTextureSize, uniforms])

  useEffect(() => {
    reportContentBounds(contentUvRectRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planeWidth, planeHeight, positionY, positionZ, size?.width, size?.height])

  useEffect(() => {
    const aspect = planeWidth / Math.max(0.1, planeHeight)
    uniforms.uPrimaryColor.value.set(theme.primary)
    uniforms.uHighlightColor.value.set(theme.highlight)
    uniforms.uAspect.value = aspect
    uniforms.uSwellRadius.value = params.swellRadius
    uniforms.uMaxBulge.value = params.swellBulge
    uniforms.uRadialLensing.value = params.swellLensing
    uniforms.uSwellRingOpacity.value = params.swellRingOpacity
    uniforms.uSwellGlowOpacity.value = params.swellGlowOpacity
    uniforms.uTextSharpness.value = params.textSharpness

    if (matRef.current?.uniforms) {
      matRef.current.uniforms.uPrimaryColor.value.set(theme.primary)
      matRef.current.uniforms.uHighlightColor.value.set(theme.highlight)
      matRef.current.uniforms.uAspect.value = aspect
      matRef.current.uniforms.uSwellRadius.value = params.swellRadius
      matRef.current.uniforms.uMaxBulge.value = params.swellBulge
      matRef.current.uniforms.uRadialLensing.value = params.swellLensing
      matRef.current.uniforms.uSwellRingOpacity.value = params.swellRingOpacity
      matRef.current.uniforms.uSwellGlowOpacity.value = params.swellGlowOpacity
      matRef.current.uniforms.uTextSharpness.value = params.textSharpness
    }
  }, [theme.primary, theme.highlight, planeWidth, planeHeight, params, uniforms])

  useEffect(() => {
    return () => {
      matRef.current?.dispose()
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'default'
      }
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
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'default'
      }
    }
  }, [isDismissed])

  const findHoveredTarget = (u: number, v: number) => {
    const overDchc = isUvInRect(u, v, linkUvRectRef.current)
    let socialIdx = -1
    if (!overDchc) {
      const regions = socialRegionsRef.current
      for (let i = 0; i < regions.length; i++) {
        if (isUvInRect(u, v, regions[i].uvRect)) {
          socialIdx = i
          break
        }
      }
    }
    return { overDchc, socialIdx }
  }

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
    if (typeof document !== 'undefined') {
      document.body.style.cursor = overDchc || socialIdx >= 0 ? 'pointer' : 'default'
    }
  }

  const handlePointerOut = () => {
    isHoveringRef.current = false
    linkHoveredRef.current = false
    hoveredSocialIdxRef.current = -1
    if (typeof document !== 'undefined') {
      document.body.style.cursor = 'default'
    }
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
        ref={hitMeshRef}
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
