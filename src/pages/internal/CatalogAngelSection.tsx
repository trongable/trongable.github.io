import React, { useEffect, useRef, useState } from 'react'
import { useAngelContainer } from '@/features/angel/AngelContainerContext'
import { ANGEL_CONTAINER_STYLES } from '@/features/angel/angelContainerMeta'
import {
  AngelAvatarConfig,
  DEFAULT_ANGEL_CONFIG,
} from '@/features/angel/angelCatalog'
import { randomizeAngelConfig } from '@/features/angel/angelConfig'
import type { CameraFocusPreset } from '@/features/angel/AngelStudioCanvas'
import { AngelCustomizerPanel } from '@/features/angel/AngelCustomizerPanel'
import {
  CatalogCard,
  CatalogPillSelector,
  CatalogSection,
  CatalogSubLabel,
} from '@/pages/internal/CatalogShared'

export const CatalogAngelSection: React.FC = () => {
  const { containerStyle, setContainerStyle } = useAngelContainer()
  const [config, setConfig] = useState<AngelAvatarConfig>(DEFAULT_ANGEL_CONFIG)
  const [focusPreset, setFocusPreset] = useState<CameraFocusPreset>('full')
  const [isTurntableActive, setIsTurntableActive] = useState(true)
  const [copiedLink, setCopiedLink] = useState(false)
  const [lastAction, setLastAction] = useState('none')
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const activeContainerMeta =
    ANGEL_CONTAINER_STYLES.find((st) => st.id === containerStyle) ?? ANGEL_CONTAINER_STYLES[0]

  return (
    <CatalogSection
      id="section-angel"
      title="9. Angel Builder (/angel)"
      subtitle="Shared Angel 3D container metadata plus live AngelCustomizerPanel (body, wardrobe, accessories, stage, actions)."
    >
      <CatalogCard className="space-y-5">
        <div className="space-y-2.5 font-mono text-xs">
          <CatalogSubLabel>ANGEL_CONTAINER_STYLES (shared with Home badge)</CatalogSubLabel>
          <CatalogPillSelector
            options={ANGEL_CONTAINER_STYLES}
            activeId={containerStyle}
            onSelect={(id) => {
              setContainerStyle(id)
              setConfig((prev) => ({ ...prev, containerStyle: id }))
            }}
            className="flex flex-wrap gap-1.5 text-[11px]"
            buttonPadding="px-2.5 py-1"
          />
          <p className="text-[11px] text-neutral-400">
            <span className="text-[var(--theme-primary)]">{activeContainerMeta.name}</span> —{' '}
            {activeContainerMeta.description}
          </p>
        </div>

        <div className="pt-4 border-t border-neutral-800 space-y-2.5 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CatalogSubLabel>AngelCustomizerPanel (transform-contained live component)</CatalogSubLabel>
            <span className="text-[10px] text-neutral-500">
              focus: {focusPreset} · spin: {isTurntableActive ? 'on' : 'off'} · last: {lastAction}
            </span>
          </div>

          <div className="relative h-[520px] rounded border border-neutral-800 bg-[#1c1b22] overflow-hidden [transform:translateZ(0)]">
            <div className="hidden md:flex h-full pr-[340px] flex-col items-center justify-center text-neutral-500 text-xs font-mono px-6 text-center gap-2">
              <span className="text-[var(--theme-primary)]/70">3D Studio Viewport</span>
              <span className="text-[10px]">
                local preview state · does not overwrite saved avatar config
              </span>
            </div>

            <AngelCustomizerPanel
              config={config}
              onChange={(next) => {
                setConfig(next)
                setLastAction(`updated (${next.containerStyle})`)
              }}
              onReset={() => {
                setConfig(DEFAULT_ANGEL_CONFIG)
                setLastAction('reset')
              }}
              onRandomize={() => {
                setConfig(randomizeAngelConfig(config.containerStyle))
                setLastAction('randomize')
              }}
              onCopyLink={() => {
                setCopiedLink(true)
                setLastAction('share')
                if (copyTimerRef.current !== null) {
                  window.clearTimeout(copyTimerRef.current)
                }
                copyTimerRef.current = window.setTimeout(() => {
                  copyTimerRef.current = null
                  setCopiedLink(false)
                }, 1200)
              }}
              onSavePng={() => setLastAction('save png')}
              copiedLink={copiedLink}
              focusPreset={focusPreset}
              onFocusChange={setFocusPreset}
              isTurntableActive={isTurntableActive}
              onToggleTurntable={() => setIsTurntableActive((prev) => !prev)}
            />
          </div>
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
