import React, { useEffect, useRef, useState } from 'react'
import CheckIcon from '~icons/lucide/check'
import DownloadIcon from '~icons/lucide/download'
import PersonStandingIcon from '~icons/lucide/person-standing'
import Rotate3dIcon from '~icons/lucide/rotate-3d'
import Share2Icon from '~icons/lucide/share-2'
import ShuffleIcon from '~icons/lucide/shuffle'
import TrashIcon from '~icons/lucide/trash'
import { CyberButton } from '@/components/CyberButton'
import {
  CATEGORIES,
  type CustomizeTabCategory,
} from '@/features/angel/data/angelStudioTabs'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'

export interface AngelHudSidebarsProps {
  activeTab: CustomizeTabCategory
  isSheetCollapsed?: boolean
  onSelectTab: (tab: CustomizeTabCategory) => void
  focusPreset: CameraFocusPreset
  onFocusChange: (preset: CameraFocusPreset) => void
  isTurntableActive: boolean
  onToggleTurntable: () => void
  onRandomize: () => void
  onReset: () => void
  onCopyLink: () => void
  onSavePng: () => void
  copiedLink: boolean
  isPastelBackdrop?: boolean
  isBlurred?: boolean
}

const BLUR_TRANSITION_CLASS =
  'transition-[filter,opacity] duration-300 ease-out motion-reduce:transition-none'
const RESET_CONFIRM_TIMEOUT_MS = 3000

const HUD_RAIL_BTN_CLASS =
  '!border-[var(--angel-hud-border)] !bg-[var(--angel-hud-bg)] !text-[var(--angel-hud-text)] hover:!bg-[var(--angel-hud-hover-bg)] hover:!text-[var(--angel-hud-text)] backdrop-blur-md'
const ACCENT_RAIL_BTN_CLASS =
  '!border-[var(--angel-accent-border)] !bg-[var(--theme-primary)] !text-[#1c1b22] hover:!opacity-90'
const TITLE_BAR_BTN_CLASS =
  '!border !border-[var(--angel-title-border)] !bg-[var(--angel-title-bg)] !text-[var(--angel-title-text)] backdrop-blur-md hover:!bg-[var(--angel-title-bg)]'

/**
 * Unified left (View + Studio Actions) and right (Customize categories with animated
 * active label expansion) vertical HUD sidebars for the `/angel` builder.
 */
export const AngelHudSidebars: React.FC<AngelHudSidebarsProps> = ({
  activeTab,
  isSheetCollapsed = false,
  onSelectTab,
  focusPreset,
  onFocusChange,
  isTurntableActive,
  onToggleTurntable,
  onRandomize,
  onReset,
  onCopyLink,
  onSavePng,
  copiedLink,
  isPastelBackdrop = true,
  isBlurred = false,
}) => {
  const [isConfirmingReset, setIsConfirmingReset] = useState(false)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    }
  }, [])

  const disarmReset = () => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current)
      resetTimerRef.current = null
    }
    setIsConfirmingReset(false)
  }

  useEffect(() => {
    if (!isConfirmingReset) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') disarmReset()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isConfirmingReset])

  const handleResetClick = () => {
    if (!isConfirmingReset) {
      setIsConfirmingReset(true)
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
      resetTimerRef.current = setTimeout(() => {
        resetTimerRef.current = null
        setIsConfirmingReset(false)
      }, RESET_CONFIRM_TIMEOUT_MS)
      return
    }
    disarmReset()
    onReset()
  }

  const blurClass = isBlurred
    ? '[filter:blur(6px)_brightness(0.65)] opacity-45 pointer-events-none'
    : 'opacity-100'

  const topClass = isPastelBackdrop ? 'top-[60px]' : 'top-16'
  const leftEdgeClass = isPastelBackdrop ? 'left-5' : 'left-6'
  const rightEdgeClass = isPastelBackdrop ? 'right-5' : 'right-6'

  return (
    <>
      {/* Left Vertical Rail: View Controls + Studio Actions (icons only) */}
      <nav
        aria-label="Angel view and actions"
        data-testid="angel-left-sidebar"
        data-blurred={isBlurred ? 'true' : undefined}
        className={`fixed ${topClass} ${leftEdgeClass} z-40 flex flex-col items-start gap-2 select-none ${BLUR_TRANSITION_CLASS} ${blurClass}`}
      >
        <CyberButton
          variant={focusPreset === 'full' ? 'solid' : 'hud'}
          size="sm"
          onClick={() => onFocusChange('full')}
          aria-label="Full body view"
          title="Full body view"
          className={`!w-8 !h-8 !px-0 rounded-full ${
            focusPreset === 'full' ? ACCENT_RAIL_BTN_CLASS : HUD_RAIL_BTN_CLASS
          }`}
        >
          <PersonStandingIcon className="w-4 h-4" aria-hidden="true" />
        </CyberButton>

        <CyberButton
          variant={isTurntableActive ? 'solid' : 'hud'}
          size="sm"
          onClick={onToggleTurntable}
          aria-label={isTurntableActive ? 'spin on' : 'spin off'}
          aria-pressed={isTurntableActive}
          title={isTurntableActive ? 'Turn off turntable spin' : 'Turn on turntable spin'}
          className={`!w-8 !h-8 !px-0 rounded-full ${
            isTurntableActive ? ACCENT_RAIL_BTN_CLASS : HUD_RAIL_BTN_CLASS
          }`}
        >
          <Rotate3dIcon className="w-4 h-4" aria-hidden="true" />
        </CyberButton>

        <div
          aria-hidden="true"
          className="w-5 h-px my-0.5 ml-1.5 bg-[var(--angel-hud-divider)]"
        />

        <CyberButton
          variant="hud"
          size="sm"
          onClick={onRandomize}
          aria-label="random"
          title="Randomize angel"
          className={`!w-8 !h-8 !px-0 rounded-full ${HUD_RAIL_BTN_CLASS}`}
        >
          <ShuffleIcon className="w-3.5 h-3.5" aria-hidden="true" />
        </CyberButton>

        <CyberButton
          variant="hud"
          size="sm"
          onClick={handleResetClick}
          aria-label={isConfirmingReset ? 'confirm reset' : 'reset'}
          title={isConfirmingReset ? 'Click again to confirm reset' : 'Reset angel'}
          data-confirming={isConfirmingReset ? 'true' : undefined}
          className={`h-8 min-w-8 rounded-full justify-start overflow-hidden transition-[width,background-color,color,border-color,padding] duration-200 ease-out motion-reduce:transition-none ${
            isConfirmingReset
              ? '!px-2.5 !border-[#ff4d7d]/70 !bg-[#ff0055]/25 !text-[#ffd1df] backdrop-blur-md hover:!bg-[#ff0055]/35'
              : `!px-2 w-8 ${HUD_RAIL_BTN_CLASS}`
          }`}
        >
          <TrashIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span
            className={`inline-grid transition-[grid-template-columns,opacity,margin] duration-200 ease-out motion-reduce:transition-none ${
              isConfirmingReset
                ? 'grid-cols-[1fr] opacity-100 ml-1.5'
                : 'grid-cols-[0fr] opacity-0 ml-0'
            }`}
          >
            <span className="overflow-hidden whitespace-nowrap tracking-wider font-semibold">
              reset?
            </span>
          </span>
        </CyberButton>

        <CyberButton
          variant="hud"
          size="sm"
          onClick={onCopyLink}
          aria-label={copiedLink ? 'copied!' : 'share'}
          title={copiedLink ? 'Link copied!' : 'Copy share link'}
          className={`!w-8 !h-8 !px-0 rounded-full ${HUD_RAIL_BTN_CLASS}`}
        >
          {copiedLink ? (
            <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Share2Icon className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </CyberButton>

        <CyberButton
          variant="solid"
          size="sm"
          onClick={onSavePng}
          aria-label="save png"
          title="Save PNG"
          className={`!w-8 !h-8 !px-0 rounded-full ${ACCENT_RAIL_BTN_CLASS}`}
        >
          <DownloadIcon className="w-3.5 h-3.5" aria-hidden="true" />
        </CyberButton>
      </nav>

      {/* Right Vertical Rail: Customize Category Tabs (icon-only except active expands with label) */}
      <div
        role="tablist"
        aria-label="Angel Builder Categories"
        data-testid="angel-right-sidebar"
        data-blurred={isBlurred ? 'true' : undefined}
        className={`fixed ${topClass} ${rightEdgeClass} z-40 flex flex-col items-end gap-2 select-none pointer-events-none ${BLUR_TRANSITION_CLASS} ${blurClass}`}
      >
        {CATEGORIES.map((cat) => {
          const active = activeTab === cat.id
          const isExpanded = active && !isSheetCollapsed
          const Icon = cat.Icon
          return (
            <CyberButton
              key={cat.id}
              variant="hud"
              size="sm"
              role="tab"
              aria-selected={active}
              aria-expanded={isExpanded}
              aria-label={cat.label}
              title={cat.label}
              data-testid={`tab-${cat.id}`}
              onClick={() => onSelectTab(cat.id)}
              className={`h-8 min-w-8 rounded-full justify-end overflow-hidden transition-[width,background-color,color,border-color,padding] duration-200 ease-out motion-reduce:transition-none ${
                isBlurred ? 'pointer-events-none' : 'pointer-events-auto'
              } ${
                isExpanded
                  ? `!px-2.5 md:!pl-4 md:!pr-[9px] md:w-[20.5rem] lg:w-[22.5rem] md:justify-between ${TITLE_BAR_BTN_CLASS}`
                  : `!px-2 w-8 ${HUD_RAIL_BTN_CLASS}`
              }`}
            >
              <span
                className={`inline-grid transition-[grid-template-columns,opacity,margin] duration-200 ease-out motion-reduce:transition-none ${
                  isExpanded
                    ? 'grid-cols-[1fr] opacity-100 mr-1.5 md:mr-2'
                    : 'grid-cols-[0fr] opacity-0 mr-0'
                }`}
              >
                <span className="overflow-hidden whitespace-nowrap tracking-wider font-semibold md:font-bold">
                  {cat.label}
                </span>
              </span>
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </CyberButton>
          )
        })}
      </div>
    </>
  )
}
