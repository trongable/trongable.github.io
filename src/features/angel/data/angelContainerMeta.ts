/**
 * Pure metadata, defaults, and runtime validation for Angel 3D container enclosures.
 */

export type AngelContainerStyle = 'diorama' | 'pedestal' | 'capsule' | 'wirebox' | 'crystal' | 'none'

export interface AngelContainerMeta {
  id: AngelContainerStyle
  name: string
  label: string
  description: string
}

export const ANGEL_CONTAINER_STYLES: AngelContainerMeta[] = [
  {
    id: 'diorama',
    name: 'L-Shaped Diorama',
    label: 'diorama',
    description: 'Architectural display stand with back wall and square floor base',
  },
  {
    id: 'pedestal',
    name: 'Hologram Pedestal',
    label: 'pedestal',
    description: 'Floating circular projector disc with concentric neon emitter ring',
  },
  {
    id: 'capsule',
    name: 'Stasis Cryo-Pod',
    label: 'capsule',
    description: 'Cylindrical sci-fi containment chamber with top/bottom rings and glass shell',
  },
  {
    id: 'wirebox',
    name: 'Neon Wirebox Vitrine',
    label: 'wirebox',
    description: 'Orthogonal 3D bounding glass vitrine with glowing wireframe edges',
  },
  {
    id: 'crystal',
    name: 'Origami Crystal Cage',
    label: 'crystal',
    description: 'Polyhedral crystalline cage with glowing gem lattice and translucent facets',
  },
  {
    id: 'none',
    name: 'Floating Sprite',
    label: 'none',
    description: 'Pure floating holographic character with zero background geometry',
  },
]

export const DEFAULT_ANGEL_CONTAINER: AngelContainerStyle = 'capsule'
export const ANGEL_CONTAINER_STORAGE_KEY = 'trongngyn_angel_container'

const VALID_CONTAINER_STYLES = new Set<string>(
  ANGEL_CONTAINER_STYLES.map((meta) => meta.id)
)

export function isValidAngelContainer(val: unknown): val is AngelContainerStyle {
  return typeof val === 'string' && VALID_CONTAINER_STYLES.has(val)
}
