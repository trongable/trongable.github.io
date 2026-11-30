# Chapter 10: Cerebro 3D Chamber, Spherical Lattices & Camera-Relative Flight

> **Timeline**: Milestone 10 (`/gallery` Cerebro 3D Chamber & Terminal CLI)  
> **Source Files**: [`src/features/gallery/data/galleryLayout.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/data/galleryLayout.ts), [`src/features/gallery/chamber/CerebroChamber.tsx`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/CerebroChamber.tsx), [`src/features/gallery/chamber/useChamberInput.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/useChamberInput.ts), [`src/features/gallery/chamber/usePanelMotion.ts`](file:///c:/developer/trongable.github.io/src/features/gallery/chamber/usePanelMotion.ts)  
> **Mathematical Rigor**: **High** (Spherical Coordinate Packing, Frustum Angular Coupling, Camera-Relative SE(3) Interpolation, Asymmetric Directional Motion Blur)

---

## 1. Architectural Vision: Stepping Inside the Sphere

Instead of rendering `/gallery` as a flat CSS masonry grid, the camera sits at the origin $(0, 0, 0)$ inside a surrounding 3D wireframe sphere (`CerebroSphereWall`) of radius $R$ (`DEFAULT_GALLERY_CHAMBER_PARAMS.sphereRadius`), surrounded by **60 interactive media panels** (29 videos and 31 photographs) arranged across 4 spherical latitude tiers (`upper`, `upper-mid`, `lower-mid`, `lower`).

```mermaid
flowchart TD
    Cam["Camera at Origin (0, 0, 0)"] --> Input["useChamberInput (1:1 Drag + Inertia + Wheel + WASD)"]
    Input --> Orbit["ChamberCameraController (Yaw / Pitch Orbit)"]
    Cam --> Sphere["4-Tier Spherical Lattice (60 Panels)"]
    Sphere --> Select["Panel Selected"]
    Select --> Flight["Camera-Relative SE(3) Flight (fp: 0 -> 1)"]
    Select --> Scatter["Neighbor Radial Scatter + Fade"]
    Flight --> Theater["GalleryTheaterOverlay (2D Media Viewer)"]
```

---

## 2. Four-Tier Spherical Lattice & Closed $360^\circ$ Seam Avoidance

### 2.1 Equatorial-First Tier Distribution
To accommodate an arbitrary catalog size $N$ without leaving sparse gaps near the equator where circumference is largest, `layoutGalleryTiers` assigns $\lfloor N / 4 \rfloor$ items to each of the 4 tiers and distributes the remainder $r = N \bmod 4$ to the equatorial rows first (`upper-mid` for $r \ge 1$, `lower-mid` for $r \ge 2$, `upper` for $r \ge 3$).

Each tier has a vertical row multiplier $f \in \{1.5, 0.5, -0.5, -1.5\}$. Rather than using raw linear $y$-offsets (which would distort panel spacing across radii), `computePanelSphericalAngles` converts row separation $s_{\text{row}}$ into an elevation angle $\phi$ normalized against the reference chamber radius $R_0 = 5.5$:

$$\phi = \arcsin\!\left(\operatorname{clamp}\!\left(\frac{f \cdot s_{\text{row}}}{R_0}, -0.95, 0.95\right)\right)$$

### 2.2 Closed-Ring Azimuth Packing
When `arcDegrees < 360`, panels span $\left[-\frac{A}{2}, +\frac{A}{2}\right]$ endpoint-to-endpoint. However, when the gallery expanded to a full $360^\circ$ surround, placing panels at $0$ and $n-1$ endpoints caused the first and last panels to collide at the $\pm 180^\circ$ seam. `computePanelAzimuthDeg` resolves this with half-slot centering:

$$\theta_k = \begin{cases} -180^\circ + \dfrac{k + 0.5}{n} \cdot 360^\circ, & \text{if } A \ge 360^\circ \\ -\dfrac{A}{2} + \dfrac{k}{n - 1} \cdot A, & \text{if } A < 360^\circ \end{cases}$$

Positioning on the inward-facing sphere then maps $(\theta, \phi)$ into Cartesian coordinates:

$$\vec{P}(R, \theta, \phi) = \begin{pmatrix} R \cos\phi \sin\theta \\ R \sin\phi \\ -R \cos\phi \cos\theta \end{pmatrix}$$

and orients each panel inward via `dummy.lookAt(0, 0, 0)`.

---

## 3. Exact 1:1 Pointer Drag Coupling

Hardcoded drag sensitivities feel sluggish on wide monitors and twitchy on portrait phones. `computeFovMetrics` couples pixel deltas directly to the camera's live vertical field of view ($\text{FOV}_y = 46^\circ$) and aspect ratio $\alpha = W / H$:

$$\text{FOV}_x = 2 \arctan\!\left(\tan\!\left(\frac{\text{FOV}_y}{2}\right) \cdot \alpha\right), \quad \text{FOV}_{\text{horiz}} = \max(\text{FOV}_x, \text{FOV}_y)$$

Moving the pointer by $(\Delta x, \Delta y)$ pixels rotates the camera by the exact angular arc matching the viewport projection, keeping the grabbed panel locked under the finger or cursor. A $4\text{ px}$ deadzone separates stationary clicks from drags, while pointer release preserves smoothed angular velocity for damped fling inertia.

---

## 4. Camera-Relative $SE(3)$ Flight & Full-Screen Sizing

### 4.1 Tracking the Active Camera Frame
A hardcoded foreground target such as $(0, 0, -2.15)$ fails as soon as the user pans away from $\theta = 0$. Inside `usePanelMotion`, the fly-in destination is transformed into world space every frame using the live camera matrix `camera.matrixWorld` with zero allocations:

```typescript
scratchCenterPos.set(0, 0, -2.15).applyMatrix4(camera.matrixWorld)
groupRef.current.position.lerpVectors(scratchScatterPos, scratchCenterPos, fp)
groupRef.current.quaternion.slerpQuaternions(scratchRestOrWallQuat, camera.quaternion, fp)
```

### 4.2 Exact Viewport-Fit Scaling at $d = 2.15$
At flight completion ($f_p = 1$), the panel sits $2.15$ units ahead of the camera. Its visible frustum dimensions are:

$$H_{\text{frustum}} = 2 \cdot 2.15 \cdot \tan\!\left(\frac{\text{FOV}_y}{2}\right), \quad W_{\text{frustum}} = H_{\text{frustum}} \cdot \alpha$$

To frame both landscape videos and portrait photographs identically to `GalleryTheaterOverlay` (`90%` width cap, `80%` height cap), `usePanelMotion` computes:

$$H_{\text{target}} = \min\!\left(\frac{0.90 \cdot W_{\text{frustum}}}{\text{aspect}_{\text{item}}},\; 0.80 \cdot H_{\text{frustum}}\right), \quad s_{\text{full}} = \frac{H_{\text{target}}}{H_{\text{panel}}}$$

Meanwhile, non-selected panels scatter radially outward by `radialMult = 1.0 + ep * 3.5` and fade smoothly into darkness (`scatterFade`) while `CerebroSphereWall` dims in lockstep.

---

## 5. Directional Surface Motion Blur

Fast 3D rotational flings can strobe discrete panels. Instead of an expensive full-screen post-processing pass, `usePanelMotion` projects each panel's frame-to-frame camera-local angular displacement into its own tangent plane (`computePanelSurfaceBlur`) and drives a `vec2 uBlurVec` uniform in `SCREEN_FRAGMENT_SHADER`. The shader integrates a 10-tap asymmetric front-weighted directional blur along the trailing motion vector:

$$w_i = 1.0 - 0.65 \cdot \frac{i}{9}, \quad \vec{C}_{\text{blur}} = \frac{\sum_{i=0}^{9} w_i \, \text{sample}(\vec{u} + \vec{v}_{\text{blur}} \cdot \frac{i}{9})}{\sum_{i=0}^{9} w_i}$$

Whenever $|\vec{v}_{\text{blur}}|^2 < 10^{-6}$, the shader exits early to a single crisp texture fetch with zero overhead at rest.
