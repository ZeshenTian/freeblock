---
name: webgpu-atmosphere-weather
description: "Use when adding real-time interactive lighting, dynamic sky/clouds/full-moon, flickering vivid neon, wet road planar reflections, rain ripples, or rain-to-snow accumulation to a Three.js (WebGPU / WebGL2) 3D scene—or when debugging inverted WebGPU reflections, AgX neon pastel washout, PointLight frame freezes, snow leaking under overpasses, foreground particle lens clipping, or bright/stale headless WebGPU screenshots."
license: MIT
---

# WebGPU Atmosphere & Weather

Practical playbook for adding **4-axis real-time drag-to-light & weather** (`Overcast↔Sunny`, `Pitch Dark↔Full Moon`, `Faint Sparks↔Flickering Neon`, `Dry→Damp→Rain→Snow`) to any Three.js (`r180+`, `three/webgpu` + `three/tsl`) 3D scene with zero shader recompiles and zero extra GLB exports.

**Out of scope:** 2D canvas/CSS themes, offline Blender Cycles renders, or backend weather APIs.

## Core Architecture: 4 Decoupled Uniform Axes

Do **not** mash time-of-day, clouds, city lights, and weather into one monolithic slider—viewers and lookdev artists cannot tell what a single drag is changing. Split control into **4 independent `[0..1]` axes** driving live TSL `uniform()` nodes in place (`0` GPU memory allocations per drag):

1. **`daylight` (`0 → 1`)**: Heavy overcast grey clouds + muted diffuse light → parting procedural FBM clouds + deep blue sky + raking directional sun & sharp architectural shadows.
2. **`nightlight` (`0 → 1`)**: Pitch-dark overcast night (`hemi <= 0.04`) → clear starry indigo sky + crisp circular full moon disk (`smoothstep(0.9985, 0.9992)`) + cool directional moonlight shadows. Keep artificial street neon quiet (`~0.08`) so moonlight owns the contrast.
3. **`night_lights` (`0 → 1`)**: Deep velvet midnight with faint twinkling distant sparks (`spark` / `spark_warm` tiers) → staggered awakening (`lamp` → `interior` → `neon`) culminating in electrical ballast tube flicker synced across emissive signs, `PointLight` pools, and wet-road color reflections.
4. **`weather` (`0 → 1`)**: Continuous 4-stage physical progression on one slider:
   - `0.00–0.16`: Dry street (`wetness = 0`, matte roughness)
   - `0.16–0.36`: Damp sheen & dark wet charcoal asphalt + subtle planar reflections
   - `0.36–0.64`: Heavy 3D falling rain streaks + open-sky puddles + animated concentric TSL raindrop ripples
   - `0.64–1.00`: Seamless rain-to-snow handoff (`rainOut` crosses `snowIn`) → drifting 3D round snowflakes + progressive snow accumulation on roads (with darker slushy tire-track ruts), sidewalks, foliage, and upward-facing props—while suppressing puddle reflections underneath snow.

## 5-Step Implementation Workflow

1. **Pre-allocate all GPU rigs once at init**
   - Build dual HDR PMREM environments (`day` + `dusk`) and blend them continuously via `scene.environmentNode = mix(pmremTexture(day), pmremTexture(dusk), uNightEnvBlend)`.
   - Pre-mount a fixed pool of `PointLight`s (`<= 14`, never toggle `.visible`), one `DirectionalLight` with `shadow.autoUpdate = false` (set `needsUpdate = true` only when sun/moon direction moves), a `0.5×` `HalfFloatType` planar reflection `RenderTarget`, and pre-allocated `InstancedMesh` rain + snow systems.
2. **Build the TSL procedural sky dome**
   - Render on a `BackSide` `MeshBasicNodeMaterial` (`depthWrite: false`, `fog: false`) centered on `camera.position` each frame.
   - Layer: vertical horizon-to-zenith gradient → directional horizon glow → sun disk/halo → crisp circular moon disk + tight halo (`pow(88)` + `smoothstep(0.9985, 0.9992)`) → subtle hash starfield → 3-octave drifting `tslCloudFbm` cloud canopy that naturally masks sun, moon, and stars as `uCloudCover` rises.
3. **Upgrade ground & prop materials with shared TSL weather nodes**
   - Bake a static world-XZ drainage/rut/gutter `DataTexture` once (R = puddle basin, G = tire-track ruts, B = curb gutter, A = organic mid-noise).
   - Compute a soft **dry-shelter SDF mask** (`exposed = min(smoothstep(0, 0.72, boxSDF))`) for overpasses, awnings, and bus shelters. Gate puddles, rain ripples, wetness, and snow coverage by `exposed` so sheltered zones stay realistically dry with soft feathered edges (never hard `step()` seams).
   - Upgrade upward-facing props (`curbs`, `foliage`, `awnings`, `hydrants`, `road paint`) using `normalWorld.y.smoothstep(0.42, 0.82)` (`0.18..0.72` for `MASK` foliage with `depthWrite: true`).
4. **Wire tiered lights, synchronized flicker & AgX-safe vivid neon**
   - Classify emissives into `spark`, `spark_warm`, `lamp`, `interior`, and `neon` (`neon_cyan`, `neon_magenta`, `neon_amber`, `sign`) with deterministic name-hashed phases.
   - Drive road color bounce (`uStoreFlicker`, `uBarFlicker`, `uVioletFlicker`) from the **exact same** `evalNeonTubeFlicker(t, phase, strength)` function as the storefront signs and `PointLight`s so puddles flicker in lockstep with the signs above them.
5. **Verify on real hardware WebGPU & ship a live JSON recipe**
   - Export/import a schema-versioned recipe (`{ schema, focusMode, daylightLevel, nightlightLevel, nightLightsLevel, weatherLevel }`) and URL query bindings so any user can play, save, and share looks in one click.

## Critical WebGPU / TSL Traps (Never Violate)

| Trap | Wrong Approach (Breaks in r180 WebGPU) | Proven Fix |
| --- | --- | --- |
| **Planar reflection UV** | `vec2(screenUV.x, sub(1.0, screenUV.y))` — flips/inverts reflection when `mirrorCam` flips `pos.y`, `dir.y`, and `up.y` | Sample `screenUV.flipX()` + subtle normal ripple offset, clamped to `[0.002, 0.998]`. Restrict `mirrorCam.layers.set(REFLECTION_LAYER)` to macro silhouettes only. |
| **AgX neon pastel washout** | Cranking linear road bounce `> 1.5` + high night ambient fill (`hemi > 0.12`) — AgX rolls bright highlights to milky pastel white | Keep night fill deep (`hemi <= 0.06`, `env <= 0.10`, `exposure ~ 0.92–0.96`), use pure spectral pigments (`#00c8ff`, `#ff0058`, `#7b00ff`), and soft-compress road neon bounce via `raw / (1 + 0.55 * raw)`. |
| **PointLight freezes** | Toggling `light.visible` or adding/removing lights at runtime — stalls `LightsNode` WGSL recompilation | Keep `<= 14` mounted lights permanently and animate `light.intensity` down to `0`. |
| **Flat white snow plane** | Pure white lerp + hard `step()` occlusion edge + leaving wet mirror reflections active | Subtract tire-track ruts (`-rut * 0.48`), add curb drift (`+gutter * 0.42`), use soft shelter SDF feather (`0.72 m`), and multiply wetness/puddles by `1 - smoothstep(0.25, 0.85, uSnowAccum)`. |
| **Lens-clipping particles** | Spawning rain/snow centered on `camera.position` (`-20..+20`) or using octahedron flakes | Enforce minimum forward clearance ahead of the camera lens (`>= 3.0 m` rain, `>= 4.5 m` snow) or discard inside a camera-radius sphere, and use smooth low-poly `SphereGeometry(0.03, 8, 6)` for snowflakes. |
| **Stale/hung headless GPU shots** | Calling `compileAsync()` on reflection scenes, leaving external CDNs unblocked, or taking screenshot on frame 1 | Abort `https://**` CDN requests in headless scripts, warm up with **2 spaced frames (`~120–160 ms` apart)** before capturing baseline/PiP stills, and reject software renderers (`SwiftShader`/`llvmpipe`). |

## Detailed TSL Code Patterns & Formulas

Read [references/tsl-shaders-and-traps.md](references/tsl-shaders-and-traps.md) when implementing the TSL sky dome, wet-road reflection + snow shader, shelter SDF, flicker wave, or headless Metal WebGPU verification script.
