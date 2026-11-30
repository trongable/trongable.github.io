# Chapter 12: Wall of Art — Double-Curved Patches, CRT Shaders & Glitch Storm

> **Timeline**: Milestone 12 (Wall of Art Pinch Mode, CRT Blink-On & Chained Glitch Storm)  
> **Source Files**: [`src/features/gallery/data/galleryLayout.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/data/galleryLayout.ts), [`src/features/gallery/chamber/panelShader.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/panelShader.ts), [`src/features/gallery/chamber/usePanelMotion.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/usePanelMotion.ts), [`src/features/gallery/chamber/CerebroGlitchStorm.tsx`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/CerebroGlitchStorm.tsx)  
> **Engineering Focus**: Double-Curved Spherical Patch Morphing, `object-fit: cover` UVs, CRT Scanline Shader Math, Conservative Frustum Bounding Spheres

---

## 1. Two Chamber Modes: Floating Sphere vs. Seamless Wall of Art

Pinching out (or `Ctrl + Wheel` up) inside `CerebroChamber` transitions the 60 floating curved panels into a contiguous **Wall of Art** mosaic hugging an outer shell at $R_{\text{wall}} = R_{\text{sphere}} + 0.3$.

Two symmetrical wall topologies are selectable via the Gallery Tuner (`wallGridMode`):
- **`5x12` (Default)**: 5 elevation rows at $[+30^\circ, +15^\circ, 0^\circ, -15^\circ, -30^\circ] \times 12$ columns ($30^\circ$ azimuthal width $\times 15^\circ$ elevation height per cell) = **60 unique cells**, matching the 60-item catalog 1:1.
- **`6x12`**: 6 elevation rows at $[+37.5^\circ, +22.5^\circ, +7.5^\circ, -7.5^\circ, -22.5^\circ, -37.5^\circ] \times 12$ columns = **72 cells**, with `computeWallSlots` filling the 12 leftover cells using staggered antipodal overflow duplicates.

To prevent panels from flying wildly across the sphere during the transition, `computeWallSlots` sorts items top-to-bottom by resting `elevationDeg` and left-to-right by `azimuthDeg` before assigning `(row, col)` cells.

---

## 2. Allocation-Free Triple-State Geometry Morphing

Each panel shares a single `16 × 6` vertex grid (`buildCurvedPanelGeometries`) whose `Float32Array` buffers pre-cache **three** exact local coordinate states:
1. **Planar (`flat`)**: Used at full-screen flight completion ($f_p = 1$).
2. **Cylindrical (`curved`)**: Bent horizontally to latitude radius $R_h = R \cos\phi$:
   $$x_c = R_h \sin\alpha, \quad y_c = v \cdot h_h, \quad z_c = R_h (1 - \cos\alpha)$$
3. **Double-Curved Spherical Wall Patch (`wall`)**: Evaluates true spherical coordinates across the cell's $(\Delta\theta, \Delta\phi)$ bounds and transforms them back into the panel's local frame using the inverse wall quaternion $q_{\text{wall}}^{-1}$:
   $$\vec{p}_{\text{wall}} = q_{\text{wall}}^{-1} \cdot \Big(\vec{P}(R_{\text{wall}}, \theta_0 + u\cdot\Delta\theta_{\text{half}}, \phi_0 + v\cdot\Delta\phi_{\text{half}}) - \vec{P}_{\text{center}}\Big)$$

Every frame in `applyPanelShape(panelGeos, curveFactor, wallFactor)`, vertex positions interpolate in-place across all three states with **zero heap allocations**.

---

## 3. `object-fit: cover` UV Scaling & CRT Blink-On Shader

### 3.1 Aspect-Preserving Spherical Cell Cropping
In Wall mode, panels morph to match uniform $30^\circ \times 15^\circ$ spherical cells whose projected aspect ratio at elevation $\phi$ is:

$$A_{\text{cell}}(\phi) = \frac{\Delta\theta_{\text{half}} \cos\phi}{\Delta\phi_{\text{half}}}$$

To prevent squishing portrait photos or wide videos inside each tile, `CurvedMediaPanel` computes `uUvScale` to mirror CSS `object-fit: cover`:

$$\vec{s}_{\text{uv}} = \begin{cases} \left(1.0,\; \dfrac{A_{\text{media}}}{A_{\text{cell}}}\right), & A_{\text{media}} < A_{\text{cell}} \\[8pt] \left(\dfrac{A_{\text{cell}}}{A_{\text{media}}},\; 1.0\right), & A_{\text{media}} \ge A_{\text{cell}} \end{cases}$$

### 3.2 Three-Phase CRT Monitor Blink-On (`uTvBlink`)
Entering Wall mode drives `uTvBlink` over $0.44\text{ s}$ (staggered slightly across rows/columns) through three piecewise phases in `SCREEN_FRAGMENT_SHADER`:
1. **Pinpoint Electron Beam (`uTvBlink < 0.06`)**: Expands a centered dot $(w_h, h_h) \propto t$.
2. **Horizontal Scanline Sweep (`0.06 <= uTvBlink < 0.42`)**: Snaps width open via $t^{0.65}$ while holding a thin $0.016$ vertical slit.
3. **Vertical Snap-Open & Phosphor Decay (`uTvBlink >= 0.42`)**: Opens height via cubic ease-out $1 - (1 - t)^3$ while blending a theme-tinted phosphor edge flash down to zero.

---

## 4. Conservative Bounding Spheres & Chained Glitch Storm

### 4.1 Fixing Edge Frustum Pop-Out
Updating vertex buffers dynamically in `applyPanelShape` leaves Three.js's initial `boundingSphere` stale or overly tight if not maintained, causing panels near viewport edges to vanish prematurely when morphing. `buildCurvedPanelGeometries` precomputes two **conservative** bounding spheres (`restBoundCenter`/`restBoundRadius` enclosing both flat and cylindrical extents, plus `wallBoundCenter`/`wallBoundRadius` enclosing the double-curved wall patch), and `applyPanelShape` interpolates `boundingSphere.center` and `.radius` in-place.

### 4.2 `CerebroGlitchStorm`: 3D Orthogonal Chained Cascades
[`CerebroGlitchStorm.tsx`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/CerebroGlitchStorm.tsx) projects `STORM_CELL_COUNT = 3` curved `640 × 360` canvas patches directly onto the inner sphere shell (`projectSphericalPatch`), reusing `generateBlockyShape` and `generateRandomFrame` from `glitchGenerators.ts` so every chamber glitch stays strictly $90^\circ$ orthogonal while sweeping around the user's field of view.
