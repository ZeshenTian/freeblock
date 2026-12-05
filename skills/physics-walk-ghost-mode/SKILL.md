---
name: physics-walk-ghost-mode
description: Add curb-tolerant dual-world Rapier3D first-person capsule walking, non-invasive three-mesh-bvh collision proxies, and a one-key Ghost Mode wall-clipping free-fly camera to any Three.js WebGPU/WebGL scene. Trigger when building walk-in 3D streets/interiors, solving sidewalk curb snagging, adding wall-sliding FPS movement, or implementing debug/flythrough Ghost Mode in Three.js.
license: MIT
---

# Curb-Tolerant Rapier3D Walking, Mesh BVH & Ghost Mode (Three.js WebGPU / WebGL)

Add **smooth first-person physical walking** that steps effortlessly over `16 cm` street curbs while blocking solid walls, counters, and street props—paired with a **zero-UI-coupling Ghost Mode (`G`) free-fly camera** and **`three-mesh-bvh` collision proxies** that bundle cleanly into static GitHub Pages sites with zero `.wasm` 404s.

## Reusable Modules in This Repo

- `client/world/mercer/walking.js` (`createWalking`, `navigationSurface`, `CURB_STEP_CLEARANCE`) — Dual-world Rapier3D trimesh collider (`groundWorld` + `obstacleWorld`), `floorAt(x, z)`, and `blocks(pos, radius, height)`.
- `client/world/mercer/open-doors.js` (`openDoors`, `openModuleDoors`, `openBankDoors`) — Pure Three.js idempotent doorway opener so interior entrances stay walkable without double-rotating leaves.
- `client/world/collider-bvh.js` (`colliderProxy`) — Revision-cached `three-mesh-bvh` proxy mesh that never mutates host materials, scene graph, or `raycast`.
- `client/world/ghost-mode.js` (`createGhostModeController`) — Standalone `G`-key wall-clipping free-fly controller with `WASD + E/Q/Space/C`, 3 speed tiers (`Slow 3.5` / `Cruise 8.5` / `Fast 18.0 m/s`), `Shift` 1.8× boost, and `isActiveGuard`.

## 10-Line Integration (Any Three.js Scene)

```js
import { createWalking } from './client/world/mercer/walking.js';
import { createGhostModeController } from './client/world/ghost-mode.js';

const walking = await createWalking(scene);
const floorY = walking.floorAt(player.x, player.z);
const blocked = walking.blocks({ x: nextX, y: floorY, z: nextZ }, 0.28, 1.68);

const ghost = createGhostModeController({
  camera,
  canvas: renderer.domElement,
  isActiveGuard: () => activeMode === 'walk',
});
// Per-frame: if (ghost.enabled) ghost.step(dt);
```

## Architecture Blueprint

1. **Dual-World Rapier3D for Zero Curb Snagging**:
   - Put **all** collidable meshes (road, sidewalks, interiors, walls, props) in `groundWorld` for `floorAt(x, z)` downward raycasts and a **raised step-tolerant capsule** (`y + CURB_STEP_CLEARANCE + stepHeight / 2`, where `CURB_STEP_CLEARANCE = 0.21 m`).
   - Put everything **except** `road_asphalt` and `sidewalk_concrete` in `obstacleWorld` for a **full-height capsule** (`radius = 0.28 m`, `height = 1.68 m`).
   - Result: `0.16 m` curbs never catch the player's feet, while walls, door jambs, counters, pillars, and street furniture block 100% reliably.
2. **Axis-Split Wall Sliding & Smooth Eye-Height Damping**:
   - Never freeze the player dead when moving diagonally into a wall. If `(x + dx, z + dz)` is blocked, independently test `(x + dx, z)` and `(x, z + dz)` so the player glides smoothly along facades and interior walls.
   - Smoothly damp camera `y` toward `floorY + eyeHeight` (`1 - Math.exp(-14 * dt)`) so crossing from road (`-0.16 m`) onto sidewalk (`0.00 m`) has zero vertical snap.
3. **Safe Exit from Ghost Mode (Anti-Wall-Trap Recovery)**:
   - Players frequently toggle Ghost Mode (`G`) off while floating mid-air or inside a wall.
   - Before handing control back to Walk Mode, test `floorAt(cam.x, cam.z)` and `!blocks(...)`. If invalid, spiral-search outward (`r = 0.4..14 m`, 16 angles) for the nearest legal ground point—falling back to the last known safe walk pose if completely out of bounds.
4. **Strict Key & Mode Scope Isolation**:
   - Always pass `isActiveGuard` into `createGhostModeController` and guard `WASD` / `G` / `[` / `]` / `E` / `Q` listeners so switching to Orbit, Lighting, Slots, or Auto-Nav modes never hijacks keys.
   - On mode exit, force `ghost.setEnabled(false)`, stop any active walkthrough tour, hide physics overlays, and release camera control cleanly.

## Non-Negotiable Engineering Guardrails

- **Use `@dimforge/rapier3d-compat` (not `@dimforge/rapier3d`) for static sites**: The `-compat` package embeds its WASM binary inline, so `esbuild` bundles it into a single `dist/app.js` with zero relative `.wasm` path issues on GitHub Pages subpaths (`/repo-name/`).
- **Always call `updateWorldMatrix(true, true)` before baking trimeshes**: Open doors *before* building Rapier trimesh colliders, then refresh world matrices—otherwise invisible closed door colliders will block open doorways.
- **Guard doorway opening with an idempotency flag**: Check `root.userData.__freeblockDoorsOpened || root.userData.__doorsOpened` so rebuilding walking colliders never rotates door leaves a second time.
- **Exclude debug overlays & skinned NPCs from trimeshes**: Skip `mesh.isSkinnedMesh` and any subtree marked `userData.ciwNavigationExcluded = true`, and always call `walking.dispose()` when tearing down or rebuilding colliders to avoid leaking WASM heap memory.
- **Keep `three-mesh-bvh` proxies non-invasive**: Cache `MeshBVH` in a `WeakMap` keyed by geometry revision and bind `geometry.boundsTree` only inside the proxy's `raycast` `try/finally` block so host rendering and raycasting stay untouched.
