# Chapter 13: Modular 3D Angel Builder, GLB Kit & Procedural Face Canvas

> **Timeline**: Milestone 13 (`/angel` Modular 3D Character Studio replacing `/sonny`)  
> **Source Files**: [`src/features/angel/AngelAvatarRig.tsx`](file:///c:/developer/trongable.github.io/src/features/angel/AngelAvatarRig.tsx), [`src/features/angel/faceTexture.ts`](file:///c:/developer/trongable.github.io/src/features/angel/faceTexture.ts), [`src/features/angel/angelCatalog.ts`](file:///c:/developer/trongable.github.io/src/features/angel/angelCatalog.ts), [`src/features/angel/AngelStudioCanvas.tsx`](file:///c:/developer/trongable.github.io/src/features/angel/AngelStudioCanvas.tsx), [`src/features/angel/AngelContainers.tsx`](file:///c:/developer/trongable.github.io/src/features/angel/AngelContainers.tsx)  
> **Engineering Focus**: Modular GLB Scene Cloning, Procedural `CanvasTexture` Face Synthesis, Explicit Material Disposal, Container Integration

---

## 1. Evolution from 2.5D Flipbook to Live 3D Character Kit

Chapter 06 documented the 15-frame 2.5D flipbook badge for `/sonny`. Milestone 13 replaced `/sonny` with `/angel` — a live, interactive **3D Angel Builder** backed by modular Blender `.glb` assets (`base-angel.glb` plus swappable wardrobe pieces for hair, headwear, tops, bottoms, and shoes) while keeping the 6 architectural vitrine styles (`capsule`, `diorama`, `pedestal`, `wirebox`, `crystal`, `none`) unified in [`AngelContainers.tsx`](file:///c:/developer/trongable.github.io/src/features/angel/AngelContainers.tsx).

```mermaid
flowchart TD
    Base["base-angel.glb (Skin, Wings, Face Overlay)"] --> Clone["useMemo Scene & Material Clone"]
    Wardrobe["Modular Wardrobe GLBs (Hair, Hat, Top, Bottom, Shoes)"] --> Clone
    Face["createAngelFaceTexture (512x512 Offscreen Canvas)"] --> Overlay["mat_face_overlay (polygonOffset -1)"]
    Clone --> Rig["AngelAvatarRig (Turntable Spin + Cleanup Disposal)"]
    Rig --> Container["AngelContainers (6 Architectural Vitrines)"]
```

---

## 2. Per-Instance GLB Cloning & Explicit GPU Disposal

`useGLTF` caches a shared `gltf.scene` singleton per URL. Mutating material colors (`mat_skin`, `mat_wings`, or wardrobe color overrides) directly on that cached scene would leak state across renders or unmount cleanup.

Inside `AngelAvatarRig.tsx`, both the base rig and each `GlbSlot` follow a strict ownership contract:
1. **Deep Scene & Material Clone**: `useMemo` calls `gltf.scene.clone(true)` and traverses every `THREE.Mesh`, cloning single materials or material arrays so each instance owns mutable `MeshStandardMaterial` instances.
2. **Named Material Binding**:
   - `mat_skin`: Updates `mat.color` to `config.skinTone` with `roughness = 0.44`.
   - `mat_wings`: Toggles `mesh.visible = config.wingsEnabled` and applies `config.wingColor`.
   - `mat_face_overlay`: Disables shadow casting/receiving, assigns `faceTexture`, sets `alphaTest = 0.02`, `depthWrite = false`, and applies `polygonOffset = true` (`polygonOffsetFactor = -1`) to prevent Z-fighting against the underlying head mesh.
3. **Cleanup Disposal**: Every `useEffect` cleanup traverses `clonedScene` and calls `.dispose()` on all cloned materials, and disposes `faceTexture` whenever facial parameters change or the rig unmounts.

---

## 3. Procedural 512×512 `CanvasTexture` Face Synthesis

Rather than shipping dozens of static PNG face sheets for combinations of `eyeStyle`, `eyeColor`, `blushIntensity`, `blushColor`, `freckles`, and `mouthStyle`, [`faceTexture.ts`](file:///c:/developer/trongable.github.io/src/features/angel/faceTexture.ts) synthesizes a crisp `512 × 512` `THREE.CanvasTexture` on demand:
- **Radial Cheek Blush**: Soft `createRadialGradient` ellipses scaled by `blushIntensity * 0.50`.
- **Vector Eyes & Expressions**: Procedurally draws sclera ellipses, colored irises, specular catchlights, optional starlight sparkles, triangle brows, freckles, and mouth curves.
- **Headless / Fallback Safety**: Returns `null` cleanly if `document` is undefined or `canvas.getContext('2d')` is unavailable (e.g., restricted test or SSR environments).
