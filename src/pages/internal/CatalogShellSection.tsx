import React, { useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { CatalogCard, CatalogSection, CatalogSubLabel } from '@/pages/internal/CatalogShared'

const TERMINAL_COMMANDS = [
  { cmd: 'tuner / tuner toggle', desc: 'Toggle bottom-right System Tuner HUD visibility' },
  { cmd: 'tuner enable / tuner on', desc: 'Force enable System Tuner HUD' },
  { cmd: 'tuner disable / tuner off', desc: 'Force disable System Tuner HUD' },
  { cmd: 'ui-catalog', desc: 'Navigate to internal /ui-catalog route' },
] as const

export const CatalogShellSection: React.FC = () => {
  const [terminalReplayKey, setTerminalReplayKey] = useState(0)
  const [specimenMuted, setSpecimenMuted] = useState(false)

  return (
    <CatalogSection
      id="section-shell"
      title="3. Global Shell & Terminal"
      subtitle="Global chrome mounted across routes, CyberTerminalLine commands, error recovery, and minimal shell routes."
    >
      <CatalogCard className="space-y-6 font-mono text-xs">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <CatalogSubLabel>CyberTerminalLine Specimens & Commands</CatalogSubLabel>
            <button
              type="button"
              onClick={() => setTerminalReplayKey((k) => k + 1)}
              className="rounded border border-neutral-700 px-2.5 py-1 text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
            >
              Replay .terminal-enter
            </button>
          </div>
          <div key={terminalReplayKey} className="space-y-2">
            <div className="flex items-center justify-between px-3.5 py-2 rounded-lg border border-[var(--theme-primary)]/40 bg-[#0c0b10]/95 text-[var(--theme-primary)] shadow-2xl terminal-enter">
              <div className="flex items-center gap-2 terminal-content-enter">
                <span className="text-[var(--theme-highlight)] font-bold">&gt;</span>
                <span className="tracking-wide">
                  ui-cat
                  <span className="inline-block w-2 text-[var(--theme-highlight)] animate-pulse">
                    █
                  </span>
                </span>
              </div>
              <span className="text-[10px] text-[var(--theme-primary)]/40 tracking-widest hidden sm:inline terminal-content-enter">
                [esc to close]
              </span>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2 rounded-lg border border-[var(--theme-primary)]/40 bg-[#0c0b10]/95 text-[var(--theme-primary)]">
              <div className="flex items-center gap-2">
                <span className="text-[var(--theme-highlight)] font-bold">&gt;</span>
                <span className="text-[var(--theme-highlight)] tracking-wider font-semibold">
                  [tuner enabled]
                </span>
              </div>
              <span className="text-[10px] text-[var(--theme-primary)]/40 tracking-widest hidden sm:inline">
                [esc to close]
              </span>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-neutral-300">
            {TERMINAL_COMMANDS.map((entry) => (
              <li key={entry.cmd} className="rounded border border-neutral-800 bg-[#141417] px-3 py-2">
                <span className="text-[var(--theme-primary)] block">{entry.cmd}</span>
                <span className="text-[10px] text-neutral-500">{entry.desc}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
            <CatalogSubLabel>SoundToggle (global top-right)</CatalogSubLabel>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                aria-label="Toggle SoundToggle specimen state"
                onClick={() => setSpecimenMuted((m) => !m)}
                className="flex items-center gap-1.5 font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
              >
                {specimenMuted ? (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{specimenMuted ? 'muted' : 'sound'}</span>
              </button>
              <span className="text-[10px] text-neutral-500">
                click to toggle preview · live global toggle sits top-right
              </span>
            </div>
          </div>

          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
            <CatalogSubLabel>ReturnHomeButton Variants</CatalogSubLabel>
            <div className="flex flex-wrap items-center gap-5">
              <span
                aria-label="Default cyber return home specimen"
                className="font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors"
              >
                ← home
              </span>
              <span
                aria-label="Neutral internal return home specimen"
                className="font-mono text-xs text-neutral-400 hover:text-neutral-100 transition-colors"
              >
                ← home
              </span>
              <span className="text-[10px] text-neutral-500">
                cyber (pages) · neutral (/ui-catalog)
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-[#ff0055]/40 bg-[#131217] p-4 space-y-2">
            <span className="text-[10px] uppercase tracking-widest block font-bold text-[#ff0055]">
              ⚠️ Diagnostic Recovery Error
            </span>
            <p className="text-[10px] text-[var(--theme-primary)]/80">
              RootErrorBoundary fallback card (App.tsx).
            </p>
            <span className="inline-block px-2.5 py-1 rounded border border-[#ff0055]/50 text-[10px] font-semibold text-[#ff0055]">
              ↺ Reload Application
            </span>
          </div>

          <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 flex flex-col items-center justify-center gap-2">
            <CatalogSubLabel>AngelPage Suspense</CatalogSubLabel>
            <span className="font-mono text-xs tracking-widest lowercase text-[var(--theme-primary)]">
              loading angel builder...
            </span>
          </div>

          <div className="rounded border border-neutral-800 bg-[#1c1b22] p-4 flex flex-col items-center justify-center gap-2">
            <CatalogSubLabel>MorePage (/more)</CatalogSubLabel>
            <span className="font-mono text-sm tracking-widest lowercase text-[var(--theme-primary)]">
              more
            </span>
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
