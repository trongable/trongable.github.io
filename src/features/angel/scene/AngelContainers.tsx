import React from 'react'
import * as THREE from 'three'
import type { AngelContainerStyle } from '@/features/angel/data/angelContainerMeta'

export interface AngelContainersProps {
  containerStyle: AngelContainerStyle
  primaryColorHex: string
  highlightColorHex: string
  bgMeshRef?: React.RefObject<THREE.Mesh | null>
  bgMaterialRef?: React.RefObject<THREE.MeshBasicMaterial | null>
  floorMaterialRef?: React.RefObject<THREE.MeshBasicMaterial | null>
  accentMaterialRef?: React.RefObject<THREE.MeshBasicMaterial | null>
  glassMaterialRef?: React.RefObject<THREE.MeshBasicMaterial | null>
}

const SolidContainerMaterial: React.FC<{
  matRef?: React.RefObject<THREE.MeshBasicMaterial | null>
  color: string
}> = ({ matRef, color }) => (
  <meshBasicMaterial
    ref={matRef}
    color={color}
    transparent={false}
    opacity={1}
    depthWrite={true}
    depthTest={true}
  />
)

const GlassContainerMaterial: React.FC<{
  matRef?: React.RefObject<THREE.MeshBasicMaterial | null>
  color: string
  opacity: number
}> = ({ matRef, color, opacity }) => (
  <meshBasicMaterial
    ref={matRef}
    color={color}
    transparent={true}
    opacity={opacity}
    depthWrite={false}
    depthTest={true}
  />
)

const AccentContainerMaterial: React.FC<{
  matRef?: React.RefObject<THREE.MeshBasicMaterial | null>
  color: string
  opacity?: number
  wireframe?: boolean
}> = ({ matRef, color, opacity = 1, wireframe }) => (
  <meshBasicMaterial
    ref={matRef}
    color={color}
    wireframe={wireframe}
    transparent={true}
    opacity={opacity}
    depthWrite={false}
    depthTest={true}
  />
)

type ContainerRendererProps = Omit<AngelContainersProps, 'containerStyle'>

const DioramaContainer: React.FC<ContainerRendererProps> = ({
  primaryColorHex,
  bgMeshRef,
  bgMaterialRef,
  floorMaterialRef,
}) => (
  <>
    <mesh ref={bgMeshRef} position={[0, 0, -0.005]}>
      <planeGeometry args={[0.39, 0.69]} />
      <SolidContainerMaterial matRef={bgMaterialRef} color={primaryColorHex} />
    </mesh>
    <mesh position={[0, -0.345, 0.19]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.39, 0.39]} />
      <SolidContainerMaterial matRef={floorMaterialRef} color={primaryColorHex} />
    </mesh>
  </>
)

const PedestalContainer: React.FC<ContainerRendererProps> = ({
  primaryColorHex,
  highlightColorHex,
  floorMaterialRef,
  accentMaterialRef,
}) => (
  <>
    <mesh position={[0, -0.345, 0]}>
      <cylinderGeometry args={[0.22, 0.24, 0.024, 32]} />
      <SolidContainerMaterial matRef={floorMaterialRef} color={primaryColorHex} />
    </mesh>
    <mesh position={[0, -0.335, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.23, 0.012, 16, 32]} />
      <AccentContainerMaterial matRef={accentMaterialRef} color={highlightColorHex} />
    </mesh>
  </>
)

const CapsuleContainer: React.FC<ContainerRendererProps> = ({
  primaryColorHex,
  highlightColorHex,
  bgMeshRef,
  bgMaterialRef,
  floorMaterialRef,
  accentMaterialRef,
  glassMaterialRef,
}) => (
  <>
    <mesh position={[0, -0.355, 0]}>
      <cylinderGeometry args={[0.23, 0.25, 0.024, 32]} />
      <SolidContainerMaterial matRef={floorMaterialRef} color={primaryColorHex} />
    </mesh>
    <mesh ref={bgMeshRef} position={[0, 0.355, 0]}>
      <cylinderGeometry args={[0.25, 0.23, 0.024, 32]} />
      <SolidContainerMaterial matRef={bgMaterialRef} color={primaryColorHex} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <cylinderGeometry args={[0.24, 0.24, 0.70, 24, 1, true]} />
      <GlassContainerMaterial matRef={glassMaterialRef} color={primaryColorHex} opacity={0.18} />
    </mesh>
    <mesh position={[0, -0.345, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.24, 0.01, 16, 32]} />
      <AccentContainerMaterial matRef={accentMaterialRef} color={highlightColorHex} />
    </mesh>
    <mesh position={[0, 0.345, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.24, 0.01, 16, 32]} />
      <AccentContainerMaterial color={highlightColorHex} opacity={0.8} />
    </mesh>
  </>
)

const WireboxContainer: React.FC<ContainerRendererProps> = ({
  primaryColorHex,
  highlightColorHex,
  floorMaterialRef,
  accentMaterialRef,
  glassMaterialRef,
}) => (
  <>
    <mesh position={[0, -0.355, 0]}>
      <boxGeometry args={[0.44, 0.02, 0.44]} />
      <SolidContainerMaterial matRef={floorMaterialRef} color={primaryColorHex} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[0.435, 0.715, 0.435]} />
      <GlassContainerMaterial matRef={glassMaterialRef} color={primaryColorHex} opacity={0.12} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[0.44, 0.72, 0.44]} />
      <AccentContainerMaterial matRef={accentMaterialRef} color={highlightColorHex} wireframe={true} />
    </mesh>
  </>
)

const CrystalContainer: React.FC<ContainerRendererProps> = ({
  primaryColorHex,
  highlightColorHex,
  floorMaterialRef,
  accentMaterialRef,
  glassMaterialRef,
}) => (
  <>
    <mesh position={[0, -0.345, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.20, 6]} />
      <SolidContainerMaterial matRef={floorMaterialRef} color={primaryColorHex} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <icosahedronGeometry args={[0.38, 0]} />
      <GlassContainerMaterial matRef={glassMaterialRef} color={primaryColorHex} opacity={0.15} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <icosahedronGeometry args={[0.382, 0]} />
      <AccentContainerMaterial matRef={accentMaterialRef} color={highlightColorHex} wireframe={true} />
    </mesh>
  </>
)

const CONTAINER_RENDERERS: Record<
  Exclude<AngelContainerStyle, 'none'>,
  React.FC<ContainerRendererProps>
> = {
  diorama: DioramaContainer,
  pedestal: PedestalContainer,
  capsule: CapsuleContainer,
  wirebox: WireboxContainer,
  crystal: CrystalContainer,
}

/**
 * Renders the selected 3D enclosure around the Angel character
 * (`diorama`, `pedestal`, `capsule`, `wirebox`, `crystal`, or `none`).
 */
export const AngelContainers: React.FC<AngelContainersProps> = ({
  containerStyle,
  ...rendererProps
}) => {
  if (containerStyle === 'none') return null
  const Renderer = CONTAINER_RENDERERS[containerStyle]
  return <Renderer {...rendererProps} />
}
