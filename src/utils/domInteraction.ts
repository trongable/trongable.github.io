/**
 * Shared DOM interaction guards and document cursor helpers.
 */

export function isEditableEventTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable)
}

export function isInsideTunerOverlay(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return Boolean(el?.closest?.('[data-testid="geometry-tuner"]'))
}

export function setDocumentCursor(cursor: 'default' | 'pointer'): void {
  if (typeof document !== 'undefined') {
    document.body.style.cursor = cursor
  }
}
