# Chapter 14: Gravitational Bio Typography, Floor Lensing & Marble Sleep Physics

> **Timeline**: Milestone 14 (`/about` Gravitational 3D Bio, Floor Lensing & Zero-Jitter Marble Pile)  
> **Source Files**: [`src/features/about/shaders/bioTextShader.ts`](file:///c:/developer/trongable.github.io/src/features/about/shaders/bioTextShader.ts), [`src/features/about/scene/MeshFloor.tsx`](file:///c:/developer/trongable.github.io/src/features/about/scene/MeshFloor.tsx), [`src/features/about/math/marblePhysics.ts`](file:///c:/developer/trongable.github.io/src/features/about/math/marblePhysics.ts), [`src/features/about/hooks/useMarbleTiltSensor.ts`](file:///c:/developer/trongable.github.io/src/features/about/hooks/useMarbleTiltSensor.ts)  
> **Mathematical Rigor**: **Extreme** (Gaussian Gravitational Displacement, Derivative Screen-Space Adaptive Sharpening, Rigid-Body Pile Contact Latching, Sleep-State Hysteresis)

---

## 1. The `/about` Physical Playground

Rather than a static text page, `/about` renders three coupled WebGL layers inside `AboutSceneCanvas`:
1. **Gravitational Bio Plane** (`GravitationalBioText`): Dynamic `<canvas>`-rasterized typography projected onto a subdivided 3D mesh that warps outward under pointer proximity.
2. **Lensed Wireframe Floor** (`MeshFloor`): A subdivided `0.75`-unit `lineSegments` plane with Gaussian radial displacement (`convex`, `concave`, or `off`) coupled to a cursor gravity well.
3. **14 Rolling Photo Marbles** (`MarbleCascade` + `marblePhysics.ts`): Rigid-body spheres carrying calibrated sRGB personal photographs that drop onto the floor, roll toward the camera, collide elastically, react to phone tilt/shake, and settle cleanly into a zero-jitter foreground pile.

```mermaid
flowchart TD
    Pointer["Pointer / Touch Raycast on Floor & Bio"] --> BioSwell["BIO_TEXT_VERTEX_SHADER (Gaussian Z-Bulge + Radial Lensing)"]
    Pointer --> FloorLens["FLOOR_VERTEX_SHADER (Gaussian Y-Warp)"]
    Pointer --> Well["stepMarblePhysics (Radial Gravity Well Force)"]
    BioSwell --> Sharp["BIO_TEXT_FRAGMENT_SHADER (fwidth Adaptive Sharpening)"]
    Well --> Pile["Pile Contact Latch + Per-Body Sleep State"]
```

---

## 2. Gravitational Bio Typography & Adaptive Text Sharpening

### 2.1 Gaussian Bulge & Radial Lensing
In `BIO_TEXT_VERTEX_SHADER`, the aspect-corrected UV distance from the cursor `uSwellCenter` drives a smooth Gaussian bell mimicking a gravitational lens behind the text plane:

$$s(\vec{u}) = s_0 \exp\!\left(-\frac{d^2}{2 r^2}\right), \quad d = \sqrt{\big((u_x - c_x) \cdot \alpha\big)^2 + (u_y - c_y)^2}$$

Vertices displace outward toward the camera by $z' = z + s \cdot B_{\max}$ and expand radially near the apex via `(1.0 - smoothstep(0.0, r * 1.85, d)) * uRadialLensing`.

### 2.2 Why Global Sharpening Failed & Adaptive `vSwell` Blending
Applying a uniform `smoothstep` alpha threshold across the whole text plane made flat resting glyphs look harsh and aliased, whereas leaving raw texture alpha blurred stretched glyphs at the peak of the gravitational bulge. `BIO_TEXT_FRAGMENT_SHADER` resolves both using screen-space derivatives (`fwidth`) gated by local `vSwell`:

```glsl
float edge = clamp(fwidth(rawA) * 0.65, 0.015, 0.22);
float sharpA = smoothstep(0.45 - edge, 0.50 + edge, rawA);
float swellSharpness = clamp(vSwell * 2.5, 0.0, 1.0) * clamp(uTextSharpness, 0.0, 1.0);
float contentAlpha = mix(rawA, sharpA, swellSharpness);
```

Flat text (`vSwell == 0`) retains smooth anti-aliased texture alpha (`rawA`), while vertices actively warped by the gravitational field smoothly transition to razor-sharp derivative edges.

---

## 3. Coupled Floor Lensing & Cursor Gravity Well

`MeshFloor.tsx` subdivides its grid into `0.75`-unit segments (`halfW = 16`, `z ∈ [-18, 10]`) so `FLOOR_VERTEX_SHADER` can bend grid lines smoothly around `uCursorXZ`:

$$\Delta y = \sigma_{\text{lens}} \cdot A_{\text{cursor}} \cdot S_{\text{lens}} \exp\!\left(-\frac{\|\vec{p}_{xz} - \vec{c}_{xz}\|^2}{2 r_{\text{lens}}^2}\right)$$

where $\sigma_{\text{lens}} \in \{+1, -1\}$ (`convex` vs `concave`). Simultaneously, `stepMarblePhysics` applies the matching radial force field ($\text{sign} = -1$ repels away from a convex hill; $\text{sign} = +1$ attracts into a concave well), waking any sleeping marble whenever $\exp(-d^2 / (2 r^2)) > 0.15$.

---

## 4. Curing Pile Churn: Contact Latch & Per-Body Sleep State

### 4.1 The Back-Row Conveyor Churn Bug
When 14 marbles piled up in narrow mobile viewports, back-row marbles came to rest behind `MARBLE_PILE_START_Z` (`1.15`). Because the forward conveyor motor originally checked only `if (z < pileStartZ)`, it kept driving back-row marbles continuously into the front row every frame — causing perpetual lateral squeezing, popping, and micro-jitter.

### 4.2 Pile-Contact Propagation & Sleep Hysteresis
[`marblePhysics.ts`](file:///c:/developer/trongable.github.io/src/features/about/math/marblePhysics.ts) introduces two state latches on every `MarbleBodyState`:
1. **Pile Membership Latch (`hasJoinedPile`)**: Latches `true` either on crossing `z >= pileStartZ` or on colliding with *any* marble already in the pile (`if (a.hasJoinedPile || b.hasJoinedPile) { a.hasJoinedPile = true; b.hasJoinedPile = true }`). Once latched, the forward conveyor motor shuts off permanently for that marble.
2. **Resting Contact Damping & Per-Body Sleep (`isSleeping`)**: Low-velocity collisions (`-velAlongNormal <= 0.75`) switch to zero restitution ($e = 0$) with tangential/vertical damping (`0.72` horizontal, `0.85` vertical). Once a latched marble stays calm ($\sqrt{v_x^2 + v_z^2} < 0.14$ and $|v_y| < 0.30$) for `SLEEP_SETTLE_SECONDS = 0.35s`, `isSleeping` locks velocities to zero and skips gravity integration (`0.000000` frame-to-frame delta).

Sleeping bodies wake cleanly on `knockMarble`, active gravity-well overlap, energetic neighbor impacts (`impactSpeed > 0.28`), phone shake, or tilt exceeding the handheld deadzone (`±8°` on `gamma`, `±9°` on `beta` in [`useMarbleTiltSensor.ts`](file:///c:/developer/trongable.github.io/src/features/about/hooks/useMarbleTiltSensor.ts)).
