import React, { useState } from 'react'
import { useTheme, THEME_IDS, THEME_PALETTES } from '@/context/ThemeContext'
import { getContrastRatio, isValidHex, normalizeHex } from '@/utils/colorUtils'
import {
  CatalogCard,
  CatalogPillSelector,
  CatalogSection,
  CatalogSubLabel,
} from '@/pages/internal/CatalogShared'

const SURFACE_TOKENS = [
  { name: 'app base', hex: '#1c1b22', usage: 'body, pages, tuner drawer' },
  { name: 'chamber dark', hex: '#0c0b10', usage: 'gallery, terminal, badges' },
  { name: 'panel surface', hex: '#131217', usage: 'error card, angel drawer' },
  { name: 'hud surface', hex: '#14131a', usage: 'pills, theater/pov buttons' },
  { name: 'paused / live-ok', hex: '#10b981', usage: 'inspect dock, pause latch' },
  { name: 'danger / close', hex: '#ff0055', usage: 'error boundary, close hover' },
] as const

export const CatalogFoundationsSection: React.FC = () => {
  const { currentTheme, setTheme, setCustomColor, isThemeLocked, setIsThemeLocked } = useTheme()
  const [hexInput, setHexInput] = useState(currentTheme.primary)

  const contrast = getContrastRatio(currentTheme.highlight, '#1c1b22')
  const pickerHex = isValidHex(hexInput) ? normalizeHex(hexInput) ?? currentTheme.primary : currentTheme.primary

  const handleHexChange = (val: string) => {
    setHexInput(val)
    if (isValidHex(val)) {
      const normalized = normalizeHex(val)
      if (normalized) setCustomColor(normalized)
    }
  }

  const themePillOptions = THEME_IDS.flatMap((id) => {
    const palette = THEME_PALETTES[id]
    return palette ? [{ id, label: id, swatchColor: palette.primary, title: palette.name }] : []
  })

  return (
    <CatalogSection
      id="section-foundations"
      title="1. Foundations"
      subtitle="Theme presets, custom hex contrast engine, surface tokens, and typography scale."
    >
      <CatalogCard>
        <div className="space-y-3">
          <CatalogSubLabel>Theme Palettes</CatalogSubLabel>
          <CatalogPillSelector
            options={themePillOptions}
            activeId={currentTheme.id}
            onSelect={(id) => {
              setTheme(id)
              const palette = THEME_PALETTES[id]
              if (palette) setHexInput(palette.primary)
            }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-neutral-800 text-xs font-mono">
          <div>
            <span className="text-neutral-500 block mb-1">primary</span>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded-full border border-white/20"
                style={{ backgroundColor: currentTheme.primary }}
              />
              <span className="text-neutral-200">{currentTheme.primary}</span>
            </div>
          </div>
          <div>
            <span className="text-neutral-500 block mb-1">highlight (contrast {contrast}:1)</span>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3.5 w-3.5 rounded-full border border-white/20"
                style={{ backgroundColor: currentTheme.highlight }}
              />
              <span className="text-neutral-200">{currentTheme.highlight}</span>
            </div>
          </div>
          <div>
            <label className="text-neutral-500 block mb-1" htmlFor="catalog-hex-input">
              custom hex
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Catalog color picker"
                value={pickerHex}
                onChange={(e) => handleHexChange(e.target.value)}
                className="h-7 w-7 rounded border border-neutral-700 bg-transparent p-0 cursor-pointer"
              />
              <input
                id="catalog-hex-input"
                type="text"
                value={hexInput}
                onChange={(e) => handleHexChange(e.target.value)}
                maxLength={7}
                className="w-24 rounded border border-neutral-700 bg-[#141417] px-2 py-1 text-xs text-neutral-200"
              />
              {currentTheme.id === 'custom' && (
                <span className="rounded bg-[var(--theme-primary)] px-1.5 py-0.5 text-[9px] font-bold text-[#1c1b22]">
                  CUSTOM
                </span>
              )}
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 pt-1 font-mono text-[11px] text-neutral-300 cursor-pointer">
          <input
            type="checkbox"
            aria-label="Lock theme"
            checked={isThemeLocked}
            onChange={(e) => setIsThemeLocked(e.target.checked)}
            className="accent-[var(--theme-primary)]"
          />
          <span>Lock theme (prevent glitch mutations)</span>
        </label>

        <div className="pt-3 border-t border-neutral-800 space-y-3">
          <CatalogSubLabel>Surface & Semantic Tokens</CatalogSubLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
            {SURFACE_TOKENS.map((tok) => (
              <div
                key={tok.name}
                className="flex items-center gap-3 rounded border border-neutral-800 bg-[#141417] px-3 py-2"
              >
                <span
                  className="inline-block h-6 w-6 shrink-0 rounded border border-white/15"
                  style={{ backgroundColor: tok.hex }}
                />
                <div className="min-w-0">
                  <div className="text-neutral-200 truncate">{tok.name}</div>
                  <div className="text-[10px] text-neutral-500 truncate">
                    {tok.hex} · {tok.usage}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-800 space-y-3">
          <CatalogSubLabel>Typography</CatalogSubLabel>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-1">
              <span className="font-mono text-[10px] text-neutral-500 block">font-serif (Newsreader)</span>
              <p className="font-serif italic text-2xl text-[var(--theme-primary)] lowercase">
                welcome
              </p>
              <p className="font-serif italic text-base text-[var(--theme-highlight)] lowercase">
                zion national park
              </p>
            </div>
            <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-1 font-mono">
              <span className="text-[10px] text-neutral-500 block">font-mono (JetBrains Mono)</span>
              <p className="text-xs tracking-widest lowercase text-[var(--theme-primary)]">
                ← home · sound · gallery
              </p>
              <p className="text-[11px] font-bold tracking-wider uppercase text-neutral-200">
                SYSTEM TUNER
              </p>
              <p className="text-[10px] text-neutral-400">0123456789 · d: 6.02 · +25°</p>
            </div>
            <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-1 font-sans">
              <span className="font-mono text-[10px] text-neutral-500 block">font-sans (fallback)</span>
              <p className="text-sm text-neutral-200">UI Catalog Heading</p>
              <p className="text-xs text-neutral-400">Clean sans body copy for internal docs.</p>
            </div>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
