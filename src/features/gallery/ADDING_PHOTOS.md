# Adding a Gallery Photo

1. Drop the full-resolution `.jpg` into `public/images/gallery/<slug>.jpg`.
2. Run `npm run gallery:thumbnails` (`python scripts/generate-gallery-thumbnails.py`) to generate the calibrated sRGB 640px WebP thumbnail in `public/images/gallery/thumbnails/<slug>.webp` and print the `aspectRatio` snippet.
3. Append the item (`id`, `type: 'photo'`, `category: 'photography'`, lowercase `title`, `author`, `imageUrl`, `hqImageUrl`, `aspectRatio`) to `RAW_GALLERY_DATA` in [`src/features/gallery/data/galleryCatalog.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/data/galleryCatalog.ts) (`layoutGalleryTiers` in [`galleryLayout.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/data/galleryLayout.ts) distributes items across spherical tiers automatically; untagged items default to `'photography'`).
4. Update the total item count assertions in [`src/features/gallery/__tests__/galleryData.test.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/__tests__/galleryData.test.ts) and [`e2e/gallery.spec.ts`](file:///c:/developer/trongable.github.io/e2e/gallery.spec.ts).

> **Invariant**: Keep `THREE.NoToneMapping` in `CerebroChamber.tsx` and the raw sRGB `ShaderMaterial` passthrough (`NoColorSpace`, `anisotropy`, `-0.75` LOD bias, `toneMapped={false}`) in `CurvedMediaPanel.tsx` / `panelShader.ts`.
