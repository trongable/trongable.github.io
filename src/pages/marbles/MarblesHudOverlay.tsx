import React, { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useTuner } from '@/features/tuner/TunerContext'

const BULLET_TIME_EXIT_MS = 340

export interface MarblesHudOverlayProps {
  isPovActive: boolean
  isBulletTime: boolean
  isMachinimaMode: boolean
  onCyclePovMarble: (delta: -1 | 1) => void
  onEnterMachinima: () => void
}

/**
 * Bullet Time vignette/badge and 3rd-person POV HUD controls for `MarblesPage`.
 */
export const MarblesHudOverlay: React.FC<MarblesHudOverlayProps> = ({
  isPovActive,
  isBulletTime,
  isMachinimaMode,
  onCyclePovMarble,
  onEnterMachinima,
}) => {
  const { isTunerVisible, isTerminalOpen } = useTuner()
  const [renderBulletTime, setRenderBulletTime] = useState(isBulletTime && isPovActive)
  const [isBulletTimeExiting, setIsBulletTimeExiting] = useState(false)

  useEffect(() => {
    if (!isPovActive) {
      setRenderBulletTime(false)
      setIsBulletTimeExiting(false)
      return
    }

    if (isBulletTime) {
      setRenderBulletTime(true)
      setIsBulletTimeExiting(false)
      return
    }

    if (!renderBulletTime) return

    setIsBulletTimeExiting(true)
    const timer = setTimeout(() => {
      setRenderBulletTime(false)
      setIsBulletTimeExiting(false)
    }, BULLET_TIME_EXIT_MS)
    return () => clearTimeout(timer)
  }, [isBulletTime, isPovActive, renderBulletTime])

  if (!isPovActive) return null

  const bottomOffsetClass = isTunerVisible
    ? isTerminalOpen
      ? 'bottom-28 sm:bottom-[116px]'
      : 'bottom-16 sm:bottom-[68px]'
    : 'bottom-5 sm:bottom-6'

  const navButtonClass =
    'flex items-center justify-center px-3 py-1.5 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md'

  return (
    <>
      {renderBulletTime && (
        <>
          <div
            aria-hidden="true"
            data-testid="marbles-bullet-time-vignette"
            data-state={isBulletTimeExiting ? 'exiting' : 'entering'}
            className={`pointer-events-none fixed inset-0 z-30 bullet-vignette ${
              isBulletTimeExiting ? 'bullet-vignette-exit' : 'bullet-vignette-enter'
            }`}
          />
          {!isMachinimaMode && (
            <div className="pointer-events-none fixed top-6 left-1/2 -translate-x-1/2 z-40">
              <div
                data-testid="marbles-bullet-time-badge"
                data-state={isBulletTimeExiting ? 'exiting' : 'entering'}
                className={`w-fit px-4 py-2 rounded-lg border border-[var(--theme-primary)]/40 bg-[#0c0b10]/95 backdrop-blur-md font-mono text-xs text-[var(--theme-highlight)] tracking-widest lowercase text-center shadow-2xl whitespace-nowrap ${
                  isBulletTimeExiting ? 'bullet-title-exit' : 'bullet-title-enter'
                }`}
              >
                <span className={isBulletTimeExiting ? undefined : 'terminal-content-enter'}>
                  bullet time
                </span>
              </div>
            </div>
          )}
        </>
      )}

      {!isMachinimaMode && (
        <div
          data-testid="marbles-pov-hud"
          className={`pointer-events-none fixed inset-x-4 sm:inset-x-6 ${bottomOffsetClass} z-40 flex items-center justify-between font-mono text-[11px] sm:text-xs tracking-wider sm:tracking-widest lowercase text-[var(--theme-primary)] whitespace-nowrap transition-[bottom] duration-200 motion-reduce:transition-none`}
        >
          <button
            type="button"
            onClick={() => onCyclePovMarble(-1)}
            aria-label="Previous marble POV"
            className={`pointer-events-auto ${navButtonClass}`}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onEnterMachinima}
            aria-label="Enter machinima mode"
            className="pointer-events-auto px-3 py-1.5 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 hover:bg-[var(--theme-primary)]/15 hover:border-[var(--theme-highlight)] hover:text-[var(--theme-highlight)] transition-colors cursor-pointer backdrop-blur-md"
          >
            machinima
          </button>

          <button
            type="button"
            onClick={() => onCyclePovMarble(1)}
            aria-label="Next marble POV"
            className={`pointer-events-auto ${navButtonClass}`}
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  )
}
