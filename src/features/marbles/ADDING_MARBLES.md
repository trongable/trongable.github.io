# Adding a Marble

1. Run `python scripts/generate-about-marbles.py [source_dir] --start-index <N>` to convert source photos (including Display P3 / HEIC) into calibrated sRGB WebP textures in `public/images/about/marble-<NN>.webp`.
2. Add the new `MarbleSpec` entries to `MARBLE_SPECS` and expand `BASE_MARBLE_RADII` + `laneOffsets` in `randomizeMarbleSpecs` inside [`src/features/marbles/data/marblesData.ts`](file:///c:/developer/trongable.github.io/src/features/marbles/data/marblesData.ts).
3. Update marble count/regex assertions in [`src/features/marbles/__tests__/marblesData.test.ts`](file:///c:/developer/trongable.github.io/src/features/marbles/__tests__/marblesData.test.ts) and [`src/features/marbles/__tests__/marblePhysics.test.ts`](file:///c:/developer/trongable.github.io/src/features/marbles/__tests__/marblePhysics.test.ts).
