import React, { useMemo, useState } from 'react'
import {
  ABOUT_SOCIAL_LINKS,
  DCHC_LINK,
  computeBioStats,
} from '@/features/about/data/aboutData'
import {
  AboutBioParams,
  DEFAULT_ABOUT_BIO_PARAMS,
} from '@/features/about/data/aboutTunerConfig'
import { TunerAboutTab } from '@/features/tuner/TunerAboutTab'
import { CatalogCard, CatalogSection, CatalogSubLabel } from '@/pages/internal/CatalogShared'

export const CatalogAboutSection: React.FC = () => {
  const [aboutParams, setAboutParams] = useState<AboutBioParams>(DEFAULT_ABOUT_BIO_PARAMS)
  const bioStats = useMemo(() => computeBioStats(), [])

  const handleAboutParamChange = <K extends keyof AboutBioParams>(
    key: K,
    val: AboutBioParams[K]
  ) => {
    setAboutParams((prev) => ({ ...prev, [key]: val }))
  }

  return (
    <CatalogSection
      id="section-about"
      title="8. About (/about)"
      subtitle="Bio stats, social link screen-reader mirror, and TunerAboutTab gravitational lensing controls."
    >
      <CatalogCard className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="space-y-4 font-mono text-xs">
          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-2">
            <CatalogSubLabel>Bio Stats (computeBioStats)</CatalogSubLabel>
            <div className="flex flex-wrap gap-4 text-neutral-300">
              <span>total coding: {bioStats.totalYears} yrs</span>
              <span>professional: {bioStats.proYears} yrs</span>
            </div>
          </div>

          <div className="rounded border border-neutral-800 bg-[#141417] p-4 space-y-3">
            <CatalogSubLabel>SR Social & Bio Links Mirror</CatalogSubLabel>
            <ul className="space-y-2 text-[11px]">
              {ABOUT_SOCIAL_LINKS.map((link) => (
                <li
                  key={link.id}
                  className="flex items-center justify-between gap-2 rounded border border-neutral-800 bg-[#19191d] px-3 py-1.5"
                >
                  <span className="text-[var(--theme-primary)]">{link.label}</span>
                  <span className="text-[10px] text-neutral-500 truncate">{link.url}</span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-2 rounded border border-neutral-800 bg-[#19191d] px-3 py-1.5">
                <span className="text-[var(--theme-highlight)]">{DCHC_LINK.label}</span>
                <span className="text-[10px] text-neutral-500 truncate">{DCHC_LINK.url}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-4 text-xs font-mono text-[var(--theme-primary)] space-y-2">
          <CatalogSubLabel>TunerAboutTab</CatalogSubLabel>
          <TunerAboutTab
            aboutParams={aboutParams}
            onAboutParamChange={handleAboutParamChange}
            onResetAboutParams={() => setAboutParams(DEFAULT_ABOUT_BIO_PARAMS)}
          />
        </div>
      </CatalogCard>
    </CatalogSection>
  )
}
