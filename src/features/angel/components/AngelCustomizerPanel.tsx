import React, { useRef, useState } from 'react'
import {
  ACCESSORY_COLOR_PRESETS,
  AngelAvatarConfig,
  BOTTOM_COLOR_PRESETS,
  ColorPreset,
  FOOTWEAR_COLOR_PRESETS,
  HAIR_COLOR_PRESETS,
  TOP_COLOR_PRESETS,
  getItemsByCategory,
} from '@/features/angel/data/angelCatalog'
import {
  ANGEL_LANDSCAPE_THEME_IDS,
  ANGEL_LANDSCAPE_THEMES,
  DEFAULT_ANGEL_THEME_ID,
  type AngelThemeId,
} from '@/features/angel/data/angelTunerConfig'
import {
  CATEGORIES,
  TAB_FOCUS_MAP,
  type CustomizeTabCategory,
} from '@/features/angel/data/angelStudioTabs'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'
import { toggleAccessory } from '@/features/angel/data/angelConfig'
import { BodyCustomizerTab, ColorRow } from '@/features/angel/components/CustomizerControls'
import { CyberButton } from '@/components/CyberButton'

const COLLAPSED_HEIGHT_PX = 16
const FALLBACK_SHEET_HEIGHT_PX = 280
const DRAG_THRESHOLD_PX = 6
const SNAP_COLLAPSE_DELTA_PX = 40
const RAIL_ROW_STRIDE_PX = 40
const RAIL_TITLE_GAP_PX = 36
const DESKTOP_BOTTOM_MARGIN_PX = 24
const DESKTOP_TUNER_BOTTOM_RESERVE_PX = 76

type WardrobeSlotCategory = 'hair' | 'tops' | 'bottoms' | 'footwear'

const SLOT_CONFIG_KEYS: Record<
  WardrobeSlotCategory,
  {
    idKey: 'hairId' | 'topId' | 'bottomId' | 'footwearId'
    colorKey: 'hairColor' | 'topColor' | 'bottomColor' | 'footwearColor'
    palette: readonly ColorPreset[]
  }
> = {
  hair: { idKey: 'hairId', colorKey: 'hairColor', palette: HAIR_COLOR_PRESETS },
  tops: { idKey: 'topId', colorKey: 'topColor', palette: TOP_COLOR_PRESETS },
  bottoms: { idKey: 'bottomId', colorKey: 'bottomColor', palette: BOTTOM_COLOR_PRESETS },
  footwear: { idKey: 'footwearId', colorKey: 'footwearColor', palette: FOOTWEAR_COLOR_PRESETS },
}

function isWardrobeSlot(tab: CustomizeTabCategory): tab is WardrobeSlotCategory {
  return tab === 'hair' || tab === 'tops' || tab === 'bottoms' || tab === 'footwear'
}

const PANEL_OUTLINE_BTN_CLASS =
  '!border-[var(--angel-hud-border)] !text-[var(--angel-hud-text)] hover:!bg-[var(--angel-hud-hover-bg)] hover:!border-[var(--angel-hud-text)]/40'
const PANEL_SOLID_BTN_CLASS =
  '!border-[var(--angel-accent-border)] !bg-[var(--theme-primary)] !text-[#1c1b22]'

const WardrobeSlotTab: React.FC<{
  slot: WardrobeSlotCategory
  config: AngelAvatarConfig
  onUpdate: <K extends keyof AngelAvatarConfig>(key: K, val: AngelAvatarConfig[K]) => void
  onFocusRegion: (preset: CameraFocusPreset) => void
}> = ({ slot, config, onUpdate, onFocusRegion }) => {
  const { idKey, colorKey, palette } = SLOT_CONFIG_KEYS[slot]
  const selectedId = config[idKey]
  const items = getItemsByCategory(slot)

  return (
    <>
      <div className="grid grid-cols-2 gap-1.5">
        {items.map((item) => {
          const isActive = selectedId === item.id
          return (
            <CyberButton
              key={item.id}
              variant={isActive ? 'solid' : 'outline'}
              size="sm"
              data-testid={`item-${slot}-${item.id}`}
              onClick={() => {
                onUpdate(idKey, item.id)
                onFocusRegion(TAB_FOCUS_MAP[slot])
              }}
              className={`!justify-start truncate ${
                isActive ? PANEL_SOLID_BTN_CLASS : PANEL_OUTLINE_BTN_CLASS
              }`}
            >
              {item.label}
            </CyberButton>
          )
        })}
      </div>
      {selectedId !== 'none' && (
        <ColorRow
          label={`${slot} color`}
          value={config[colorKey]}
          palette={palette}
          onChange={(hex) => {
            onUpdate(colorKey, hex)
            onFocusRegion(TAB_FOCUS_MAP[slot])
          }}
        />
      )}
    </>
  )
}

const AccessoriesTab: React.FC<{
  config: AngelAvatarConfig
  onUpdate: <K extends keyof AngelAvatarConfig>(key: K, val: AngelAvatarConfig[K]) => void
  onFocusRegion: (preset: CameraFocusPreset) => void
}> = ({ config, onUpdate, onFocusRegion }) => (
  <>
    <div className="grid grid-cols-2 gap-1.5">
      {getItemsByCategory('accessories').map((item) => {
        const isSelected = config.accessoryIds.includes(item.id)
        return (
          <CyberButton
            key={item.id}
            variant={isSelected ? 'solid' : 'outline'}
            size="sm"
            data-testid={`item-accessories-${item.id}`}
            onClick={() => {
              updateAccessoryList(config, item.id, onUpdate)
              onFocusRegion('face')
            }}
            className={`!justify-start truncate ${
              isSelected ? PANEL_SOLID_BTN_CLASS : PANEL_OUTLINE_BTN_CLASS
            }`}
          >
            {item.label}
          </CyberButton>
        )
      })}
    </div>
    {config.accessoryIds.length > 0 && (
      <ColorRow
        label="accessory color"
        value={config.accessoryColor}
        palette={ACCESSORY_COLOR_PRESETS}
        onChange={(hex) => {
          onUpdate('accessoryColor', hex)
          onFocusRegion('face')
        }}
      />
    )}
  </>
)

function updateAccessoryList(
  config: AngelAvatarConfig,
  itemId: string,
  onUpdate: <K extends keyof AngelAvatarConfig>(key: K, val: AngelAvatarConfig[K]) => void
) {
  onUpdate('accessoryIds', toggleAccessory(config.accessoryIds, itemId))
}

const PaletteCustomizerTab: React.FC<{
  angelThemeId: AngelThemeId
  activeThemePrimaryHex: string
  onAngelThemeChange?: (id: AngelThemeId) => void
  onAngelCustomColorChange?: (hex: string) => void
}> = ({
  angelThemeId,
  activeThemePrimaryHex,
  onAngelThemeChange,
  onAngelCustomColorChange,
}) => (
  <>
    <div>
      <span className="block text-[11px] font-semibold opacity-90 mb-1.5">
        landscape palettes
      </span>
      <div className="grid grid-cols-2 gap-1.5">
        {ANGEL_LANDSCAPE_THEME_IDS.map((tId) => {
          const palette = ANGEL_LANDSCAPE_THEMES[tId]
          const isActive = angelThemeId === tId
          return (
            <CyberButton
              key={tId}
              variant={isActive ? 'solid' : 'outline'}
              size="sm"
              data-testid={`palette-theme-${tId}`}
              title={palette.name}
              aria-label={palette.name}
              onClick={() => onAngelThemeChange?.(tId)}
              className={`!justify-start gap-1.5 px-2.5 truncate ${
                isActive ? PANEL_SOLID_BTN_CLASS : PANEL_OUTLINE_BTN_CLASS
              }`}
            >
              <span
                className="inline-flex items-center -space-x-1 shrink-0"
                aria-hidden="true"
              >
                {palette.colors.map((hex) => (
                  <span
                    key={hex}
                    className="inline-block w-2.5 h-2.5 rounded-full border border-black/35"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span className="truncate">{palette.label}</span>
            </CyberButton>
          )
        })}
      </div>
    </div>

    <div className="pt-2 border-t border-[var(--angel-hud-divider,rgba(245,190,212,0.15))]">
      <div className="flex items-center justify-between mb-1.5 font-mono">
        <span className="text-[11px] font-semibold opacity-90">custom color</span>
        <span className="text-[10px] opacity-80">{activeThemePrimaryHex}</span>
      </div>
      <div className="flex items-center gap-2">
        <label className="relative w-7 h-7 rounded-full border border-[var(--angel-hud-border,rgba(245,190,212,0.4))] overflow-hidden cursor-pointer flex items-center justify-center shrink-0">
          <span
            className="w-full h-full block"
            style={{ backgroundColor: activeThemePrimaryHex }}
          />
          <input
            type="color"
            value={activeThemePrimaryHex}
            onChange={(e) => onAngelCustomColorChange?.(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
            aria-label="Custom landscape palette color"
          />
        </label>
        <span className="text-[10px] opacity-75">
          {angelThemeId === 'custom' ? 'custom active' : 'pick any base hex'}
        </span>
      </div>
    </div>
  </>
)

export interface AngelCustomizerPanelProps {
  activeTab: CustomizeTabCategory
  config: AngelAvatarConfig
  onChange: (next: AngelAvatarConfig) => void
  onFocusChange: (preset: CameraFocusPreset) => void
  angelThemeId?: AngelThemeId
  activeThemePrimaryHex?: string
  onAngelThemeChange?: (id: AngelThemeId) => void
  onAngelCustomColorChange?: (hex: string) => void
  isCollapsed?: boolean
  onToggleCollapsed?: () => void
  onSetCollapsed?: (collapsed: boolean) => void
  isPastelBackdrop?: boolean
  isTunerVisible?: boolean
  isBlurred?: boolean
}

export const AngelCustomizerPanel: React.FC<AngelCustomizerPanelProps> = ({
  activeTab,
  config,
  onChange,
  onFocusChange,
  angelThemeId = DEFAULT_ANGEL_THEME_ID,
  activeThemePrimaryHex = ANGEL_LANDSCAPE_THEMES[DEFAULT_ANGEL_THEME_ID].primary,
  onAngelThemeChange,
  onAngelCustomColorChange,
  isCollapsed = false,
  onToggleCollapsed,
  onSetCollapsed,
  isPastelBackdrop = true,
  isTunerVisible = false,
  isBlurred = false,
}) => {
  const panelRef = useRef<HTMLElement | null>(null)
  const dragStateRef = useRef<{
    pointerId: number
    startY: number
    startTranslate: number
    maxTranslate: number
    lastDy: number
    hasDragged: boolean
  } | null>(null)
  const suppressClickRef = useRef(false)
  const [dragTranslatePx, setDragTranslatePx] = useState<number | null>(null)

  const update = <K extends keyof AngelAvatarConfig>(key: K, val: AngelAvatarConfig[K]) => {
    onChange({ ...config, [key]: val })
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const measuredHeight = panelRef.current?.getBoundingClientRect().height ?? 0
    const sheetHeight =
      measuredHeight > COLLAPSED_HEIGHT_PX ? measuredHeight : FALLBACK_SHEET_HEIGHT_PX
    const maxTranslate = Math.max(0, sheetHeight - COLLAPSED_HEIGHT_PX)
    dragStateRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startTranslate: isCollapsed ? maxTranslate : 0,
      maxTranslate,
      lastDy: 0,
      hasDragged: false,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    const dy = e.clientY - drag.startY
    drag.lastDy = dy

    if (!drag.hasDragged && Math.abs(dy) < DRAG_THRESHOLD_PX) return
    drag.hasDragged = true

    const nextTranslate = Math.max(0, Math.min(drag.maxTranslate, drag.startTranslate + dy))
    setDragTranslatePx(nextTranslate)
  }

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragStateRef.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)

    if (!drag.hasDragged) {
      setDragTranslatePx(null)
      return
    }

    suppressClickRef.current = true
    const finalTranslate = Math.max(
      0,
      Math.min(drag.maxTranslate, drag.startTranslate + drag.lastDy)
    )

    let shouldCollapse = isCollapsed
    if (!isCollapsed && drag.lastDy > SNAP_COLLAPSE_DELTA_PX) {
      shouldCollapse = true
    } else if (isCollapsed && drag.lastDy < -SNAP_COLLAPSE_DELTA_PX) {
      shouldCollapse = false
    } else {
      shouldCollapse = finalTranslate > drag.maxTranslate * 0.45
    }

    setDragTranslatePx(null)
    onSetCollapsed?.(shouldCollapse)
  }

  const handleToggleClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    onToggleCollapsed?.()
  }

  const isDragging = dragTranslatePx !== null
  const activeTabIndex = Math.max(
    0,
    CATEGORIES.findIndex((cat) => cat.id === activeTab)
  )
  const activeCategory = CATEGORIES[activeTabIndex] ?? CATEGORIES[0]
  const ActiveIcon = activeCategory.Icon

  const baseRailTopPx = isPastelBackdrop ? 60 : 64
  const panelTopPx = baseRailTopPx + activeTabIndex * RAIL_ROW_STRIDE_PX + RAIL_TITLE_GAP_PX
  const desktopBottomReservePx = isTunerVisible
    ? DESKTOP_TUNER_BOTTOM_RESERVE_PX
    : DESKTOP_BOTTOM_MARGIN_PX
  const desktopRightClass = isPastelBackdrop ? 'md:right-[60px]' : 'md:right-16'
  const mobileMaxHeightClass = isTunerVisible
    ? 'max-h-[min(34dvh,calc(100dvh-26rem))]'
    : 'max-h-[min(36dvh,calc(100dvh-22.5rem))]'
  const mobileWrapperBottomClass = isTunerVisible ? 'bottom-14' : 'bottom-0'

  const transitionClass = isDragging
    ? 'transition-none'
    : 'transition-[transform,top,filter,opacity] duration-200 ease-out motion-reduce:transition-none'

  const desktopVisibilityClass = isCollapsed
    ? 'md:opacity-0 md:pointer-events-none md:-translate-y-1'
    : 'md:opacity-100 md:pointer-events-auto md:translate-y-0'

  const sheetTranslateValue = isDragging
    ? `${dragTranslatePx}px`
    : isCollapsed
    ? `calc(100% - ${COLLAPSED_HEIGHT_PX}px)`
    : '0px'

  const panelStyle = {
    '--sheet-ty': sheetTranslateValue,
    '--panel-top': `${panelTopPx}px`,
    '--panel-max-h': `calc(100dvh - ${panelTopPx + desktopBottomReservePx}px)`,
  } as React.CSSProperties

  return (
    <div
      data-testid="angel-customizer-wrapper"
      className={`fixed inset-x-0 ${mobileWrapperBottomClass} z-30 overflow-hidden pointer-events-none md:contents`}
    >
      <aside
        ref={panelRef}
        data-testid="angel-customizer-panel"
        data-collapsed={isCollapsed ? 'true' : undefined}
        data-blurred={isBlurred ? 'true' : undefined}
        style={panelStyle}
        className={`relative w-full h-auto ${mobileMaxHeightClass} translate-y-[var(--sheet-ty)] will-change-transform md:will-change-auto md:fixed md:inset-x-auto ${desktopRightClass} md:top-[var(--panel-top)] md:w-72 lg:w-80 md:h-auto md:max-h-[var(--panel-max-h)] z-30 flex flex-col bg-[var(--angel-hud-surface,rgba(19,18,23,0.75))] backdrop-blur-md border-t md:border border-[var(--angel-hud-border,rgba(245,190,212,0.3))] md:rounded-xl text-[var(--angel-hud-text,var(--theme-primary))] font-mono text-xs select-none overflow-hidden pointer-events-auto ${transitionClass} ${
          isBlurred
            ? '[filter:blur(6px)_brightness(0.65)] opacity-45 pointer-events-none'
            : `opacity-100 ${desktopVisibilityClass}`
        }`}
      >
        {/* Mobile Drag Handle (16px height on 4/8pt grid) */}
        <button
          type="button"
          data-testid="customizer-drag-handle"
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Expand customizer' : 'Collapse customizer'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onClick={handleToggleClick}
          className="md:hidden shrink-0 flex h-4 w-full items-center justify-center touch-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--angel-hud-active-ring,var(--theme-highlight))]"
        >
          <span
            aria-hidden="true"
            className="h-1 w-10 rounded-full bg-[var(--angel-hud-text,var(--theme-primary))]/40 transition-colors hover:bg-[var(--angel-hud-text,var(--theme-primary))]/70"
          />
        </button>

        {/* Mobile Sheet Title (icon + active customization name) */}
        <div
          data-testid="customizer-sheet-title"
          aria-hidden={isCollapsed && !isDragging ? 'true' : undefined}
          className="md:hidden shrink-0 flex items-center gap-1.5 px-4 pb-2 border-b border-[var(--angel-hud-divider,rgba(245,190,212,0.15))] font-bold tracking-wider lowercase text-[11px]"
        >
          <ActiveIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{activeCategory.label}</span>
        </div>

        {/* Active Tab Content */}
        <div
          aria-hidden={isCollapsed && !isDragging ? 'true' : undefined}
          className="flex-1 overflow-y-auto px-4 pb-3 pt-2 md:pt-3 space-y-3"
        >
          {activeTab === 'body' && (
            <BodyCustomizerTab
              config={config}
              onUpdate={update}
              onFocusRegion={onFocusChange}
            />
          )}
          {isWardrobeSlot(activeTab) && (
            <WardrobeSlotTab
              slot={activeTab}
              config={config}
              onUpdate={update}
              onFocusRegion={onFocusChange}
            />
          )}
          {activeTab === 'accessories' && (
            <AccessoriesTab
              config={config}
              onUpdate={update}
              onFocusRegion={onFocusChange}
            />
          )}
          {activeTab === 'theme' && (
            <PaletteCustomizerTab
              angelThemeId={angelThemeId}
              activeThemePrimaryHex={activeThemePrimaryHex}
              onAngelThemeChange={onAngelThemeChange}
              onAngelCustomColorChange={onAngelCustomColorChange}
            />
          )}
        </div>
      </aside>
    </div>
  )
}
