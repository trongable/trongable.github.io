import React from 'react'
import { CatalogCard, CatalogSection } from '@/pages/internal/CatalogShared'

export const CatalogTypographySection: React.FC = () => (
  <CatalogSection id="section-typography" title="2. Typography">
    <CatalogCard>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-1">
          <span className="font-mono text-[10px] text-neutral-500 block">font-serif (Newsreader)</span>
          <p className="font-serif italic text-2xl text-[var(--theme-primary)] lowercase">welcome</p>
          <p className="font-serif italic text-base text-[var(--theme-highlight)] lowercase">
            zion national park
          </p>
        </div>
        <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-1 font-mono">
          <span className="text-[10px] text-neutral-500 block">font-mono (JetBrains Mono)</span>
          <p className="text-xs tracking-widest lowercase text-[var(--theme-primary)]">
            ← home · sound · gallery
          </p>
          <p className="text-[11px] font-bold tracking-wider uppercase text-neutral-200">
            SYSTEM TUNER
          </p>
          <p className="text-[10px] text-neutral-400">0123456789 · d: 6.02 · +25°</p>
        </div>
        <div className="rounded border border-neutral-800 bg-[#141417] p-3 space-y-1 font-sans">
          <span className="font-mono text-[10px] text-neutral-500 block">font-sans (fallback)</span>
          <p className="text-sm text-neutral-200">UI Catalog Heading</p>
          <p className="text-xs text-neutral-400">Clean sans body copy for internal docs.</p>
        </div>
      </div>
    </CatalogCard>
  </CatalogSection>
)
