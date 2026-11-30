# Adding an About Marble

1. Run `python scripts/generate-about-marbles.py [source_dir] --start-index <N>` to convert source photos (including Display P3 / HEIC) into calibrated sRGB WebP textures in `public/images/about/marble-<NN>.webp`.
2. Add the new `AboutMarbleSpec` entries to `ABOUT_MARBLE_SPECS` and expand `BASE_MARBLE_RADII` + `laneOffsets` in `randomizeMarbleSpecs` inside [`src/features/about/data/aboutData.ts`](file:///c:/developer/trongable.github.io/src/features/about/data/aboutData.ts).
3. Update marble count/regex assertions in [`src/features/about/__tests__/aboutData.test.ts`](file:///c:/developer/trongable.github.io/src/features/about/__tests__/aboutData.test.ts) and [`src/features/about/__tests__/marblePhysics.test.ts`](file:///c:/developer/trongable.github.io/src/features/about/__tests__/marblePhysics.test.ts).
