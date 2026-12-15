import type { MarbleSpec } from '@/features/marbles/data/marblesData'

export function buildSortedPovIndices(specs: readonly MarbleSpec[]): number[] {
  return specs
    .map((spec, idx) => ({ id: spec.id, idx }))
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
    .map((entry) => entry.idx)
}

export function stepSortedPovIndex(
  sortedIndices: readonly number[],
  currentIdx: number | null,
  delta: -1 | 1
): number | null {
  const count = sortedIndices.length
  if (count === 0) return null
  const orderPos = currentIdx === null ? 0 : sortedIndices.indexOf(currentIdx)
  const safePos = orderPos >= 0 ? orderPos : 0
  return sortedIndices[(safePos + delta + count) % count]
}

export function nextSkateparkSeed(prev: number): number {
  return (prev * 1103515245 + 12345) >>> 0 || 1337
}
