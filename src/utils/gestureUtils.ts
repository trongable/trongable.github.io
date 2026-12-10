/**
 * Shared pure pointer, pinch-zoom, wheel normalization, and editable-target helpers.
 */

export interface PointerPoint {
  x: number
  y: number
}

export function getTwoPointerDistance(pointers: Map<number, PointerPoint>): number {
  const iter = pointers.values()
  const first = iter.next().value
  const second = iter.next().value
  if (!first || !second) return 0
  return Math.hypot(second.x - first.x, second.y - first.y)
}

export function normalizeWheelDelta(
  delta: number,
  deltaMode: number,
  viewportExtent: number
): number {
  const mult = deltaMode === 1 ? 16 : deltaMode === 2 ? viewportExtent : 1
  return delta * mult
}

export function evaluatePinchRatio(
  currentDist: number,
  baseDist: number | null,
  outThreshold = 1.12,
  inThreshold = 0.88
): 'out' | 'in' | null {
  if (!baseDist || baseDist <= 0 || currentDist <= 0) return null
  const scale = currentDist / baseDist
  if (scale >= outThreshold) return 'out'
  if (scale <= inThreshold) return 'in'
  return null
}

export function isEditableEventTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable)
}
