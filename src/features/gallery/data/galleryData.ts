import {
  RAW_GALLERY_DATA,
  type GalleryCategory,
  type GalleryItem,
} from '@/features/gallery/data/galleryCatalog'
import { layoutGalleryTiers } from '@/features/gallery/data/galleryLayout'

export {
  CEREBRO_RADIUS,
  RAW_GALLERY_DATA,
  type MediaKind,
  type GalleryCategory,
  type TierKind,
  type GalleryItem,
} from '@/features/gallery/data/galleryCatalog'

export {
  CHAMBER_FOV_DEG,
  resolveChamberArcDegrees,
  layoutGalleryTiers,
  randomizeGallery,
  computeSphericalPosition,
  computePanelAzimuthDeg,
  computePanelSphericalAngles,
  computeFovMetrics,
  computeWallSlots,
  type WallSlotSpec,
  tierFactorForTier,
} from '@/features/gallery/data/galleryLayout'

export const GALLERY_DATA: GalleryItem[] = layoutGalleryTiers(
  RAW_GALLERY_DATA.map((item) => {
    const isVideo = item.type === 'video'
    // Photos use optimized 640px WebP thumbnails for 3D sphere texture; videos use YouTube thumbnail
    const thumb = isVideo
      ? item.imageUrl
      : item.imageUrl.replace('/images/gallery/', '/images/gallery/thumbnails/').replace('.jpg', '.webp')

    return {
      ...item,
      category: item.category ?? 'photography',
      thumbnailUrl: thumb,
      hqThumbnailUrl: item.hqImageUrl || item.imageUrl,
    }
  })
)

export const VIDEOS_DATA: GalleryItem[] = GALLERY_DATA.filter((item) => item.type === 'video')

export function filterGalleryItems(
  items: GalleryItem[],
  category: GalleryCategory | null
): GalleryItem[] {
  if (!category) return items
  return items.filter((item) => item.category === category)
}
