import type * as THREE from 'three'

export interface TroikaTextHandle {
  text?: string
  sync?: () => void
  curveRadius?: number
  visible?: boolean
  color?: THREE.Color | string
  fillOpacity?: number
  geometry?: { boundingBox?: { min: { x: number }; max: { x: number } } | null } | null
  _derivedMaterial?: THREE.Material | null
  material?: THREE.Material | null
}
