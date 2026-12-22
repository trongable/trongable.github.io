import React, { useState } from 'react'
import { CatalogCard, CatalogSection, CatalogSubLabel } from '@/pages/internal/CatalogShared'

export const CatalogAnimationsSection: React.FC = () => {
  const [glitchTextKey, setGlitchTextKey] = useState(0)
  const [shearActive, setShearActive] = useState(false)
  const [scanlineKey, setScanlineKey] = useState(0)

  const [terminalOrigin, setTerminalOrigin] = useState<'bottom' | 'top'>('bottom')
  const [terminalExiting, setTerminalExiting] = useState(false)
  const [terminalKey, setTerminalKey] = useState(0)

  const [slideState, setSlideState] = useState<'in' | 'out'>('in')
  const [slideKey, setSlideKey] = useState(0)

  const [vignetteExiting, setVignetteExiting] = useState(false)
  const [vignetteKey, setVignetteKey] = useState(0)

  return (
    <CatalogSection id="section-animations" title="5. Animations">
      <CatalogCard className="space-y-6 font-mono text-xs">
        <div className="space-y-3">
          <CatalogSubLabel>Glitch Keyframes</CatalogSubLabel>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded border border-neutral-800 bg-[#141417] p-3 flex flex-col justify-between gap-2">
              <span
                key={glitchTextKey}
                className={`text-sm text-[var(--theme-primary)] ${
                  glitchTextKey > 0 ? 'glitch-active' : ''
                }`}
              >
                .glitch-active
              </span>
              <button
                type="button"
                onClick={() => setGlitchTextKey((k) => k + 1)}
                className="self-start rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                Play slice
              </button>
            </div>

            <div className="rounded border border-neutral-800 bg-[#141417] p-3 flex flex-col justify-between gap-2">
              <span
                className={`text-sm text-[var(--theme-highlight)] inline-block ${
                  shearActive ? 'glitch-shear-active' : ''
                }`}
              >
                .glitch-shear-active
              </span>
              <button
                type="button"
                onClick={() => setShearActive((a) => !a)}
                className="self-start rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                {shearActive ? 'Stop shear' : 'Toggle shear'}
              </button>
            </div>

            <div className="relative overflow-hidden rounded border border-neutral-800 bg-[#141417] p-3 flex flex-col justify-between gap-2">
              {scanlineKey > 0 && <div key={scanlineKey} className="glitch-scanline" />}
              <span className="text-sm text-neutral-300">.glitch-scanline</span>
              <button
                type="button"
                onClick={() => setScanlineKey((k) => k + 1)}
                className="self-start rounded border border-neutral-700 px-2 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                Play scanline
              </button>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CatalogSubLabel>Unified .terminal-enter / .terminal-exit</CatalogSubLabel>
            <div className="flex flex-wrap gap-1.5 text-[10px]">
              <button
                type="button"
                onClick={() => {
                  setTerminalOrigin((o) => (o === 'bottom' ? 'top' : 'bottom'))
                  setTerminalKey((k) => k + 1)
                }}
                className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                origin: {terminalOrigin}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTerminalExiting(false)
                  setTerminalKey((k) => k + 1)
                }}
                className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                Play enter
              </button>
              <button
                type="button"
                onClick={() => {
                  setTerminalExiting(true)
                  setTerminalKey((k) => k + 1)
                }}
                className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
              >
                Play exit
              </button>
            </div>
          </div>

          <div className="h-16 rounded border border-neutral-800 bg-[#141417] px-4 flex items-center justify-center overflow-hidden">
            <div
              key={terminalKey}
              className={`w-full max-w-md flex items-center justify-between px-3.5 py-2 rounded-lg border border-[var(--theme-primary)]/40 bg-[#0c0b10]/95 text-[var(--theme-primary)] ${
                terminalOrigin === 'top' ? 'origin-top' : 'origin-bottom'
              } ${terminalExiting ? 'terminal-exit' : 'terminal-enter'}`}
            >
              <span className={terminalExiting ? 'terminal-content-exit' : 'terminal-content-enter'}>
                {terminalOrigin === 'top' ? 'bullet time' : '> ui-catalog'}
              </span>
              <span
                className={`text-[10px] text-[var(--theme-primary)]/40 ${
                  terminalExiting ? 'terminal-content-exit' : 'terminal-content-enter'
                }`}
              >
                {terminalExiting ? 'terminal-exit' : 'terminal-enter'}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <CatalogSubLabel>.theater-slide-in / -out</CatalogSubLabel>
              <div className="flex gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    setSlideState('in')
                    setSlideKey((k) => k + 1)
                  }}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  Slide in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSlideState('out')
                    setSlideKey((k) => k + 1)
                  }}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  Slide out
                </button>
              </div>
            </div>
            <div className="h-16 flex items-center justify-center overflow-hidden rounded border border-neutral-800/70 bg-[#0c0b10]">
              <div
                key={slideKey}
                style={
                  {
                    '--theater-from-x': slideState === 'in' ? '140px' : '0px',
                    '--theater-to-x': '-140px',
                  } as React.CSSProperties
                }
                className={`px-4 py-1.5 rounded border border-[var(--theme-primary)]/40 bg-[#14131a] text-[var(--theme-primary)] text-[11px] ${
                  slideState === 'in' ? 'theater-slide-in' : 'theater-slide-out'
                }`}
              >
                {slideState === 'in' ? 'theater-slide-in' : 'theater-slide-out'}
              </div>
            </div>
          </div>

          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <CatalogSubLabel>.bullet-vignette-enter / -exit</CatalogSubLabel>
              <div className="flex gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    setVignetteExiting(false)
                    setVignetteKey((k) => k + 1)
                  }}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  Enter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVignetteExiting(true)
                    setVignetteKey((k) => k + 1)
                  }}
                  className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>
            <div className="relative h-16 overflow-hidden rounded border border-neutral-800/70 bg-[#1c1b22] flex items-center justify-center">
              <span className="text-[10px] text-neutral-400">
                {vignetteExiting ? 'bullet-vignette-exit' : 'bullet-vignette-enter'}
              </span>
              <div
                key={vignetteKey}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bullet-vignette ${
                  vignetteExiting ? 'bullet-vignette-exit' : 'bullet-vignette-enter'
                }`}
              />
            </div>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
