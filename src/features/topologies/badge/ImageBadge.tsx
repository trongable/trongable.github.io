import React from 'react'
import type * as THREE from 'three'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'
import { AngelContainers } from '@/features/angel/scene/AngelContainers'
import { BadgeBillboardRoot } from '@/features/topologies/badge/BadgeBillboardRoot'

interface ImageBadgeProps {
  itemGroupRef: React.RefObject<THREE.Group | null>
  textGroupRef: React.RefObject<THREE.Group | null>
  bgMeshRef: React.RefObject<THREE.Mesh | null>
  bgMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  floorMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  accentMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  glassMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  imgMeshRef: React.RefObject<THREE.Mesh | null>
  imgMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  label?: string
  effectiveContainer: AngelContainerStyle
  primaryColorHex: string
  highlightColorHex: string
  initialTexture: THREE.Texture | null
  onClick: (e: { stopPropagation: () => void }) => void
  onPointerOver: (e: { stopPropagation: () => void }) => void
  onPointerOut: (e: { stopPropagation: () => void }) => void
}

/**
 * Renders an image/flipbook navigation badge inside its selected 3D Angel container.
 */
export const ImageBadge: React.FC<ImageBadgeProps> = ({
  itemGroupRef,
  textGroupRef,
  bgMeshRef,
  bgMaterialRef,
  floorMaterialRef,
  accentMaterialRef,
  glassMaterialRef,
  imgMeshRef,
  imgMaterialRef,
  label,
  effectiveContainer,
  primaryColorHex,
  highlightColorHex,
  initialTexture,
  onClick,
  onPointerOver,
  onPointerOut,
}) => {
  const spriteZ = effectiveContainer === 'diorama' ? 0.19 : 0.0

  return (
    <BadgeBillboardRoot
      key="image-badge-mode"
      itemGroupRef={itemGroupRef}
      textGroupRef={textGroupRef}
      name={label ? `image-badge-${label}` : undefined}
      testId={label ? `image-badge-${label}` : undefined}
      rotation={[0.22, 0, 0]}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      <AngelContainers
        containerStyle={effectiveContainer}
        primaryColorHex={primaryColorHex}
        highlightColorHex={highlightColorHex}
        bgMeshRef={bgMeshRef}
        bgMaterialRef={bgMaterialRef}
        floorMaterialRef={floorMaterialRef}
        accentMaterialRef={accentMaterialRef}
        glassMaterialRef={glassMaterialRef}
      />

      <mesh ref={imgMeshRef} position={[0, 0, spriteZ]}>
        <planeGeometry args={[0.39, 0.69]} />
        <meshBasicMaterial
          ref={imgMaterialRef}
          map={initialTexture}
          transparent={true}
          alphaTest={0.02}
          depthWrite={false}
          depthTest={true}
        />
      </mesh>
    </BadgeBillboardRoot>
  )
}
