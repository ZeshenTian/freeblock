---
name: webgpu-atmosphere-weather
description: "Use when adding real-time lighting, dynamic clouds/full-moon, flickering neon, wet-road planar reflections, rain ripples, or rain-to-snow accumulation to a Three.js (WebGPU / WebGL2) 3D scene—or when debugging inverted WebGPU reflections, AgX neon washout, PointLight frame freezes, snow leaking under overpasses, particle lens clipping, or stale headless WebGPU screenshots."
license: MIT
---

# WebGPU Atmosphere & Weather

Field notes for adding real-time lighting and weather (`Overcast ↔ Sunny`, `Dark Night ↔ Full Moon`, `Faint Sparks ↔ Flickering Neon`, `Dry → Damp → Rain → Snow`) to a Three.js (`r180+`, `three/webgpu` + `three/tsl`) scene on one GLB set, without shader recompiles.

**Out of scope:** 2D CSS themes, offline Cycles renders, or backend weather APIs.

## Split Controls Into 4 Separate `[0..1]` Axes

Don't cram time-of-day, clouds, street lights, and weather into one slider. Users cannot tell what a single drag is changing. Keep 4 independent TSL `uniform()` drivers updated in place (`0` allocations per frame):

1. **`weather` (`0 → 1`)**:
   - `0.00–0.16` dry matte asphalt
   - `0.16–0.36` dark wet sheen + planar reflections
   - `0.36–0.64` 3D rain streaks + puddles + concentric raindrop ripples
   - `0.64–1.00` rain fades out as 3D round snowflakes fall and snow builds up on sidewalks, props, and roads (leaving darker slushy tire ruts and suppressing puddle reflections underneath)
2. **`night_lights` (`0 → 1`)**: dark night with faint twinkling sparks → streetlights → shop interiors → flickering neon tubes synced with wet-road color reflections.
3. **`daylight` (`0 → 1`)**: thick overcast FBM clouds + flat light → clear blue sky + raking sun and hard shadows.
4. **`nightlight` (`0 → 1`)**: pitch-dark overcast night (`hemi <= 0.04`) → starry sky + sharp full-moon disk (`smoothstep(0.9985, 0.9992)`) + cool moonlight shadows. Keep street neon low (`~0.08`) so moonlight reads cleanly.

## Build Order (5 Steps)

1. **Allocate GPU rigs once at startup.** Bake two HDR PMREM maps (`day`, `dusk`) and blend them with `scene.environmentNode = mix(pmremTexture(day), pmremTexture(dusk), uNightEnvBlend)`. Mount `<= 14` `PointLight`s permanently, set `sun.shadow.autoUpdate = false` (flip `needsUpdate = true` only when sun/moon moves), allocate one `0.5×` `HalfFloatType` reflection `RenderTarget`, and pre-allocate instanced rain and snow meshes.
2. **Write the TSL sky dome.** Put a `BackSide` `MeshBasicNodeMaterial` (`depthWrite: false`, `fog: false`) centered on `camera.position`. Layer sky gradient, horizon glow, sun disk, tight full-moon disk + halo (`pow(88)` + `smoothstep(0.9985, 0.9992)`), hash stars, and a 3-octave drifting FBM cloud sheet that masks sun/moon/stars as `uCloudCover` rises.
3. **Wire ground and prop weather nodes.** Bake one world-XZ `DataTexture` (R = puddle basin, G = tire ruts, B = curb gutter, A = breakup noise). Build a feathered dry-shelter SDF (`smoothstep(0.0, 0.72)`) for overpasses and awnings and multiply wetness, puddles, ripples, and snow by it. Upgrade upward-facing props (`curbs`, `foliage`, `awnings`, `hydrants`) using `normalWorld.y.smoothstep(0.42, 0.82)` (`0.18..0.72` for `MASK` foliage with `depthWrite: true`).
4. **Sync lights, flicker, and AgX color.** Bucket emissives into `spark`, `spark_warm`, `lamp`, `interior`, and `neon`. Feed the exact same flicker wave (`evalNeonTubeFlicker`) into storefront signs, `PointLight.intensity`, and road bounce uniforms so puddles pulse in lockstep with the signs above them.
5. **Expose a JSON recipe and test on real GPU.** Support `exportRecipe()` / `importRecipe()` and URL query params (`?preset=`, `?axis=`, `?weather=`) so looks are shareable and reproducible.

## Non-Negotiable WebGPU Traps (Don't Cut Corners Under Deadline)

Even for a "quick demo", **never** take these shortcuts—every one breaks visibly on real WebGPU hardware:

- **Planar reflection UV:** Never sample `vec2(screenUV.x, 1.0 - screenUV.y)` when `mirrorCam` flips `pos.y`, `dir.y`, and `up.y`—it inverts the reflection. Always sample `screenUV.flipX()` + ripple slope offset, and restrict `mirrorCam.layers.set(REFLECTION_LAYER)` to macro silhouettes only.
- **AgX neon washout:** Never crank road neon bounce `> 1.5` or leave night `hemi > 0.12`—`AgXToneMapping` bleaches bright highlights to pale pastel white. Keep night fill low (`hemi <= 0.06`, `env <= 0.10`, `exposure ~ 0.92–0.96`), use pure spectral pigments (`#00c8ff`, `#ff0058`, `#7b00ff`), and soft-compress road bounce with `raw / (1 + 0.55 * raw)`.
- **PointLight stalls:** Never set `light.visible = false` or add/remove lights at runtime—Three.js WebGPU rebuilds `LightsNode` and freezes frames. Keep lights mounted and animate `light.intensity` down to `0`.
- **Fake flat snow:** Never lerp asphalt to solid white with a binary `step()` occlusion cutoff, and never leave mirror puddles active under snow. Subtract tire ruts (`-rut * 0.48`), pile snow along gutters (`+gutter * 0.42`), use a `0.72 m` feathered shelter SDF, and suppress wetness by `1 - smoothstep(0.25, 0.85, uSnowAccum)`.
- **Particle lens clipping:** Never spawn rain/snow in a box centered on `camera.position` or use octahedron flakes—particles will clip the camera lens as giant blobs. Enforce forward camera clearance (`>= 3.0 m` rain, `>= 4.5 m` snow) and use low-poly `SphereGeometry(0.03, 8, 6)` for snow.
- **Headless GPU capture:** Never call `compileAsync()` on reflection scenes or screenshot frame 1 immediately. Abort `https://**` CDNs, warm up with **2 spaced frames (`120–160 ms` apart)** before capturing baseline/PiP stills, and fail if the GPU reports `SwiftShader` or `llvmpipe`.

## Copy-Ready Shaders & Formulas

See [references/tsl-shaders-and-traps.md](references/tsl-shaders-and-traps.md) for the exact TSL sky, shelter SDF, wet reflection, tire-rut snow, flicker math, and Playwright Metal setup.
