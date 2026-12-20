import React, { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { GalleryCategory, GalleryItem } from '@/features/gallery/data/galleryData'
import {
  DEFAULT_GALLERY_CHAMBER_PARAMS,
  GalleryChamberParams,
} from '@/features/gallery/data/galleryTunerConfig'
import { GalleryTheaterOverlay } from '@/features/gallery/theater/GalleryTheaterOverlay'
import { TunerGalleryTab } from '@/features/tuner/TunerGalleryTab'
import { GalleryFilterChips } from '@/pages/gallery/GalleryFilterChips'
import { CatalogCard, CatalogSection, CatalogSubLabel } from '@/pages/internal/CatalogShared'

const MOCK_SVG_ONE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#14131a"/><rect x="80" y="70" width="640" height="360" fill="none" stroke="#e2f872" stroke-width="2"/><text x="400" y="255" text-anchor="middle" fill="#e2f872" font-family="monospace" font-size="22">sample frame 01</text></svg>'
  )

const MOCK_SVG_TWO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><rect width="800" height="500" fill="#0c0b10"/><rect x="100" y="90" width="600" height="320" fill="none" stroke="#83d4d4" stroke-width="2"/><text x="400" y="255" text-anchor="middle" fill="#83d4d4" font-family="monospace" font-size="22">sample frame 02</text></svg>'
  )

const MOCK_GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'catalog-photo-1',
    type: 'photo',
    category: 'photography',
    title: 'sample frame 01',
    author: 'UI Catalog',
    imageUrl: MOCK_SVG_ONE,
    thumbnailUrl: MOCK_SVG_ONE,
    hqImageUrl: MOCK_SVG_ONE,
    aspectRatio: 16 / 10,
    azimuthDeg: 0,
    elevationDeg: 0,
    tier: 'middle',
    index: 0,
    indexInTier: 0,
    totalInTier: 2,
  },
  {
    id: 'catalog-photo-2',
    type: 'photo',
    category: 'photography',
    title: 'sample frame 02',
    author: 'UI Catalog',
    imageUrl: MOCK_SVG_TWO,
    thumbnailUrl: MOCK_SVG_TWO,
    hqImageUrl: MOCK_SVG_TWO,
    aspectRatio: 16 / 10,
    azimuthDeg: 18,
    elevationDeg: 0,
    tier: 'middle',
    index: 1,
    indexInTier: 1,
    totalInTier: 2,
  },
]

export const CatalogGallerySection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory | null>(null)
  const [chipsHidden, setChipsHidden] = useState(false)
  const [activeTheaterItem, setActiveTheaterItem] = useState<GalleryItem | null>(null)
  const [galleryParams, setGalleryParams] = useState<GalleryChamberParams>(
    DEFAULT_GALLERY_CHAMBER_PARAMS
  )

  const handleGalleryParamChange = <K extends keyof GalleryChamberParams>(
    key: K,
    val: GalleryChamberParams[K]
  ) => {
    setGalleryParams((prev) => ({ ...prev, [key]: val }))
  }

  return (
    <CatalogSection
      id="section-gallery"
      title="6. Gallery (/gallery)"
      subtitle="Fusing category filter chips, theater mode HUD & on-demand live overlay, and TunerGalleryTab."
    >
      <CatalogCard className="space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CatalogSubLabel>GalleryFilterChips (transform-contained live component)</CatalogSubLabel>
            <button
              type="button"
              onClick={() => setChipsHidden((h) => !h)}
              className="rounded border border-neutral-700 px-2 py-1 font-mono text-[10px] text-neutral-300 hover:border-neutral-500 cursor-pointer"
            >
              isHidden: {chipsHidden ? 'true' : 'false'}
            </button>
          </div>
          <div className="relative h-24 rounded border border-neutral-800 bg-[#0c0b10] overflow-hidden [transform:translateZ(0)]">
            <GalleryFilterChips
              activeCategory={activeCategory}
              isHidden={chipsHidden}
              onSelectCategory={setActiveCategory}
              onClearCategory={() => setActiveCategory(null)}
            />
          </div>
        </div>

        <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CatalogSubLabel>GalleryTheaterOverlay HUD Specimen</CatalogSubLabel>
              <button
                type="button"
                data-testid="catalog-launch-theater"
                onClick={() => setActiveTheaterItem(MOCK_GALLERY_ITEMS[0])}
                className="rounded border border-[var(--theme-primary)]/40 px-2.5 py-1 font-mono text-[10px] text-[var(--theme-primary)] hover:bg-[var(--theme-primary)] hover:text-[#1c1b22] transition-colors cursor-pointer"
              >
                Launch live overlay
              </button>
            </div>

            <div className="rounded border border-neutral-800 bg-[#0a090e] p-4 flex flex-col justify-between gap-4 min-h-60 font-mono text-xs text-[var(--theme-primary)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80">
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>return</span>
                  <span className="hidden sm:inline text-[var(--theme-primary)]/50">[esc]</span>
                </span>
                <span className="text-[10px] text-neutral-500">z-50 · swipe / esc / arrows</span>
              </div>

              <div className="mx-auto w-full max-w-sm rounded-sm overflow-hidden border border-[var(--theme-primary)]/40 bg-[#0c0b10]">
                <img
                  src={MOCK_SVG_ONE}
                  alt="Theater stage preview frame"
                  className="w-full h-auto block"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="hidden sm:block" />
                <span className="font-serif italic text-base text-[var(--theme-highlight)] text-center lowercase">
                  sample frame 01
                </span>
                <div className="flex items-center justify-center sm:justify-end gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 text-[11px]">
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                    prev
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--theme-primary)]/30 bg-[#14131a]/80 text-[11px]">
                    next
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--theme-primary)]/25 bg-[#1c1b22] p-4 text-xs font-mono text-[var(--theme-primary)] space-y-2">
            <CatalogSubLabel>TunerGalleryTab</CatalogSubLabel>
            <TunerGalleryTab
              videoParams={galleryParams}
              onVideoParamChange={handleGalleryParamChange}
              onResetVideoParams={() => setGalleryParams(DEFAULT_GALLERY_CHAMBER_PARAMS)}
            />
          </div>
        </div>
      </CatalogCard>

      <GalleryTheaterOverlay
        items={MOCK_GALLERY_ITEMS}
        activeItem={activeTheaterItem}
        onClose={() => setActiveTheaterItem(null)}
        onSelectItem={setActiveTheaterItem}
      />
    </CatalogSection>
  )
}
