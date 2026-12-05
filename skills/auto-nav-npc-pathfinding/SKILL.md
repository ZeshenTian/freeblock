---
name: auto-nav-npc-pathfinding
description: Add zero-bake 3D scene scanning, spatial-hashed A* walk-grid pathfinding, and a natural motion-capture human guide NPC with doorway-safe follow camera to any Three.js WebGPU/WebGL scene. Trigger when building walk-in 3D streets/interiors, click-to-move characters, NPC guiding/escort behaviors, or automatic navmesh-free obstacle avoidance in Three.js.
license: MIT
---

# Auto-Nav 3D Scene Scanner & Natural Human NPC Pathfinding (Three.js WebGPU / WebGL)

Drop raw Three.js scenes (`.glb`, procedural blockouts, or hot-swappable buildings) into a **navmesh-free A* walk grid** and attach a **natural rigged human guide NPC** that weaves around street props, steps over `0.16 m` curbs, and walks straight through open doorways—in `< 200 ms` with zero Blender navmesh baking.

## Reusable Modules in This Repo

- **L2 Spatial Scanner & A* Walk Grid (`client/world/`)** — zero UI coupling, zero upward dependencies:
  - `world-scanner.js` (`scanWorld`) — discovers walkable floors, room/slot zones, and obstacle AABBs.
  - `floor-detector.js` — multi-level floor clustering, local 3×3 outdoor survey, ramp/stair connector detection.
  - `walk-grid.js` (`createWalkGrid`) — chunked/sparse lazy walk grid, 8-neighbor anti-corner-cutting A*, multi-span line-of-sight string-pulling, and incremental `updateGridRegion()`.
  - `geometry.js` — world AABB helpers, sky-dome filtering, curb/slope contact checks.
- **Standalone NPC Pathfinder & Mocap Controller (`client/npc/`)**:
  - `npc-navigator.js` (`createNpcNavigator`) — wraps `LocomotionMixer` + `walk-grid` with smooth acceleration, tangent turning, arrival callbacks, and WebGPU-safe per-frame skeleton flushing.
  - `locomotion-mixer.js` + `core-motions.js` — retargeted CMU mocap (`idle_neutral`, `walk`, `walk_brisk`, `wave_greet`, `nod_agree`) with two-bone foot IK.

## 10-Line Integration (Any Three.js Scene)

```js
import { scanWorld } from './client/world/world-scanner.js';
import { createWalkGrid } from './client/world/walk-grid.js';
import { createNpcNavigator } from './client/npc/npc-navigator.js';

// 1. Scan raw scene geometry (always tag debug overlays with ciwNavigationExcluded = true)
const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
const grid = createWalkGrid(snapshot.ground, queries, {
  gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.82,
  walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
});

// 2. Drop a natural human guide NPC onto the walk grid
const guide = createNpcNavigator({
  grid, parent: scene,
  modelUrl: './worlds/assets/mercer/npc/office.glb',
  mocapUrl: './worlds/assets/mercer/npc/street-mocap.glb',
});
await guide.load();
guide.place({ x: -6.6, y: 0, z: -2.0 }, 0);
guide.moveTo({ x: -11.6, y: 0, z: -12.0 }, { speed: 1.85, startWithNod: true });

// 3. In your render loop:
guide.update(dt);
```

## Architecture Blueprint

1. **Spatial-Hashed Triangle Queries (`queries`)**:
   - Build a 2D `2.0 m` XZ spatial hash over upward-facing ground triangles (`normal.y >= 0.65`) and vertical wall triangles (`|normal.y| < 0.35`, vertical span intersecting `[floorY + 0.28, floorY + 1.82]`).
   - Do **not** run `THREE.Raycaster` per cell during grid baking — a spatial hash reduces 7,840-cell baking from `~12,000 ms` to `~30 ms` (450× faster) and naturally lets open doorways pass while blocking solid walls!
   - Keep `curbStep <= 0.25 m` so `0.16 m` sidewalk curbs stay seamlessly walkable.
2. **Natural Human Guide Flow (Instead of Sci-Fi Orbs)**:
   - Default to bright sunlit daylight (`grid: false, zones: false, path: true, xray: false`) with a clean subtle sky-blue floor path ribbon; keep Walk Grid / Obstacles / X-Ray Dim as optional inspection toggles.
   - Start with a human street encounter (`behavior = 'prompt'` + `wave_greet`), play a brief `nod_agree` (`0.42 s`) on confirmation, then switch to `walk_brisk` (`1.85 m/s`) along the string-pulled A* polyline.
   - On arrival, turn the NPC back toward the doorway/approach vector (`samplePathAt(totalLength - 2.4)`) and greet with `nod_agree`.
3. **Doorway-Safe Path-Trailing Follow Camera**:
   - Never place the third-person camera rigidly behind the NPC's raw yaw — when turning into a narrow shop doorway, a rigid offset swings straight into the wall!
   - Instead, sample `trailPt = samplePathAt(npcDist - backDist)` along the already-walked A* polyline so the camera walks through the exact same open doorway the NPC just cleared.
   - Filter wall-avoidance raycasts to **large structural walls only** (`size.y >= 2.2 && max(size.x, size.z) >= 1.6`) and clamp `safeDist >= 1.75 m` so lampposts, mailboxes, and trash bins never snap the camera inside the NPC's torso.

## Non-Negotiable WebGPU & SkinnedMesh Guardrails

- **Always flush `skeleton.update()` every tick on `WebGPURenderer` (r180+)**: Under synchronous frame stepping or multi-pass planar reflections, `SkinningNode` caches per-frame updates by `frame.frameId` and can skip updating `boneMatrices`, freezing the character in spawn pose. Collect unique `node.skeleton` instances on load and call `skel.update()` explicitly at the end of `update(dt)`.
- **Disable frustum culling on `SkinnedMesh`**: Set `node.frustumCulled = false` on all skinned meshes so animated characters never pop out near camera edges or doorways.
- **Tag all debug overlays & NPC roots with `userData.ciwNavigationExcluded = true`**: Prevents `scanWorld()` from mistaking path ribbons, click ripples, or the NPC itself for walkable floors or obstacles during live rescans.
- **Hide intrusive hand props**: Strip or hide static handheld props (e.g., `/briefcase|公文包/i`) before blending upper-body gestures (`wave_greet`, `nod_agree`) so arms never clip.
- **Use `loop: false` gestures carefully**: One-shot upper-body clips (`wave_greet`) clamp at their last frame; always clear the upper layer (`locomotion.play(null, 0.22, true)`) when transitioning to walking.
