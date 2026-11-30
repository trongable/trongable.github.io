# Chapter 15: Orthogonal Skatepark Mayhem, Ramp Boosters & Full-Wrap Marble Glitch

> **Timeline**: Milestone 15 (Pinch-Out Skatepark Arena & Full-Sphere Marble Glitching)  
> **Source Files**: [`src/features/about/math/marbleSkatepark.ts`](file:///c:/developer/trongable.github.io/src/features/about/math/marbleSkatepark.ts), [`src/features/about/scene/SkateparkArena.tsx`](file:///c:/developer/trongable.github.io/src/features/about/scene/SkateparkArena.tsx), [`src/features/about/shaders/ornamentMarbleShader.ts`](file:///c:/developer/trongable.github.io/src/features/about/shaders/ornamentMarbleShader.ts), [`src/features/about/hooks/useAboutPinchGesture.ts`](file:///c:/developer/trongable.github.io/src/features/about/hooks/useAboutPinchGesture.ts)  
> **Mathematical Rigor**: **High** (Parametric Ramp Surface Normals, Tangential Launch Kinematics, Spherical UV Glitch Wrapping)

---

## 1. Choreographed Pinch Transition

Pinching out (`scale >= 1.12`) or scrolling up in [`useAboutPinchGesture.ts`](file:///c:/developer/trongable.github.io/src/features/about/hooks/useAboutPinchGesture.ts) transforms `/about` from a quiet reading bio into a high-speed 3D skatepark without visual collisions:
1. **Pinch-Out**: `GravitationalBioText` scatters and flies outward (`uFlyProgress` expands vertices radially and lifts `z`), disables link hit-testing, and — after a brief beat so the typography clears the viewport — pulls the camera back to frame the full skatepark (`kickMarblesForMayhem` scatters settled piles into motion).
2. **Pinch-In**: Flies the bio text and social links cleanly back to reading position while **keeping `isSkateparkActive` active** so marbles continue launching beneath the bio.

---

## 2. Strictly Orthogonal Procedural Skatepark (`marbleSkatepark.ts`)

`generateSkateparkLayout(seed)` builds a deterministic, generously spaced `15.6m × 12.8m` arena centered at $(0, -2.3)$ (`x ∈ [-7.8, 7.8]`, `z ∈ [-8.7, 4.1]`) honoring the project's orthogonal aesthetic:
- **Center Cardinal Hub**: 4 outward-pointing accelerator pads (`N`, `S`, `E`, `W`) at `±1.15m` from center (`boostAccel = 78`, `targetSpeed = 12.6–13.0`).
- **Perimeter Border Rails**: 8 inward-pointing border strips lining all 4 walls (`isBorderPad = true`, `boostAccel = 72`) so marbles never stall along edges.
- **4 Cardinal Return Ramps + Procedural Quadrant Ramps**: Every ramp aligns strictly to `ORTHOGONAL_DIRS` (`[0,-1]`, `[0,1]`, `[1,0]`, `[-1,0]`) with minimum separation enforced by `isRampClear` / `isPadClear` and paired with aligned feeder pads behind low entry edges.

---

## 3. Concave Kicker Ramp Kinematics

Each ramp's deck profile is defined over normalized longitudinal coordinate $u \in [0, 1]$ (`0` = flush floor entry, `1` = raised launch lip):

$$h(u) = H \cdot u^{1.75}, \quad \frac{dh}{d\,\text{along}}(u) = \frac{1.75 \cdot H \cdot u^{0.75}}{L}$$

In [`marblePhysics.ts`](file:///c:/developer/trongable.github.io/src/features/about/math/marblePhysics.ts), when a marble enters a ramp's bounding corridor (`u ∈ [-0.02, 1.02]` and `|across| <= width/2 + 0.35r`):
1. **Surface Normal Projection**: Computes the analytic normal $\hat{n} = \frac{(-d_x s,\; 1,\; -d_z s)}{\sqrt{s^2 + 1}}$ from slope $s = \text{evaluateRampSlope}(\text{ramp}, u)$ and projects out inward velocity (`vDotN < 0`).
2. **Integrated Deck Booster**: Accelerates horizontal velocity along $(d_x, d_z)$ toward `targetSpeed = 13.5` and couples vertical launch velocity cleanly to the deck slope:
   $$v_y \leftarrow \max\!\big(v_y,\; (v_{\text{along}} + \Delta v) \cdot s\big)$$
   so marbles rocket cleanly off the curved lip at $u = 1$, while marbles hitting the vertical rear face (`u > 1.02`) rebound elastically off the back wall.

Accelerator pads (`acceleratorPads`) inject an immediate floor entry kick (`minEntryBoost`) and exponentially damp perpendicular drift (`vAcross * exp(-dt * 9.0)`) to snap marbles straight onto ramp runways.

---

## 4. Marble-Only Full-Sphere Cyber Glitch (`ornamentMarbleShader.ts`)

Instead of covering `/about` in fullscreen glitch blocks, glitch bursts target **1–4 random unique marbles** (`pickGlitchingMarbleIndices`) across all $360^\circ$ of longitude and latitude (`sphereLon = atan(lp.x, lp.z)`, `sphereLat = asin(lp.y)`):
- **16-Band Latitude Slice Shear**: Hashes `bandIdx = floor(sphereUv.y * 16.0)` to horizontally shear wrapped photo UVs (`mirrorRepeatUv`).
- **RGB Chromatic Split**: Samples `uMap` at `baseUv ± uGlitchOffset` for red/blue separation.
- **Full-Wrap Corruption Tiles & Scanlines**: Grids the sphere into $12 \times 8$ spherical cells (`tileCoord`) with theme tinting, color inversion, scanline modulation (`fract(sphereUv.y * 42.0)`), and optional distorted memory-photo blending (`uGlitchMap`).
