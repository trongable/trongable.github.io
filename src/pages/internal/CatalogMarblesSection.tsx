import React, { useState } from 'react'
import {
  DEFAULT_MARBLES_PARAMS,
  MarblesSceneParams,
} from '@/features/marbles/data/marblesTunerConfig'
import { TunerMarblesTab } from '@/features/tuner/TunerMarblesTab'
import { MarblesHudOverlay } from '@/pages/marbles/MarblesHudOverlay'
import { CatalogCard, CatalogSection, CatalogSubLabel } from '@/pages/internal/CatalogShared'

export const CatalogMarblesSection: React.FC = () => {
  const [isPovActive, setIsPovActive] = useState(true)
  const [isBulletTime, setIsBulletTime] = useState(true)
  const [isMachinimaMode, setIsMachinimaMode] = useState(false)
  const [lastAction, setLastAction] = useState('none')

  const [marblesParams, setMarblesParams] = useState<MarblesSceneParams>(DEFAULT_MARBLES_PARAMS)
  const [isSkateparkActive, setIsSkateparkActive] = useState(false)
  const [isArenaZoomed, setIsArenaZoomed] = useState(false)

  const handleMarblesParamChange = <K extends keyof MarblesSceneParams>(
    key: K,
    val: MarblesSceneParams[K]
  ) => {
    setMarblesParams((prev) => ({ ...prev, [key]: val }))
  }

  return (
    <CatalogSection
      id="section-marbles"
      title="7. Marbles (/marbles)"
      subtitle="3rd-person POV bar, Bullet Time vignette & badge, Machinima toggle, and TunerMarblesTab."
    >
      <CatalogCard className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="space-y-3 font-mono text-xs">
          <CatalogSubLabel>MarblesHudOverlay (transform-contained live component)</CatalogSubLabel>
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <button
              type="button"
              onClick={() => setIsPovActive((v) => !v)}
              className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
            >
              POV: {isPovActive ? 'on' : 'off'}
            </button>
            <button
              type="button"
              data-testid="catalog-toggle-bullet-time"
              onClick={() => setIsBulletTime((v) => !v)}
              className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
            >
              Bullet Time: {isBulletTime ? 'on' : 'off'}
            </button>
            <button
              type="button"
              onClick={() => setIsMachinimaMode((v) => !v)}
              className="rounded border border-neutral-700 px-2 py-1 text-neutral-300 hover:border-neutral-500 cursor-pointer"
            >
              Machinima: {isMachinimaMode ? 'on' : 'off'}
            </button>
          </div>

          <div className="relative h-52 rounded border border-neutral-800 bg-[#1c1b22] overflow-hidden [transform:translateZ(0)]">
            <MarblesHudOverlay
              isPovActive={isPovActive}
              isBulletTime={isBulletTime}
              isMachinimaMode={isMachinimaMode}
              onCyclePovMarble={(delta) =>
                setLastAction(delta === -1 ? 'cycle prev (-1)' : 'cycle next (+1)')
              }
              onEnterMachinima={() => {
                setLastAction('enter machinima')
                setIsMachinimaMode(true)
              }}
            />
          </div>

          <p className="text-[10px] text-neutral-500">last callback: {lastAction}</p>
        </div>

        <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-4 text-xs font-mono text-[var(--theme-primary)] space-y-2">
          <CatalogSubLabel>TunerMarblesTab</CatalogSubLabel>
          <TunerMarblesTab
            marblesParams={marblesParams}
            onMarblesParamChange={handleMarblesParamChange}
            onResetMarblesParams={() => setMarblesParams(DEFAULT_MARBLES_PARAMS)}
            onRedropMarbles={() => setLastAction('re-drop marbles')}
            isSkateparkActive={isSkateparkActive}
            isArenaZoomed={isArenaZoomed}
            onToggleSkatepark={setIsSkateparkActive}
            onToggleArenaZoom={setIsArenaZoomed}
            onRegenerateSkatepark={() => setLastAction('regenerate skatepark')}
          />
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
