import * as THREE from 'three'
import { MenuItemConfig, withMenuItemSlots } from '@/features/topologies/config/menuItems'

export interface AstrolabeSlot {
  baseRadius: number
  speedMult: number
  tilt: [number, number, number]
}

export type AstrolabeItem = MenuItemConfig & AstrolabeSlot

export const ASTROLABE_ITEMS: AstrolabeItem[] = withMenuItemSlots<AstrolabeSlot>([
  { baseRadius: 2.1, speedMult: 0.85, tilt: [35, 10, 20] },
  { baseRadius: 1.48, speedMult: 1.25, tilt: [-25, -40, 30] },
  { baseRadius: 1.85, speedMult: 1.05, tilt: [20, -25, 15] },
  { baseRadius: 1.65, speedMult: -1.15, tilt: [-40, 45, -15] },
  { baseRadius: 1.30, speedMult: -1.35, tilt: [15, -60, -25] },
  { baseRadius: 0.95, speedMult: 1.65, tilt: [65, -30, 40] },
])

export const LORENZ_ITEMS = withMenuItemSlots<{ initial: [number, number, number] }>([
  { initial: [0.1, 0.0, 0.0] },
  { initial: [0.0, 0.05, 0.05] },
  { initial: [0.05, 0.05, 0.0] },
  { initial: [-0.1, 0.0, 0.0] },
  { initial: [0.0, -0.1, 0.0] },
  { initial: [0.0, 0.1, 0.0] },
])

export type OrigamiItem = MenuItemConfig & { normal: THREE.Vector3 }

// Facet centers on the hemisphere of an icosahedron
export const ORIGAMI_ITEMS: OrigamiItem[] = withMenuItemSlots<{ normal: THREE.Vector3 }>([
  { normal: new THREE.Vector3(-0.85, 0.45, 0.40).normalize() },
  { normal: new THREE.Vector3(0.45, -0.65, 0.60).normalize() },
  { normal: new THREE.Vector3(0.0, 0.85, 0.50).normalize() },
  { normal: new THREE.Vector3(0.85, 0.45, 0.40).normalize() },
  { normal: new THREE.Vector3(-0.45, -0.65, 0.60).normalize() },
  { normal: new THREE.Vector3(0.0, -0.75, 0.65).normalize() },
])

export const SLINGSHOT_ITEMS = withMenuItemSlots<{
  orbitTilt: [number, number, number]
  phaseOffset: number
}>([
  { orbitTilt: [25, 0, 15], phaseOffset: 0 },
  { orbitTilt: [-45, 15, -35], phaseOffset: (Math.PI * 2) / 6 },
  { orbitTilt: [10, 25, -20], phaseOffset: (Math.PI * 4) / 6 },
  { orbitTilt: [-30, 40, -10], phaseOffset: (Math.PI * 6) / 6 },
  { orbitTilt: [-15, -50, 35], phaseOffset: (Math.PI * 8) / 6 },
  { orbitTilt: [50, -45, 30], phaseOffset: (Math.PI * 10) / 6 },
])

export const SLINGSHOT_TILT_EULERS = SLINGSHOT_ITEMS.map(
  (item) =>
    new THREE.Euler(
      (item.orbitTilt[0] * Math.PI) / 180,
      (item.orbitTilt[1] * Math.PI) / 180,
      (item.orbitTilt[2] * Math.PI) / 180
    )
)

export const TESSERACT_ITEMS = withMenuItemSlots<{ vertexIdx: number }>([
  { vertexIdx: 13 },
  { vertexIdx: 3 },
  { vertexIdx: 15 },
  { vertexIdx: 7 },
  { vertexIdx: 10 },
  { vertexIdx: 0 },
])
