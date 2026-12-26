import { GEOMETRY_MODES, GeometryMode } from '@/features/topologies/config/geometryConfig'
import { computeHighlightColor, getContrastRatio, isValidHex, normalizeHex } from '@/utils/colorUtils'

/**
 * Pure palette computation for the Tuner custom hex color entry and WCAG contrast readout.
 */
export function deriveTunerPalette(
  customHexInput: string,
  currentThemePrimary?: string,
  currentThemeHighlight?: string
): { activePrimaryHex: string; autoHighlightHex: string; contrastRatio: number } {
  const normalizedInput = isValidHex(customHexInput) ? normalizeHex(customHexInput) : null
  const activePrimaryHex = normalizedInput || currentThemePrimary || '#e2f872'
  const autoHighlightHex = currentThemeHighlight || computeHighlightColor(activePrimaryHex)
  const contrastRatio = getContrastRatio(autoHighlightHex, '#1c1b22')
  return { activePrimaryHex, autoHighlightHex, contrastRatio }
}

/**
 * Returns the next geometry topology mode, wrapping from the last entry back to the first.
 */
export function getNextGeometryMode(activeMode: GeometryMode = 'halo'): GeometryMode {
  const currentIndex = GEOMETRY_MODES.findIndex((m) => m.id === activeMode)
  const nextIndex = (currentIndex + 1) % GEOMETRY_MODES.length
  return GEOMETRY_MODES[nextIndex].id
}
