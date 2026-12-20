import React from 'react'
import { X } from 'lucide-react'
import type { GalleryCategory } from '@/features/gallery/data/galleryData'
import { useWrappedButtonSounds } from '@/hooks/useWrappedButtonSounds'

export interface GalleryFilterChipsProps {
  activeCategory: GalleryCategory | null
  isHidden?: boolean
  onSelectCategory: (category: GalleryCategory) => void
  onClearCategory: () => void
}

const FILTER_OPTIONS: ReadonlyArray<{ id: GalleryCategory; label: string }> = [
  { id: 'photography', label: 'photography' },
  { id: 'video-editing', label: 'video editing' },
]

/**
 * Permanent top-center frosted mono filter pills for `/gallery`.
 * Selecting a chip smoothly fuses the two pills together into the active chip
 * with an inline `×` clear button; clearing un-fuses back to both pills.
 */
export const GalleryFilterChips: React.FC<GalleryFilterChipsProps> = ({
  activeCategory,
  isHidden = false,
  onSelectCategory,
  onClearCategory,
}) => {
  const { play: playClick } = useWrappedButtonSounds('hi75-medium', { volume: 0.35 })
  const isFused = activeCategory !== null

  const handleSelect = (category: GalleryCategory) => {
    playClick()
    if (activeCategory === category) {
      onClearCategory()
    } else {
      onSelectCategory(category)
    }
  }

  const handleClear = () => {
    playClick()
    onClearCategory()
  }

  return (
    <div
      role="group"
      aria-label="Gallery category filter"
      data-testid="gallery-filter-chips"
      data-fused={isFused ? 'true' : 'false'}
      className={`fixed top-14 sm:top-6 left-1/2 -translate-x-1/2 z-30 flex items-center transition-[gap,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isFused ? 'gap-0' : 'gap-2.5'
      } ${isHidden ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'}`}
    >
      {FILTER_OPTIONS.map((option) => {
        const isActive = activeCategory === option.id
        const isCollapsed = isFused && !isActive

        return (
          <div
            key={option.id}
            data-testid={`gallery-filter-pill-${option.id}`}
            aria-hidden={isCollapsed || undefined}
            className={`flex items-center rounded-full border backdrop-blur-md shadow-lg overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform,padding,border-width,border-color,background-color,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              isCollapsed
                ? 'max-w-0 opacity-0 scale-90 border-0 pointer-events-none'
                : isActive
                ? 'max-w-[240px] opacity-100 scale-100 border-[var(--theme-primary)] bg-[var(--theme-primary)] text-[#0c0b10]'
                : 'max-w-[200px] opacity-100 scale-100 border-[var(--theme-primary)]/40 bg-[#14131a]/80 text-[var(--theme-primary)] hover:text-[var(--theme-highlight)] hover:border-[var(--theme-highlight)] hover:bg-[var(--theme-primary)]/15'
            }`}
          >
            <button
              type="button"
              data-testid={`gallery-filter-${option.id}`}
              aria-pressed={isActive}
              tabIndex={isCollapsed ? -1 : 0}
              onClick={(e) => {
                e.stopPropagation()
                handleSelect(option.id)
              }}
              className={`font-mono text-xs tracking-widest lowercase cursor-pointer select-none whitespace-nowrap touch-manipulation transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isActive ? 'pl-3.5 pr-1.5 py-1.5 font-semibold' : 'px-3.5 py-1.5'
              }`}
            >
              {option.label}
            </button>

            {isActive && (
              <button
                type="button"
                data-testid="gallery-filter-clear"
                aria-label="Clear filter"
                onClick={(e) => {
                  e.stopPropagation()
                  handleClear()
                }}
                className="flex items-center justify-center pr-2.5 pl-0.5 py-1.5 text-[#0c0b10]/80 hover:text-[#0c0b10] cursor-pointer touch-manipulation transition-opacity"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}
