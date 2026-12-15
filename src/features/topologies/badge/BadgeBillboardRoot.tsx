import React from 'react'
import { Billboard } from '@react-three/drei'
import type * as THREE from 'three'

interface BadgeBillboardRootProps {
  itemGroupRef: React.RefObject<THREE.Group | null>
  textGroupRef: React.RefObject<THREE.Group | null>
  name?: string
  testId?: string
  rotation?: [number, number, number]
  onClick: (e: { stopPropagation: () => void }) => void
  onPointerOver: (e: { stopPropagation: () => void }) => void
  onPointerOut: (e: { stopPropagation: () => void }) => void
  children: React.ReactNode
}

/**
 * Shared billboard + interactive group root for `TextBadge`, `ImageBadge`, and `ProbeSphereBadge`.
 */
export const BadgeBillboardRoot: React.FC<BadgeBillboardRootProps> = ({
  itemGroupRef,
  textGroupRef,
  name,
  testId,
  rotation,
  onClick,
  onPointerOver,
  onPointerOut,
  children,
}) => (
  <group ref={itemGroupRef} name={name} data-testid={testId}>
    <Billboard follow={true}>
      <group
        ref={textGroupRef}
        rotation={rotation}
        onClick={onClick}
        onPointerDown={onPointerOver}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
      >
        {children}
      </group>
    </Billboard>
  </group>
)
