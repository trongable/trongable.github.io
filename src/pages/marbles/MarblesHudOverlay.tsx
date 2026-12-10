import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface MarblesHudOverlayProps {
  isPovActive: boolean
  isBulletTime: boolean
  isMachinimaMode: boolean
  focusedMarbleId?: string
  onCyclePovMarble: (delta: -1 | 1) => void
  onEnterMachinima: () => void
  onExitPov: () => void
}

/**
 * Bullet Time vignette/badge and 3rd-person POV HUD controls for `MarblesPage`.
 */
export const MarblesHudOverlay: React.FC<MarblesHudOverlayProps> = ({
  isPovActive,
  isBulletTime,
  isMachinimaMode,
  focusedMarbleId,
  onCyclePovMarble,
  onEnterMachinima,
  onExitPov,
}) => {
  if (!isPovActive || isMachinimaMode) return null

  return (
    <>
      {isBulletTime && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-30 border border-[var(--theme-highlight)]/25 shadow-[inset_0_0_72px_rgba(0,0,0,0.45)]"
          />
          <div
            data-testid="marbles-bullet-time-badge"
            className="pointer-events-none fixed top-6 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded border border-[var(--theme-highlight)]/65 bg-[#14131a]/85 text-[var(--theme-highlight)] font-mono text-[11px] sm:text-xs tracking-widest lowercase backdrop-blur-md whitespace-nowrap"
          >
            bullet time
          </div>
        </>
      )}

      <div
        data-testid="marbles-pov-hud"
        className="fixed bottom-5 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-auto z-40 flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2.5 font-mono text-[11px] sm:text-xs tracking-wider sm:tracking-widest lowercase text-[var(--theme-primary)] whitespace-nowrap"
      >
        <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 backdrop-blur-md">
          <button
            type="button"
            onClick={() => onCyclePovMarble(-1)}
            aria-label="Previous marble POV"
            className="p-0.5 rounded hover:bg-[var(--theme-primary)]/15 hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <span className="px-1">pov · {focusedMarbleId ?? 'marble'}</span>
          <button
            type="button"
            onClick={() => onCyclePovMarble(1)}
            aria-label="Next marble POV"
            className="p-0.5 rounded hover:bg-[var(--theme-primary)]/15 hover:text-[var(--theme-highlight)] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onEnterMachinima}
            aria-label="Enter machinima mode"
            className="px-2 sm:px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md"
          >
            machinima
          </button>
          <button
            type="button"
            onClick={onExitPov}
            aria-label="Exit 3rd person POV"
            className="px-2 sm:px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md"
          >
            exit pov
          </button>
        </div>
      </div>
    </>
  )
}
