import React, { useState } from 'react'
import CameraIcon from '~icons/lucide/camera'
import CheckIcon from '~icons/lucide/check'
import DownloadIcon from '~icons/lucide/download'
import GlassesIcon from '~icons/lucide/glasses'
import PersonStandingIcon from '~icons/lucide/person-standing'
import RotateCcwIcon from '~icons/lucide/rotate-ccw'
import ScissorsIcon from '~icons/lucide/scissors'
import Share2Icon from '~icons/lucide/share-2'
import ShirtIcon from '~icons/lucide/shirt'
import ShuffleIcon from '~icons/lucide/shuffle'
import FaceIcon from '~icons/material-symbols/face'
import PantsIcon from '~icons/ph/pants'
import SneakerIcon from '~icons/ph/sneaker'
import {
  ACCESSORY_COLOR_PRESETS,
  AngelAvatarConfig,
  AngelCategory,
  BOTTOM_COLOR_PRESETS,
  ColorPreset,
  FOOTWEAR_COLOR_PRESETS,
  HAIR_COLOR_PRESETS,
  TOP_COLOR_PRESETS,
  getItemsByCategory,
} from '@/features/angel/data/angelCatalog'
import type { CameraFocusPreset } from '@/features/angel/scene/AngelStudioCanvas'
import { toggleAccessory } from '@/features/angel/data/angelConfig'
import { BodyCustomizerTab, ColorRow } from '@/features/angel/components/CustomizerControls'
import { CyberButton } from '@/components/CyberButton'

type CustomizeTabCategory = Exclude<AngelCategory, 'stage'>

const CATEGORIES: {
  id: CustomizeTabCategory
  label: string
  Icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
}[] = [
  { id: 'body', label: 'body', Icon: FaceIcon },
  { id: 'hair', label: 'hair', Icon: ScissorsIcon },
  { id: 'accessories', label: 'acc', Icon: GlassesIcon },
  { id: 'tops', label: 'tops', Icon: ShirtIcon },
  { id: 'bottoms', label: 'bottoms', Icon: PantsIcon },
  { id: 'footwear', label: 'shoes', Icon: SneakerIcon },
]

const TAB_FOCUS_MAP: Record<CustomizeTabCategory, CameraFocusPreset> = {
  body: 'full',
  hair: 'face',
  accessories: 'face',
  tops: 'torso',
  bottoms: 'bottoms',
  footwear: 'feet',
}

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
              className="!justify-start truncate"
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
            className="!justify-start truncate"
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

export interface AngelCustomizerPanelProps {
  config: AngelAvatarConfig
  onChange: (next: AngelAvatarConfig) => void
  onReset: () => void
  onRandomize: () => void
  onCopyLink: () => void
  onSavePng: () => void
  copiedLink: boolean
  focusPreset: CameraFocusPreset
  onFocusChange: (preset: CameraFocusPreset) => void
  isTurntableActive: boolean
  onToggleTurntable: () => void
  isTunerVisible?: boolean
  isBlurred?: boolean
}

export const AngelCustomizerPanel: React.FC<AngelCustomizerPanelProps> = ({
  config,
  onChange,
  onReset,
  onRandomize,
  onCopyLink,
  onSavePng,
  copiedLink,
  focusPreset,
  onFocusChange,
  isTurntableActive,
  onToggleTurntable,
  isTunerVisible = false,
  isBlurred = false,
}) => {
  const [activeTab, setActiveTab] = useState<CustomizeTabCategory>('body')

  const update = <K extends keyof AngelAvatarConfig>(key: K, val: AngelAvatarConfig[K]) => {
    onChange({ ...config, [key]: val })
  }

  return (
    <aside
      data-testid="angel-customizer-panel"
      data-blurred={isBlurred ? 'true' : undefined}
      className={`relative w-full h-[46dvh] shrink-0 md:fixed md:inset-x-auto md:right-6 md:top-14 md:w-80 md:h-auto z-30 flex flex-col bg-[#131217]/90 backdrop-blur-md border-t md:border border-[var(--theme-primary)]/30 md:rounded-xl text-[var(--theme-primary)] font-mono text-xs select-none transition-[filter,opacity] duration-300 ease-out motion-reduce:transition-none ${
        isTunerVisible ? 'pb-14 md:pb-0 md:bottom-[4.5rem]' : 'md:bottom-6'
      } ${
        isBlurred
          ? '[filter:blur(6px)_brightness(0.65)] opacity-45 pointer-events-none'
          : 'opacity-100'
      }`}
    >
      {/* Top View Controls */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--theme-primary)]/20">
        <span
          aria-label="view"
          className="inline-flex items-center gap-1.5 font-bold tracking-wider uppercase text-[11px]"
        >
          <CameraIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>view</span>
        </span>
        <div className="flex items-center gap-1.5">
          <CyberButton
            variant={focusPreset === 'full' ? 'solid' : 'outline'}
            size="sm"
            onClick={() => onFocusChange('full')}
            aria-label="Full body view"
            title="Full body view"
            className="!w-8 !px-0"
          >
            <PersonStandingIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </CyberButton>
          <CyberButton
            variant={isTurntableActive ? 'solid' : 'outline'}
            size="sm"
            onClick={onToggleTurntable}
          >
            {isTurntableActive ? 'spin on' : 'spin off'}
          </CyberButton>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="px-3.5 py-2.5 border-b border-[var(--theme-primary)]/20 space-y-2">
        <span className="block font-bold tracking-wider uppercase text-[11px]">customize</span>
        <div
          role="tablist"
          aria-label="Angel Builder Categories"
          className="flex flex-wrap justify-center gap-1.5"
        >
          {CATEGORIES.map((cat) => {
            const active = activeTab === cat.id
            const Icon = cat.Icon
            return (
              <CyberButton
                key={cat.id}
                variant={active ? 'solid' : 'outline'}
                size="sm"
                role="tab"
                aria-selected={active}
                data-testid={`tab-${cat.id}`}
                onClick={() => {
                  setActiveTab(cat.id)
                  onFocusChange(TAB_FOCUS_MAP[cat.id])
                }}
                className="gap-1.5 tracking-wider shrink-0"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{cat.label}</span>
              </CyberButton>
            )
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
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
      </div>

      {/* Bottom Action Bar (2x2 grid so icons + labels fit comfortably) */}
      <div className="grid grid-cols-2 gap-1.5 px-3 py-2.5 border-t border-[var(--theme-primary)]/20">
        <CyberButton variant="outline" size="sm" onClick={onRandomize} className="gap-1.5">
          <ShuffleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>random</span>
        </CyberButton>
        <CyberButton variant="outline" size="sm" onClick={onReset} className="gap-1.5">
          <RotateCcwIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>reset</span>
        </CyberButton>
        <CyberButton variant="outline" size="sm" onClick={onCopyLink} className="gap-1.5">
          {copiedLink ? (
            <CheckIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <Share2Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{copiedLink ? 'copied!' : 'share'}</span>
        </CyberButton>
        <CyberButton variant="solid" size="sm" onClick={onSavePng} className="gap-1.5">
          <DownloadIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>save png</span>
        </CyberButton>
      </div>
    </aside>
  )
}
