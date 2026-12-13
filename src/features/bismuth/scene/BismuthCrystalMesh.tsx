import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { BismuthParams, BismuthTelemetry } from '@/features/bismuth/data/bismuthConfig'
import { computeCoolingTelemetry } from '@/features/bismuth/data/bismuthConfig'
import {
  buildBismuthGeometry,
  HopperClusterStats,
} from '@/features/bismuth/math/bismuthCrystalMath'
import {
  BISMUTH_FRAGMENT_SHADER,
  BISMUTH_VERTEX_SHADER,
  createBismuthMaterialUniforms,
} from '@/features/bismuth/shaders/bismuthIridescenceShader'

export interface BismuthCrystalMeshProps {
  params: BismuthParams
  growthNonce: number
  isPaused?: boolean
  isInteracting?: boolean
  initialProgress?: number
  onStatsChange?: (stats: HopperClusterStats) => void
  onTelemetryChange?: (telemetry: BismuthTelemetry) => void
}

export const BismuthCrystalMesh: React.FC<BismuthCrystalMeshProps> = ({
  params,
  growthNonce,
  isPaused = false,
  isInteracting = false,
  initialProgress = 0,
  onStatsChange,
  onTelemetryChange,
}) => {
  const meshRef = useRef<THREE.Mesh>(null)
  const { camera } = useThree()

  const progressRef = useRef(initialProgress)
  const lastReportedProgressRef = useRef(-1)

  // Pre-allocated scratch vectors for zero-allocation useFrame light tracking
  const camForward = useRef(new THREE.Vector3())
  const camRight = useRef(new THREE.Vector3())
  const camUp = useRef(new THREE.Vector3())
  const worldUp = useRef(new THREE.Vector3(0, 1, 0))

  const { geometry, stats } = useMemo(() => {
    return buildBismuthGeometry({
      seed: params.seed,
      coolingRate: params.coolingRate,
      pullTemp: params.pullTemp,
      purity: params.purity,
      poolDepth: params.poolDepth,
      oxideBias: params.oxideBias,
      iridescenceStrength: params.iridescenceStrength,
      goldSilverBalance: params.goldSilverBalance,
      growthSpeed: params.growthSpeed,
      autoRotateSpeed: params.autoRotateSpeed,
    })
  }, [
    params.seed,
    params.coolingRate,
    params.pullTemp,
    params.purity,
    params.poolDepth,
    params.oxideBias,
    params.iridescenceStrength,
    params.goldSilverBalance,
    params.growthSpeed,
    params.autoRotateSpeed,
  ])

  const uniforms = useMemo(
    () =>
      createBismuthMaterialUniforms(
        params.iridescenceStrength,
        params.goldSilverBalance
      ),
    // Uniform objects stay stable; scalar values sync via effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BISMUTH_VERTEX_SHADER,
        fragmentShader: BISMUTH_FRAGMENT_SHADER,
        uniforms,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [uniforms]
  )

  // Explicit GPU BufferGeometry disposal on param change or unmount
  useEffect(() => {
    onStatsChange?.(stats)
    return () => {
      geometry.dispose()
    }
  }, [geometry, stats, onStatsChange])

  // Explicit GPU ShaderMaterial disposal on unmount
  useEffect(() => {
    return () => {
      material.dispose()
    }
  }, [material])

  // Sync live optical shader uniforms without recreating material
  useEffect(() => {
    uniforms.uIridescenceStrength.value = params.iridescenceStrength
    uniforms.uGoldSilverBalance.value = params.goldSilverBalance
  }, [uniforms, params.iridescenceStrength, params.goldSilverBalance])

  // Reset growth animation when growthNonce or seed changes (unless started paused/solid)
  useEffect(() => {
    progressRef.current = initialProgress
    uniforms.uGrowthProgress.value = initialProgress
    lastReportedProgressRef.current = initialProgress
    onTelemetryChange?.(computeCoolingTelemetry(initialProgress, params))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [growthNonce, params.seed, initialProgress])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)

    // Advance mid-air crystallization progress (~4.2s at 1.0x speed, modulated by cooling rate)
    if (!isPaused && progressRef.current < 1) {
      const rateScale = 0.72 + params.coolingRate * 0.56
      progressRef.current = Math.min(
        1,
        progressRef.current + dt * 0.24 * params.growthSpeed * rateScale
      )
    }

    uniforms.uGrowthProgress.value = progressRef.current

    // Keep camera position & behind-the-camera light synchronized with zero allocations
    uniforms.uCameraPos.value.copy(camera.position)
    camForward.current.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize()
    camRight.current.crossVectors(camForward.current, worldUp.current)
    if (camRight.current.lengthSq() < 1e-5) {
      camRight.current.set(1, 0, 0)
    } else {
      camRight.current.normalize()
    }
    camUp.current.crossVectors(camRight.current, camForward.current).normalize()

    uniforms.uLightPos.value
      .copy(camera.position)
      .addScaledVector(camForward.current, -1.8)
      .addScaledVector(camRight.current, 0.55)
      .addScaledVector(camUp.current, 0.65)

    // Gentle turntable rotation when idle so thin-film colors shimmer naturally
    if (!isPaused && !isInteracting && meshRef.current && params.autoRotateSpeed > 0) {
      meshRef.current.rotation.y += dt * params.autoRotateSpeed
    }

    // Throttle React telemetry updates to ~2% steps or final completion
    const deltaReported = Math.abs(progressRef.current - lastReportedProgressRef.current)
    if (
      deltaReported >= 0.02 ||
      (progressRef.current >= 1 && lastReportedProgressRef.current < 1)
    ) {
      lastReportedProgressRef.current = progressRef.current
      onTelemetryChange?.(computeCoolingTelemetry(progressRef.current, params))
    }
  })

  return (
    <mesh
      ref={meshRef}
      data-testid="bismuth-crystal-mesh"
      geometry={geometry}
      material={material}
    />
  )
}
