# Visual Craft, WebGPU/TSL, Physics & Real-GPU QA Notes

Reference for Step 5 and runtime engineering in `web-3d-world`.

## 1. Visual Craft & Asset Tiers

Prove lookdev on a **40–50 m vertical slice** (1 corner building, 1 hero curb vehicle, 1 finished sidewalk, 1 walk-in look-in, final lighting) before scaling to a full block.

**Asset Tiers:**
- **Tier 1 (Best):** Sculpted modules or high-craft CC0/licensed GLBs (Meshopt/Draco).
- **Tier 2 (Custom):** Real Blender curved/lofted/subsurf geometry (wheel arches, glass A/B/C pillars, spoked rims, branching trunks + `MASK` leaf cards).
- **Tier 3 (Primitives/Extrusions):** Only for straight masonry, curbs, trusses, shelves, and boxy props—never hero cars or sphere trees.

**Architecture & Lighting:**
- Exterior: `15–25 cm` recessed window/storefront reveals with sills, lintels, mullions, cornices, and clean threshold bulkheads (no flat 4 cm quads, no z-fighting).
- Interior: real textured finishes (brick, tile, wood, plaster with normal+roughness), `10–15 cm` baseboards, ceiling coves, door hardware, and visible lit depth from the street.
- Materials: match physical UV scale (~7 cm brick, ~40–60 cm paver), add subtle `0.4–0.8 m` ground contact grime, and vary puddle roughness.
- Lighting: `THREE.AgXToneMapping`, low ambient/hemisphere fill at dusk/night so shadows stay rich, warm/cool practical pools, downward-aimed car headlamps.

## 2. Three.js WebGPU & TSL Recipes

- **Strict modern imports:** Import only from `three/webgpu` and `three/tsl`; use `RenderPipeline` and `Timer`. Avoid legacy `ShaderMaterial`, `EffectComposer`, `onBeforeCompile`, `PostProcessing`, `THREE.Clock`, and `PCFSoftShadowMap`.
- **Warmup without stalls:** Run **2 initial warmup frames** instead of calling `renderer.compileAsync(scene, camera)` blindly on MRT or planar-reflection scenes.
- **WebGPU → WebGL2 fallback (`<= 3.0 s`):** Guard `navigator.gpu.requestAdapter()` with a `~1600 ms` timeout (`3000 ms` total). On timeout/failure, **remove and replace the `<canvas>` DOM element** before `new WebGPURenderer({ canvas: freshCanvas, forceWebGL: true })`. Reusing a WebGPU-probed canvas fails silently.
- **No `PointLight.visible` toggling:** In Three.js WebGPU (`r180+`), toggling `.visible` recompiles `LightsNode` and freezes frames. Keep a fixed light pool (`<= 14–16`) and set `light.intensity = 0`.
- **Environment & derivative normals:** Bind `scene.environmentNode = pmremTexture(...)` explicitly. If applying view-space derivative normal upgrades under native MSAA, scope them only to the target base street mesh—upgrading tangent-edited interior modules can turn `mat_road_asphalt` black.
- **Interior fog seal (`outdoorMask`):** Compute a world-space AABB signed-distance mask (`[0..1]`, `~0.5 m` doorway feather) across walk-in rooms in TSL and multiply exterior fog/haze and volumetric streetlamp cones by `outdoorMask`.
- **Dry shelters & reflection whitelist:** Pass awning/overpass footprints into wet-road TSL nodes to suppress reflections underneath. Put only macro silhouettes (sky, facades, signage, overpass, hero cars) on `REFLECTION_LAYER`; exclude interior furniture, small props, and pedestrians.
- **Draw calls & disposal:** Batch static meshes by material, bake minor prop colors into vertex colors, set `sunLight.shadow.autoUpdate = false`, cull dense interior props `> 35 m`, and use one instanced quad for contact shadows. On hot-swap, traverse and dispose every geometry, material, texture, and `ImageBitmap` (`texture.source?.data?.close?.()`), asserting `renderer.info.memory` delta `=== 0`.

## 3. Rapier3D Walk/Drive Physics & Input Focus

- **Room shells:** Walls `>= 0.28 m`, roof overhang `+0.15 m`, and **`45°` beveled doorway jamb colliders**.
- **Character controller:** `offset = 0.015`, `enableAutostep(0.18, 0.25, true)` (climbs 16 cm curbs cleanly), `enableSnapToGround(0.35)`, `setApplyImpulsesToDynamicBodies(false)`. Filter downward `floorAt` raycasts to `role === 'floor'` so low tables or cars aren't treated as walkable ground.
- **Walk ↔ Drive:** Destroy the walk capsule collider immediately when entering a vehicle. On exit, test spawn points in order (`driver-left -> passenger-right -> rear -> front`) via `intersectionsWithShape` before respawning the capsule.
- **HUD focus release:** When closing any debug panel or modal, run `document.activeElement?.blur()` then `canvas.focus()` so `WASD` works right away.

## 4. Real-GPU QA, Video Checks & Independent Review

- **Hardware GPU only:** Query CDP `SystemInfo.getInfo` in Playwright and fail if the renderer matches `SwiftShader`, `Software`, `llvmpipe`, or `Basic Render Driver`.
- **Key checks:** WebGL2 fallback first frame `< 3.5 s` (call `page.bringToFront()`), zero interior fog/sun leaks, `renderer.info.memory` delta `=== 0` across swaps, and `waitForFunction` position polling instead of `waitForTimeout` sleeps.
- **Video QA:** Run FFmpeg `blackdetect` + `freezedetect` on every demo recording and inspect a stitched `contact-sheet.png` by eye.
- **Independent review:** Before merging, have a read-only independent reviewer check the module spec, 6+ reference images, full-res renders, and GLB audit. Reject boxy, flat, milky, z-fighting, or blown-out scenes even when all automated tests pass.
