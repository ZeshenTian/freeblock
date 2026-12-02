---
name: web-3d-world
description: "Use when building, planning, polishing, or debugging modular 3D web worlds, walk-in interiors, or Blender-to-Three.js (WebGPU/WebGL2) GLB pipelines—including UV collapse, dark flat-wall shading arcs, fog bleeding indoors, PointLight freezes, WebGL2 fallback failures, hot-swap memory leaks, or software-renderer QA."
license: MIT
---

# Web 3D World

Practical playbook for building modular 3D web worlds with Blender + Three.js (WebGPU / WebGL2).

**Out of scope:** 2D web apps, SVG/Canvas charts, dashboards, backend APIs, or SQL schemas. If asked to use this skill on those, say it doesn't apply and handle the task normally.

## How to Build a World (5 Steps)

Start with one **40–50 m vertical slice**, not a whole district in one script. Split into **1 base street** (`slot_*` empties + `street-slots.json` with `position`, `rotation`, and `W × D × H`) plus **N independent walk-in buildings** (one git worktree/branch per building).

1. **Lock the coordinate contract** — glTF 2.0 (`+Y` up, `1 unit = 1 m`). Every building's `[0, 0, 0]` sits at the center of its front doorway threshold (`Y = 0` flush with sidewalk, `Z = 0` facade plane, `+Z` street, `-Z` interior). Keep **one geometry/PBR set** and switch Day/Dusk/Rain at runtime (`0` GPU memory delta).
2. **Approve 6-angle references before writing 3D code** — Walk-in building: 6 views ending with **#6 cutaway isometric floorplan** as the layout blueprint. Base street: 6 views starting with **#1 45° aerial masterplan**, plus **+1 wet dusk mood target**. Skip sterile mock-ups; ground in real street photography.
3. **Model cleanly in isolated branches** — Walls `>= 0.28 m`, roof overhang `>= +0.15 m`, `45°` beveled doorway jambs with checked clear width/height, `15–25 cm` recessed window reveals (sills, lintels, mullions), and textured interior walls (baseboards, trim, light pools). When running parallel Vite previews, report the exact active port, preview URL, and HUD title.
4. **Audit the GLB before taking screenshots** — Check: `0%` collapsed bevel UVs, flat-shaded flat walls + MikkTSpace tangents, `100%` normal+roughness wiring on non-emissive surfaces, protected runtime names (`slot_*`, `proxy_*`, `door_*`, `light_cove`, `emissive_neon_*`, `glass_storefront`, `mat_road_asphalt`, `mat_sidewalk_concrete`, `roof_ceiling_group`), `MASK + depthWrite = true` foliage, single-sided low-haze glass, and doorway clearance.
5. **Verify on a real GPU and review visuals separately** — 60 FPS and 0 console errors don't make a flat or boxy scene shippable. Reject `SwiftShader`/`llvmpipe` via CDP `SystemInfo.getInfo`, compare all 6 cameras side-by-side (`>= 8/10`), run FFmpeg `blackdetect` + `freezedetect` plus a manual contact-sheet check on demo videos, and do one read-only independent review before merging.

## Rules That Save Hours

- **No box-stacked hero assets:** Use real sculpted/CC0 GLBs (Tier 1) or curved/lofted Blender geometry + branching `MASK` leaf cards (Tier 2) for cars, trees, and hero furniture. Primitives are only for straight walls, curbs, trusses, shelves, and boxy props.
- **No separate Day/Dusk/Rain GLBs:** Drive atmosphere with runtime uniforms, `SkyMesh`, PMREM, `THREE.AgXToneMapping`, low dusk/night ambient fill, `shadow.autoUpdate = false`, and `<= 14–16` dynamic point lights.
- **Modern Three.js WebGPU imports:** Use `three/webgpu`, `three/tsl`, `RenderPipeline`, and `Timer` (not `ShaderMaterial`, `EffectComposer`, `onBeforeCompile`, or `Clock`). Run **2 warmup frames** instead of calling `compileAsync()` blindly on MRT/reflection scenes.
- **Don't toggle `PointLight.visible`:** It stalls Three.js WebGPU; keep lights mounted and animate `light.intensity = 0`.
- **Replace `<canvas>` on WebGL2 fallback:** Timeout `requestAdapter()` (~1.6 s / 3 s total), remove the touched `<canvas>`, and mount a fresh `<canvas>` before `new WebGPURenderer({ canvas: freshCanvas, forceWebGL: true })`.
- **Keep outdoor effects outdoors:** Mask fog and volumetric streetlamps with a world-space AABB `outdoorMask` (`~0.5 m` doorway feather), use dry-shelter masks under awnings/overpasses, and restrict planar reflections to a `REFLECTION_LAYER` whitelist (sky, facades, signage, overpass, hero cars—no interior props).
- **Clean hot-swaps & focus:** On module swap, traverse and dispose geometries, materials, textures, and `ImageBitmap` (`renderer.info.memory` delta `=== 0`). When closing any HUD/drawer, call `document.activeElement?.blur()` then `canvas.focus()`.

## Reference Notes (Read When Needed)

- **Pipeline, 6+1 ref lists, slot contract & 8 Blender/GLB traps:** [references/pipeline-and-glb.md](references/pipeline-and-glb.md)
- **Visual craft details, WebGPU/TSL recipes, Rapier3D walk/drive & real-GPU QA:** [references/webgpu-and-qa.md](references/webgpu-and-qa.md)
