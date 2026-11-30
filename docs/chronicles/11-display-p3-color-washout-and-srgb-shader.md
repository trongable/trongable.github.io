# Chapter 11: Display P3 Washout, Linear-Light Mipmaps & Raw sRGB Passthrough

> **Timeline**: Milestone 11 (Gallery Color Science & Thumbnail Pre-Decoding)  
> **Source Files**: [`scripts/generate-gallery-thumbnails.py`](file:///c:/developer/trongable.github.io/scripts/generate-gallery-thumbnails.py), [`src/features/gallery/chamber/CerebroChamber.tsx`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/CerebroChamber.tsx), [`src/features/gallery/chamber/CurvedMediaPanel.tsx`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/CurvedMediaPanel.tsx), [`src/features/gallery/chamber/panelShader.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/panelShader.ts)  
> **Engineering Focus**: ICC Color Profiles, `GL_SRGB8_ALPHA8` Mipmap Filtering Physics, Tone-Mapping Bypass, Zero-Hitch Image Pre-Decoding

---

## 1. The Anomaly: Why 3D Gallery Photos Looked Washed Out

When photographs were added alongside YouTube thumbnails in `CerebroChamber`, side-by-side comparisons against the 2D `GalleryTheaterOverlay` (`<img>`) revealed three compounding visual defects:
1. **Milky Shadow Lift & Desaturation**: Dark tones on 3D WebGL panels appeared lifted and washed out, especially in Firefox and on Display P3 iPhone/camera JPEGs.
2. **Mipmap Contrast Loss at Rest**: Even with basic materials, curved panels viewed at oblique angles in the sphere looked noticeably flatter than the crisp 2D viewer.
3. **Fly-In Decode Hitch**: Opening a full-resolution photo triggered main-thread JPEG decompression mid-flight.

```mermaid
flowchart LR
    Raw["Display P3 JPEG"] --> Py["generate-gallery-thumbnails.py (ICC -> sRGB 640px WebP)"]
    Py --> Upload["THREE.NoColorSpace (GL_RGBA8, zero gamma decode)"]
    Upload --> Shader["ShaderMaterial Passthrough (toneMapped: false, -0.75 LOD bias)"]
    Shader --> Canvas["Canvas gl: NoToneMapping (1:1 sRGB Output Parity)"]
```

---

## 2. Three Root Causes in the WebGL Pipeline

### 2.1 Embedded Display P3 ICC Profiles
Modern mobile photographs carry embedded Display P3 ICC profiles. While a browser's 2D `<img>` element reads the ICC header and gamut-maps Display P3 into the display profile, WebGL `texImage2D` ignores ICC metadata or applies inconsistent browser color management (notably diverging in Firefox). Passing raw P3 byte values into an sRGB shader desaturates reds and greens.

### 2.2 ACES Filmic Tone Mapping Shoulder Compression
Three.js `Canvas` defaults to `THREE.ACESFilmicToneMapping`. ACES Filmic applies an S-curve designed for HDR physical lighting: it compresses bright highlights and alters midtone contrast on already-graded LDR photographs, preventing 1:1 parity with CSS `<img>` rendering.

### 2.3 `GL_SRGB8_ALPHA8` Linear-Light Mipmap Averaging
When a Three.js texture uses `THREE.SRGBColorSpace`, WebGL uploads it as `GL_SRGB8_ALPHA8`:
1. The GPU converts texels from sRGB to linear light ($c_{\text{lin}} \approx c^{2.2}$) *before* averaging $2 \times 2$ blocks for mipmaps, then re-encodes back to sRGB on output.
2. For dark high-contrast photographic edges (e.g., a bright highlight $1.0$ beside a shadow $0.0$), linear averaging yields $(1.0^{2.2} + 0.0^{2.2})/2 = 0.5$, which re-encodes to $0.5^{1/2.2} \approx \mathbf{0.73}$ instead of perceptual $0.50$. Across successive mip levels, shadows systematically lift and wash out.

---

## 3. The 4-Layer Bit-Exact sRGB Solution

### Layer 1: Offline ICC-to-sRGB WebP Pipeline
[`scripts/generate-gallery-thumbnails.py`](file:///c:/developer/trongable.github.io/scripts/generate-gallery-thumbnails.py) processes every source JPEG/PNG with Pillow's `ImageCms`:
- Normalizes EXIF orientation (`ImageOps.exif_transpose`).
- Converts any embedded ICC profile (such as Display P3) via `ImageCms.profileToProfile(..., srgb_profile, outputMode="RGB")`.
- Downsamples to a $640 \times 640$ bounding box with Lanczos resampling and writes quality-92 WebP thumbnails to `public/images/gallery/thumbnails/`.

### Layer 2: `NoToneMapping` Renderer
`CerebroChamber.tsx` explicitly locks the WebGL renderer to `gl={{ antialias: true, toneMapping: THREE.NoToneMapping }}`, ensuring no filmic curve modifies photographic RGB values.

### Layer 3: `NoColorSpace` Upload + Raw `ShaderMaterial` Passthrough
In `CurvedMediaPanel.tsx`, loaded textures explicitly remain in `THREE.NoColorSpace` (`GL_RGBA8`) with `LinearMipmapLinearFilter` and `anisotropy` (clamped up to `4`):

```typescript
loadedTex.colorSpace = THREE.NoColorSpace
loadedTex.generateMipmaps = true
loadedTex.minFilter = THREE.LinearMipmapLinearFilter
loadedTex.magFilter = THREE.LinearFilter
loadedTex.anisotropy = maxAnisotropy
```

Because `MeshBasicMaterial` still triggers Three.js output color-space conversion chunks, `CurvedMediaPanel.tsx` renders the screen with a raw `ShaderMaterial` (`toneMapped={false}`) using `SCREEN_FRAGMENT_SHADER` in [`panelShader.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/panelShader.ts):

```glsl
texel = texture2D(uMap, clamp(baseUv, vec2(0.002), vec2(0.998)), -0.75);
```

The **`-0.75` mipmap LOD bias** pulls sampling slightly sharper than default trilinear selection, preserving micro-contrast and edge crispness across curved spherical panels while `anisotropy` protects oblique angles from blur.

### Layer 4: Focus-Triggered `Image.decode()` Pre-Decoding
When a photo panel becomes focused or hovered (`effectiveFocused && !isDimmed`), `CurvedMediaPanel.tsx` calls `preloadAndDecodeImage(video.hqImageUrl || video.imageUrl)`, decoding the full-resolution image off the critical animation frame before the user clicks into `GalleryTheaterOverlay`.
