import React from 'react'
import { Text, Billboard } from '@react-three/drei'
import type * as THREE from 'three'
import {
  SWAP_IMAGE_FRAGMENT_SHADER,
  SWAP_IMAGE_VERTEX_SHADER,
} from '@/features/topologies/badge/swapImageShader'

interface TextBadgeProps {
  itemGroupRef: React.RefObject<THREE.Group | null>
  textGroupRef: React.RefObject<THREE.Group | null>
  bgMeshRef: React.RefObject<THREE.Mesh | null>
  bgMaterialRef: React.RefObject<THREE.MeshBasicMaterial | null>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  textRef: React.RefObject<any>
  boxWidth: number
  primaryColorHex: string
  displayLabel: string
  imgMeshRef?: React.RefObject<THREE.Mesh | null>
  imgShaderMaterialRef?: React.RefObject<THREE.ShaderMaterial | null>
  swapUniforms?: Record<string, { value: unknown }>
  hasSwapImage?: boolean
  swapTestId?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onSync: (troika: any) => void
  onClick: (e: { stopPropagation: () => void }) => void
  onPointerOver: (e: { stopPropagation: () => void }) => void
  onPointerOut: (e: { stopPropagation: () => void }) => void
}

/**
 * Standard rectangular cyber text navigation badge with billboarded label.
 */
export const TextBadge: React.FC<TextBadgeProps> = ({
  itemGroupRef,
  textGroupRef,
  bgMeshRef,
  bgMaterialRef,
  textRef,
  boxWidth,
  primaryColorHex,
  displayLabel,
  imgMeshRef,
  imgShaderMaterialRef,
  swapUniforms,
  hasSwapImage = false,
  swapTestId,
  onSync,
  onClick,
  onPointerOver,
  onPointerOut,
}) => (
  <group key="text-badge-mode" ref={itemGroupRef}>
    <Billboard follow={true}>
      <group
        ref={textGroupRef}
        rotation={[0, 0, 0]}
        onClick={onClick}
        onPointerDown={onPointerOver}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
      >
        <mesh ref={bgMeshRef} position={[0, 0, -0.005]}>
          <planeGeometry args={[boxWidth, 0.22]} />
          <meshBasicMaterial
            ref={bgMaterialRef}
            color={primaryColorHex}
            transparent={false}
            opacity={1}
            depthWrite={true}
            depthTest={true}
          />
        </mesh>

        <Text
          ref={textRef}
          fontSize={0.15}
          letterSpacing={0.04}
          color="#1c1b22"
          strokeWidth={0}
          strokeOpacity={0}
          depthOffset={-1}
          anchorX="center"
          anchorY="middle"
          font="/fonts/Newsreader-Italic.ttf"
          fontStyle="italic"
          onSync={onSync}
        >
          {displayLabel}
        </Text>

        {hasSwapImage && swapUniforms && (
          <mesh ref={imgMeshRef} visible={false} position={[0, 0, 0.005]} data-testid={swapTestId}>
            <planeGeometry args={[0.39, 0.69]} />
            <shaderMaterial
              ref={imgShaderMaterialRef}
              vertexShader={SWAP_IMAGE_VERTEX_SHADER}
              fragmentShader={SWAP_IMAGE_FRAGMENT_SHADER}
              uniforms={swapUniforms}
              transparent={true}
              depthWrite={false}
              depthTest={true}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>
    </Billboard>
  </group>
)
