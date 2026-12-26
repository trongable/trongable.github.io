import React from 'react'
import { useRouter } from '@/routes/Router'
import { CerebroChamber } from '@/features/gallery/chamber/CerebroChamber'
import { GalleryTheaterOverlay } from '@/features/gallery/theater/GalleryTheaterOverlay'
import { Tuner } from '@/features/tuner/Tuner'
import { useScenePageShell } from '@/pages/shared/useScenePageShell'
import { ReturnHomeButton } from '@/pages/shared/ReturnHomeButton'
import { useGalleryPageState } from '@/pages/gallery/useGalleryPageState'
import { GalleryFilterChips } from '@/pages/gallery/GalleryFilterChips'

export const GalleryPage: React.FC = () => {
  const { navigate, queryParams } = useRouter()
  const state = useGalleryPageState(queryParams)

  const {
    targetDpr,
    isTunerVisible,
    isAnimationPaused,
    isGlitching,
    glitchDuration,
    glitchImageRate,
    tunerShellProps,
  } = useScenePageShell({
    queryParams,
    pauseGlitchWhen: Boolean(state.selectedItem),
  })

  return (
    <main
      data-testid="gallery-page"
      data-effects-paused={isAnimationPaused ? 'true' : undefined}
      className="relative w-full h-full min-h-dvh bg-[#0c0b10] text-[var(--theme-primary)] flex flex-col overflow-hidden overscroll-none select-none lowercase"
    >
      {/* Minimalist Return Home Link matching other shell pages */}
      <ReturnHomeButton onClick={() => navigate('/?expanded=true')} />

      {/* Category Filter Pills (permanent top-center, fuse into active pill with × clear) */}
      <GalleryFilterChips
        activeCategory={state.activeCategory}
        isHidden={Boolean(state.selectedItem || state.activeItem)}
        onSelectCategory={state.handleSelectCategory}
        onClearCategory={state.handleClearCategory}
      />

      {/* 3D Spherical Chamber */}
      <div className="flex-1 w-full h-full">
        <CerebroChamber
          items={state.galleryItems}
          activeItem={state.activeItem}
          selectedItem={state.selectedItem}
          params={state.galleryParams}
          dpr={targetDpr}
          isPaused={isAnimationPaused}
          isGlitching={isGlitching}
          glitchDuration={glitchDuration}
          glitchImageRate={glitchImageRate}
          filterTransitionKey={state.filterTransitionKey}
          onSelectItem={state.handleSelectItem}
        />
      </div>

      {/* Screen Reader Accessibility Navigation */}
      <nav className="sr-only absolute bottom-0 left-0" aria-label="Available Gallery Items">
        {state.galleryItems.map((item) => (
          <button
            key={item.id}
            data-testid={`gallery-nav-btn-${item.id}`}
            onClick={() => state.handleSelectItem(item)}
          >
            {item.type === 'video' ? `Play ${item.title}` : `View ${item.title}`}
          </button>
        ))}
      </nav>

      {/* Full Cinematic Theater Mode Takeover */}
      <GalleryTheaterOverlay
        items={state.galleryItems}
        activeItem={state.activeItem}
        onClose={state.handleCloseTheater}
        onSelectItem={state.handleSelectTheaterItem}
      />

      {/* Developer System Tuner HUD */}
      {isTunerVisible && (
        <Tuner
          isGalleryPage={true}
          galleryParams={state.galleryParams}
          onGalleryParamChange={state.handleGalleryParamChange}
          onResetGalleryParams={state.handleResetGalleryParams}
          {...tunerShellProps}
        />
      )}
    </main>
  )
}
