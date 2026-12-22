import React, { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { FrameGovernor } from '@/features/scene/FrameGovernor'
import { resolveCanvasFrameloop } from '@/hooks/usePowerManager'
import type { AngelAvatarConfig } from '@/features/angel/angelCatalog'
import { AngelAvatarRig } from '@/features/angel/AngelAvatarRig'

export type CameraFocusPreset = 'full' | 'face' | 'torso' | 'bottoms' | 'feet' | 'wings'

const CAMERA_PRESETS: Record<
  CameraFocusPreset,
  { pos: readonly [number, number, number]; target: readonly [number, number, number] }
> = {
  full: { pos: [0.55, 0.25, 2.35], target: [0, 0.0, 0] },
  face: { pos: [0, 0.44, 1.45], target: [0, 0.4, 0] },
  torso: { pos: [0.35, 0.16, 1.45], target: [0, 0.06, 0] },
  bottoms: { pos: [0.35, -0.22, 1.5], target: [0, -0.32, 0] },
  feet: { pos: [0.35, -0.36, 1.35], target: [0, -0.58, 0] },
  wings: { pos: [1.25, 0.25, -1.45], target: [0, 0.08, 0] },
}

const PORTRAIT_SCALE_CAP = 1.65
const PORTRAIT_TARGET_ASPECT = 1.05
const MIN_PORTRAIT_ASPECT = 0.45
const SETTLE_EPSILON = 0.005

interface StudioCameraRigProps {
  focusPreset: CameraFocusPreset
  focusSeq: number
  controlsRef: React.RefObject<OrbitControlsImpl | null>
  isTransitioningRef: React.MutableRefObject<boolean>
}

const StudioCameraRig: React.FC<StudioCameraRigProps> = ({
  focusPreset,
  focusSeq,
  controlsRef,
  isTransitioningRef,
}) => {
  const { camera, size, invalidate } = useThree()
  const desiredPosRef = useRef(new THREE.Vector3())
  const desiredTargetRef = useRef(new THREE.Vector3())
  const offsetRef = useRef(new THREE.Vector3())
  const hasInitializedRef = useRef(false)

  const aspect = size && size.height > 0 ? size.width / size.height : 1

  useEffect(() => {
    const preset = CAMERA_PRESETS[focusPreset] ?? CAMERA_PRESETS.full
    const portraitScale =
      aspect < 1
        ? Math.min(PORTRAIT_SCALE_CAP, PORTRAIT_TARGET_ASPECT / Math.max(aspect, MIN_PORTRAIT_ASPECT))
        : 1

    desiredTargetRef.current.set(preset.target[0], preset.target[1], preset.target[2])
    offsetRef.current
      .set(
        preset.pos[0] - preset.target[0],
        preset.pos[1] - preset.target[1],
        preset.pos[2] - preset.target[2]
      )
      .multiplyScalar(portraitScale)
    desiredPosRef.current.copy(desiredTargetRef.current).add(offsetRef.current)

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches

    if (!hasInitializedRef.current || reducedMotion) {
      hasInitializedRef.current = true
      isTransitioningRef.current = false
      camera.position.copy(desiredPosRef.current)
      controlsRef.current?.target.copy(desiredTargetRef.current)
      controlsRef.current?.update()
      invalidate()
      return
    }

    isTransitioningRef.current = true
    invalidate()
  }, [focusPreset, focusSeq, aspect, camera, controlsRef, isTransitioningRef, invalidate])

  useFrame((_, delta) => {
    if (!isTransitioningRef.current) return
    const controls = controlsRef.current
    const alpha = 1 - Math.exp(-8 * Math.min(delta, 0.1))

    camera.position.lerp(desiredPosRef.current, alpha)
    if (controls) {
      controls.target.lerp(desiredTargetRef.current, alpha)
      controls.update()
    }

    const posDist = camera.position.distanceTo(desiredPosRef.current)
    const targetDist = controls ? controls.target.distanceTo(desiredTargetRef.current) : 0

    if (posDist < SETTLE_EPSILON && targetDist < SETTLE_EPSILON) {
      camera.position.copy(desiredPosRef.current)
      if (controls) {
        controls.target.copy(desiredTargetRef.current)
        controls.update()
      }
      isTransitioningRef.current = false
    } else {
      invalidate()
    }
  })

  return null
}

const StudioLightRig: React.FC<{
  controlsRef: React.RefObject<OrbitControlsImpl | null>
}> = ({ controlsRef }) => {
  const { camera } = useThree()
  const keyLightRef = useRef<THREE.DirectionalLight>(null)
  const rimLightRef = useRef<THREE.DirectionalLight>(null)
  const keyTargetRef = useRef(new THREE.Object3D())
  const dirRef = useRef(new THREE.Vector3())
  const rightRef = useRef(new THREE.Vector3())

  useFrame(() => {
    const keyLight = keyLightRef.current
    const rimLight = rimLightRef.current
    if (!keyLight && !rimLight) return

    const target = controlsRef.current?.target
    const tx = target ? target.x : 0
    const ty = target ? target.y : 0
    const tz = target ? target.z : 0

    let dx = camera.position.x - tx
    let dz = camera.position.z - tz
    const len = Math.hypot(dx, dz)
    if (len > 1e-4) {
      dx /= len
      dz /= len
    } else {
      dx = 0
      dz = 1
    }

    dirRef.current.set(dx, 0, dz)
    // World up (0, 1, 0) × dirXZ = (dz, 0, -dx) -> viewer's right
    rightRef.current.set(dz, 0, -dx)

    if (keyLight) {
      keyLight.position.set(
        tx + dirRef.current.x * 3.2 + rightRef.current.x * 2.5,
        ty + 4.0,
        tz + dirRef.current.z * 3.2 + rightRef.current.z * 2.5
      )
      keyTargetRef.current.position.set(tx, ty, tz)
      keyTargetRef.current.updateMatrixWorld()
      keyLight.target = keyTargetRef.current
    }

    if (rimLight) {
      rimLight.position.set(
        tx - dirRef.current.x * 2.0 - rightRef.current.x * 2.5,
        ty + 1.5,
        tz - dirRef.current.z * 2.0 - rightRef.current.z * 2.5
      )
    }
  })

  return (
    <>
      <primitive object={keyTargetRef.current} />
      <hemisphereLight args={['#fff8f0', '#2a2736', 1.1]} />
      <directionalLight
        ref={keyLightRef}
        position={[2.5, 4.0, 3.2]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-radius={4}
        shadow-bias={-0.0005}
        shadow-normalBias={0.045}
        shadow-camera-left={-1.3}
        shadow-camera-right={1.3}
        shadow-camera-top={1.3}
        shadow-camera-bottom={-1.3}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-2.5, 1.5, -2.0]}
        intensity={0.65}
        color="#d4adf0"
      />
    </>
  )
}

export interface AngelStudioCanvasProps {
  config: AngelAvatarConfig
  primaryColorHex: string
  highlightColorHex: string
  focusPreset: CameraFocusPreset
  focusSeq?: number
  isTurntableActive: boolean
  isPaused?: boolean
  isSleeping?: boolean
  targetFps?: number | null
  targetDpr?: number | [number, number]
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>
}

export const AngelStudioCanvas: React.FC<AngelStudioCanvasProps> = ({
  config,
  primaryColorHex,
  highlightColorHex,
  focusPreset,
  focusSeq = 0,
  isTurntableActive,
  isPaused = false,
  isSleeping = false,
  targetFps = 60,
  targetDpr = [1, 2],
  canvasRef,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const isTransitioningRef = useRef(false)
  const frameloopMode = resolveCanvasFrameloop(isSleeping, isPaused, targetFps)

  return (
    <div
      data-testid="angel-studio-canvas"
      className="relative w-full h-full touch-none select-none"
    >
      <Canvas
        shadows
        dpr={targetDpr}
        frameloop={frameloopMode}
        camera={{ position: [0.55, 0.25, 2.35], fov: 40, near: 0.05, far: 40 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          if (canvasRef) {
            canvasRef.current = gl.domElement
          }
        }}
      >
        <color attach="background" args={['#1c1b22']} />
        <FrameGovernor targetFps={targetFps} isSleeping={isSleeping} isPaused={isPaused} />
        <StudioCameraRig
          focusPreset={focusPreset}
          focusSeq={focusSeq}
          controlsRef={controlsRef}
          isTransitioningRef={isTransitioningRef}
        />

        {/* Camera-linked 3-point toy studio lighting so shadows shift on orbit */}
        <StudioLightRig controlsRef={controlsRef} />

        <Suspense fallback={null}>
          <AngelAvatarRig
            config={config}
            primaryColorHex={primaryColorHex}
            highlightColorHex={highlightColorHex}
            isTurntableActive={isTurntableActive}
            isPaused={isPaused}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping={true}
          dampingFactor={0.08}
          minDistance={0.9}
          maxDistance={4.8}
          minPolarAngle={Math.PI * 0.15}
          maxPolarAngle={Math.PI * 0.78}
          onStart={() => {
            isTransitioningRef.current = false
          }}
        />
      </Canvas>
    </div>
  )
}
