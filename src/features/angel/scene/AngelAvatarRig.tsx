import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { AngelContainers } from '@/features/angel/scene/AngelContainers'
import type { AngelAvatarConfig } from '@/features/angel/data/angelCatalog'
import { findWardrobeItem } from '@/features/angel/data/angelCatalog'
import { createAngelFaceTexture } from '@/features/angel/scene/faceTexture'
import {
  cloneGltfSceneWithMaterials,
  disposeSceneMaterials,
} from '@/features/angel/scene/gltfHelpers'

interface GlbSlotProps {
  url: string
  colorHex?: string
}

const GlbSlot: React.FC<GlbSlotProps> = ({ url, colorHex }) => {
  const gltf = useGLTF(url)

  const clonedScene = useMemo(() => cloneGltfSceneWithMaterials(gltf.scene), [gltf.scene])

  useEffect(() => {
    clonedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        if (!colorHex) return
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        mats.forEach((mat) => {
          if (mat && 'color' in mat && mat.color instanceof THREE.Color) {
            mat.color.set(colorHex)
          }
        })
      }
    })
  }, [clonedScene, colorHex])

  useEffect(() => {
    return () => disposeSceneMaterials(clonedScene)
  }, [clonedScene])

  return <primitive object={clonedScene} />
}

export interface AngelAvatarRigProps {
  config: AngelAvatarConfig
  primaryColorHex: string
  highlightColorHex: string
  secondaryColorHex?: string
  tertiaryColorHex?: string
  isTurntableActive: boolean
  isPaused?: boolean
}

/**
 * Renders the bald Angel base `.glb` + modular wardrobe `.glb` slots,
 * dynamic CanvasTexture face overlay, and optional Angel 3D stage enclosure.
 */
const WING_OFFSETS_BY_TOP: Record<string, readonly [number, number, number]> = {
  'oversized-hoodie': [0, -0.015, -0.028],
  'graphic-tee': [0, 0, -0.016],
}

const DEFAULT_ANGEL_BASE_Y = -0.72
// Pedestal top surface in world space: (-0.345 + 0.024 / 2) * 2.1 = -0.6993
const PEDESTAL_ANGEL_BASE_Y = -0.699

export const AngelAvatarRig: React.FC<AngelAvatarRigProps> = ({
  config,
  primaryColorHex,
  highlightColorHex,
  secondaryColorHex,
  tertiaryColorHex,
  isTurntableActive,
  isPaused = false,
}) => {
  const spinGroupRef = useRef<THREE.Group>(null)

  const baseGltf = useGLTF('/models/angel/base-angel.glb?v=8')

  const baseScene = useMemo(() => cloneGltfSceneWithMaterials(baseGltf.scene), [baseGltf.scene])

  const faceTexture = useMemo(() => {
    return createAngelFaceTexture({
      eyeStyle: config.eyeStyle,
      eyeColor: config.eyeColor,
      blushIntensity: config.blushIntensity,
      blushColor: config.blushColor,
      freckles: config.freckles,
      mouthStyle: config.mouthStyle,
    })
  }, [
    config.eyeStyle,
    config.eyeColor,
    config.blushIntensity,
    config.blushColor,
    config.freckles,
    config.mouthStyle,
  ])

  useEffect(() => {
    return () => {
      faceTexture?.dispose()
    }
  }, [faceTexture])

  useEffect(() => {
    baseScene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return
      const mesh = obj as THREE.Mesh
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      mats.forEach((mat) => {
        if (!mat) return
        const matName = mat.name || ''
        if (matName.includes('mat_skin') && mat instanceof THREE.MeshStandardMaterial) {
          mesh.castShadow = true
          mesh.receiveShadow = true
          mat.color.set(config.skinTone)
          mat.roughness = 0.44
        } else if (matName.includes('mat_wings') && mat instanceof THREE.MeshStandardMaterial) {
          mesh.castShadow = true
          mesh.receiveShadow = true
          mesh.visible = config.wingsEnabled
          mat.color.set(config.wingColor)
          mat.roughness = 0.36
          const wingOffset = WING_OFFSETS_BY_TOP[config.topId]
          if (wingOffset) {
            mesh.position.set(wingOffset[0], wingOffset[1], wingOffset[2])
          } else {
            mesh.position.set(0, 0, 0)
          }
        } else if (matName.includes('mat_face_overlay') && mat instanceof THREE.MeshStandardMaterial) {
          mesh.castShadow = false
          mesh.receiveShadow = true
          mat.map = faceTexture
          mat.transparent = true
          mat.alphaTest = 0.02
          mat.depthWrite = false
          mat.polygonOffset = true
          mat.polygonOffsetFactor = -1
          mat.roughness = 0.25
          mat.needsUpdate = true
        }
      })
    })
  }, [baseScene, config.skinTone, config.wingsEnabled, config.wingColor, config.topId, faceTexture])

  useEffect(() => {
    return () => disposeSceneMaterials(baseScene)
  }, [baseScene])

  useFrame((_, delta) => {
    if (isPaused || !isTurntableActive || !spinGroupRef.current) return
    spinGroupRef.current.rotation.y += delta * 0.45
  })

  const hairItem = findWardrobeItem('hair', config.hairId)
  const topItem = findWardrobeItem('tops', config.topId)
  const bottomItem = findWardrobeItem('bottoms', config.bottomId)
  const footwearItem = findWardrobeItem('footwear', config.footwearId)

  const angelBaseY =
    config.containerStyle === 'pedestal' ? PEDESTAL_ANGEL_BASE_Y : DEFAULT_ANGEL_BASE_Y

  return (
    <group>
      {/* Scaled stage enclosure around the 1.0-unit Angel */}
      <group scale={2.1}>
        <AngelContainers
          containerStyle={config.containerStyle}
          primaryColorHex={primaryColorHex}
          highlightColorHex={highlightColorHex}
          secondaryColorHex={secondaryColorHex}
          tertiaryColorHex={tertiaryColorHex}
          lit={true}
        />
      </group>

      <group ref={spinGroupRef} position={[0, angelBaseY, 0]} scale={1.45}>
        <primitive object={baseScene} />

        {hairItem?.modelUrl && (
          <GlbSlot url={hairItem.modelUrl} colorHex={config.hairColor} />
        )}
        {topItem?.modelUrl && (
          <GlbSlot url={topItem.modelUrl} colorHex={config.topColor} />
        )}
        {bottomItem?.modelUrl && (
          <GlbSlot url={bottomItem.modelUrl} colorHex={config.bottomColor} />
        )}
        {footwearItem?.modelUrl && (
          <GlbSlot url={footwearItem.modelUrl} colorHex={config.footwearColor} />
        )}
        {config.accessoryIds.map((accId) => {
          const item = findWardrobeItem('accessories', accId)
          if (!item?.modelUrl) return null
          return (
            <GlbSlot
              key={accId}
              url={item.modelUrl}
              colorHex={config.accessoryColor}
            />
          )
        })}
      </group>
    </group>
  )
}
