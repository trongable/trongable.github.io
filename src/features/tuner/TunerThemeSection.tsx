import React from 'react'
import { ThemeId, THEME_PALETTES, THEME_IDS } from '@/context/ThemeContext'
import {
  ANGEL_LANDSCAPE_THEME_IDS,
  ANGEL_LANDSCAPE_THEMES,
  type AngelLandscapePresetId,
  type AngelThemeId,
} from '@/features/angel/data/angelTunerConfig'
import { isValidHex, normalizeHex } from '@/utils/colorUtils'
import { TunerCheckbox } from '@/features/tuner/TunerControls'

interface TunerThemeSectionProps {
  currentThemeId: ThemeId | AngelThemeId
  onThemeChange?: (id: ThemeId) => void
  onAngelThemeChange?: (id: AngelThemeId) => void
  paletteMode?: 'global' | 'angel-landscape'
  customHexInput: string
  onHexChange: (val: string) => void
  activePrimaryHex: string
  autoHighlightHex: string
  contrastRatio: number
  isThemeLocked: boolean
  onToggleThemeLock?: (locked: boolean) => void
}

/**
 * Theme preset buttons, custom hex color picker, WCAG contrast readout, and optional theme-lock checkbox.
 */
export const TunerThemeSection: React.FC<TunerThemeSectionProps> = ({
  currentThemeId,
  onThemeChange,
  onAngelThemeChange,
  paletteMode = 'global',
  customHexInput,
  onHexChange,
  activePrimaryHex,
  autoHighlightHex,
  contrastRatio,
  isThemeLocked,
  onToggleThemeLock,
}) => {
  const pickerHex = isValidHex(customHexInput) ? normalizeHex(customHexInput) ?? '#e2f872' : '#e2f872'
  const isAngelMode = paletteMode === 'angel-landscape'
  const activeLandscapeTheme =
    isAngelMode && currentThemeId !== 'custom' && currentThemeId in ANGEL_LANDSCAPE_THEMES
      ? ANGEL_LANDSCAPE_THEMES[currentThemeId as AngelLandscapePresetId]
      : null

  return (
    <>
      {/* Preset Palettes */}
      <div>
        <span className="block text-[11px] font-semibold mb-1.5 opacity-90">
          {isAngelMode ? 'Landscape Palettes' : 'Preset Palettes'}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {isAngelMode
            ? ANGEL_LANDSCAPE_THEME_IDS.map((tId) => {
                const palette = ANGEL_LANDSCAPE_THEMES[tId]
                const isActive = currentThemeId === tId
                return (
                  <button
                    key={tId}
                    type="button"
                    data-testid={`angel-theme-${tId}`}
                    onClick={() => onAngelThemeChange?.(tId)}
                    className={`flex items-center justify-start gap-1.5 px-2.5 py-1.5 rounded text-[10px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--theme-primary)] text-[#1c1b22] font-bold shadow'
                        : 'border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]'
                    }`}
                    title={palette.name}
                    aria-label={palette.name}
                  >
                    <span className="inline-flex items-center -space-x-1 shrink-0" aria-hidden="true">
                      {palette.colors.map((hex) => (
                        <span
                          key={hex}
                          className="inline-block w-2.5 h-2.5 rounded-full border border-black/40"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </span>
                    <span className="truncate">{palette.label}</span>
                  </button>
                )
              })
            : THEME_IDS.map((tId) => {
                const palette = THEME_PALETTES[tId]
                if (!palette) return null
                const isActive = currentThemeId === tId
                return (
                  <button
                    key={tId}
                    type="button"
                    onClick={() => onThemeChange?.(tId)}
                    className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded text-[10px] transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--theme-primary)] text-[#1c1b22] font-bold shadow'
                        : 'border border-[var(--theme-primary)]/30 opacity-70 hover:opacity-100 hover:border-[var(--theme-primary)]'
                    }`}
                    title={palette.name}
                    aria-label={palette.name}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full border border-black/40"
                      style={{ backgroundColor: palette.primary }}
                    />
                    <span className="truncate">{tId}</span>
                  </button>
                )
              })}
        </div>
      </div>

      {/* Custom Hex Color Entry & Auto-Computed Colors */}
      <div className="pt-2 border-t border-[var(--theme-primary)]/20">
        <span className="block text-[11px] font-semibold mb-1.5 opacity-90">Custom Hex Color Entry</span>
        <div className="flex items-center gap-2 mb-2">
          <div className="relative flex items-center justify-center">
            <input
              type="color"
              value={pickerHex}
              onChange={(e) => onHexChange(e.target.value)}
              className="w-7 h-7 rounded border border-[var(--theme-primary)]/40 cursor-pointer bg-transparent p-0 overflow-hidden"
              aria-label="Color Picker"
            />
          </div>
          <input
            type="text"
            value={customHexInput}
            onChange={(e) => onHexChange(e.target.value)}
            placeholder="#2e6f70"
            maxLength={7}
            className="flex-1 px-2.5 py-1 rounded bg-[#131217] border border-[var(--theme-primary)]/40 text-[11px] font-mono text-[var(--theme-primary)] focus:outline-none focus:border-[var(--theme-primary)]"
            aria-label="Custom Hex Input"
          />
          {currentThemeId === 'custom' && (
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[var(--theme-primary)] text-[#1c1b22]">
              CUSTOM
            </span>
          )}
        </div>

        {/* Auto-Computed Affected Colors Display */}
        <div className="rounded bg-[#131217] border border-[var(--theme-primary)]/20 p-2 space-y-1.5">
          <div className="text-[10px] font-medium opacity-75 mb-1">Computed Palette:</div>
          {activeLandscapeTheme && (
            <div
              data-testid="angel-landscape-gradient-bar"
              className="h-2.5 w-full rounded border border-black/40 mb-1.5"
              style={{
                background: `linear-gradient(90deg, ${activeLandscapeTheme.colors.join(', ')})`,
              }}
            />
          )}
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-3 rounded-full border border-black/40 shadow-xs"
                style={{ backgroundColor: activePrimaryHex }}
              />
              <span className="opacity-80">Primary:</span>
            </div>
            <span className="font-mono">{activePrimaryHex}</span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-3 rounded-full border border-black/40 shadow-xs"
                style={{ backgroundColor: autoHighlightHex }}
              />
              <span className="opacity-80">Auto Highlight:</span>
            </div>
            <div className="flex items-center gap-1.5 font-mono">
              <span>{autoHighlightHex}</span>
              <span className="text-[9px] opacity-60">({contrastRatio}:1)</span>
            </div>
          </div>
        </div>

        {/* Lock Theme Toggle */}
        {onToggleThemeLock && (
          <TunerCheckbox
            label="Lock theme (prevent glitch mutations)"
            ariaLabel="Lock Theme"
            checked={isThemeLocked}
            onChange={onToggleThemeLock}
            className="flex items-center gap-2 cursor-pointer pt-2 text-[10px] opacity-80 hover:opacity-100"
          />
        )}
      </div>
    </>
  )
}
