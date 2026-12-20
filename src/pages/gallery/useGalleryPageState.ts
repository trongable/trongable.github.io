import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  GalleryCategory,
  GalleryItem,
  GALLERY_DATA,
  filterGalleryItems,
  layoutGalleryTiers,
  randomizeGallery,
  resolveChamberArcDegrees,
} from '@/features/gallery/data/galleryData'
import {
  GalleryChamberParams,
  DEFAULT_GALLERY_CHAMBER_PARAMS,
} from '@/features/gallery/data/galleryTunerConfig'
import { preloadUiSounds } from '@/utils/buttonSounds'
import { preloadAndDecodeImage } from '@/features/gallery/imagePreload'
import { useTunerParamState } from '@/pages/shared/useScenePageShell'

/**
 * Manages `/gallery` item shuffling/layout, 3D fly-to-center / TheaterOverlay
 * transition timing, URL `?item=` / `?v=` deep-linking, and Chamber Tuner parameters.
 */
export function useGalleryPageState(queryParams: Record<string, string>) {
  // Randomize gallery items once on page load, or preserve canonical order if random=false is present
  const [baseGalleryItems] = useState<GalleryItem[]>(() => {
    if (
      queryParams?.random === 'false' ||
      (typeof window !== 'undefined' && window.location.hash.includes('random=false'))
    ) {
      return GALLERY_DATA
    }
    return randomizeGallery(GALLERY_DATA)
  })

  const [activeCategory, setActiveCategory] = useState<GalleryCategory | null>(null)
  const [filterTransitionKey, setFilterTransitionKey] = useState<number>(0)
  const [selectedItem, setSelectedItem] = useState<GalleryItem | null>(null)
  const [activeItem, setActiveItem] = useState<GalleryItem | null>(null)
  const [galleryParams, handleGalleryParamChange, handleResetGalleryParams] =
    useTunerParamState<GalleryChamberParams>(DEFAULT_GALLERY_CHAMBER_PARAMS)

  const galleryItems = useMemo(() => {
    const filtered = filterGalleryItems(baseGalleryItems, activeCategory)
    const effectiveArc = resolveChamberArcDegrees(filtered.length, galleryParams.arcDegrees)
    return layoutGalleryTiers(
      filtered,
      effectiveArc,
      galleryParams.sphereRadius,
      galleryParams.rowSeparation
    )
  }, [
    baseGalleryItems,
    activeCategory,
    galleryParams.arcDegrees,
    galleryParams.sphereRadius,
    galleryParams.rowSeparation,
  ])
  const transitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    preloadUiSounds()
  }, [])

  // Sync with URL query parameter ?item=<id> or ?v=<id> if present on initial load
  useEffect(() => {
    const targetId = queryParams?.item || queryParams?.v
    if (targetId) {
      const match = galleryItems.find((item) => item.id === targetId || item.youtubeId === targetId)
      if (match) {
        setSelectedItem(match)
        setActiveItem(match)
      }
    }
  }, [queryParams, galleryItems])

  // Clean up any pending transition timer on unmount
  useEffect(() => {
    return () => {
      if (transitTimerRef.current) clearTimeout(transitTimerRef.current)
    }
  }, [])

  // Two-stage fly-in: card visibly glides to center (340ms) while background fades, then focused theater expands
  const handleSelectItem = useCallback((item: GalleryItem) => {
    setSelectedItem(item)
    // Pre-decode high-res image off-thread immediately so it is in memory before the 340ms flight concludes
    if (item.type === 'photo') {
      preloadAndDecodeImage(item.hqImageUrl || item.imageUrl)
    }
    if (transitTimerRef.current) clearTimeout(transitTimerRef.current)
    transitTimerRef.current = setTimeout(() => {
      setActiveItem(item)
    }, 340)
  }, [])

  const handleSelectTheaterItem = useCallback((item: GalleryItem) => {
    setSelectedItem(item)
    setActiveItem(item)
  }, [])

  // Hitch-free exit: overlay dissolves first, then card smoothly flies from center back to wall slot fading in from darkness
  const handleCloseTheater = useCallback(() => {
    setActiveItem(null)
    if (transitTimerRef.current) clearTimeout(transitTimerRef.current)
    setSelectedItem(null)
  }, [])

  const handleSelectCategory = useCallback((category: GalleryCategory) => {
    setActiveCategory((prev) => (prev === category ? null : category))
    setFilterTransitionKey((prev) => prev + 1)
  }, [])

  const handleClearCategory = useCallback(() => {
    setActiveCategory(null)
    setFilterTransitionKey((prev) => prev + 1)
  }, [])

  return {
    galleryItems,
    galleryParams,
    activeCategory,
    filterTransitionKey,
    selectedItem,
    activeItem,
    handleSelectItem,
    handleSelectTheaterItem,
    handleCloseTheater,
    handleSelectCategory,
    handleClearCategory,
    handleGalleryParamChange,
    handleResetGalleryParams,
  }
}
