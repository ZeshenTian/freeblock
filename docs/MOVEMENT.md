# FreeBlock Physics Walking, Mesh BVH & Ghost Mode (`freeblock.movement.v1`)

**English** · [简体中文](#中文技术规范与接入说明)

Drop **any Three.js scene** (`.glb`, modular Lego street, or custom indoor/outdoor level) into FreeBlock's standalone Day 5 movement stack to get **curb-tolerant Rapier3D capsule walking**, **`three-mesh-bvh` accelerated collision proxies**, and a **one-key Ghost Mode free-fly camera**—with **zero UI coupling, zero upward dependencies, and zero external `.wasm` 404s** on static subpath hosting (GitHub Pages).

Modules included in [`client/world/`](../client/world/) and [`client/world/mercer/`](../client/world/mercer/):
- [`walking.js`](../client/world/mercer/walking.js) — Dual-world Rapier3D trimesh collider (`groundWorld` + `obstacleWorld`), `21 cm` `CURB_STEP_CLEARANCE`, `floorAt(x, z)`, `blocks(pos, radius, height)`, and `navigationSurface()` mesh coalescer
- [`open-doors.js`](../client/world/mercer/open-doors.js) — Pure Three.js doorway opening utilities (`openBankDoors`, `openModuleDoors`, `openDoors`) with idempotency guards so door leaves never double-rotate
- [`collider-bvh.js`](../client/world/collider-bvh.js) — Non-invasive `three-mesh-bvh` proxy (`colliderProxy(mesh)`) that caches `MeshBVH` per geometry revision without mutating host materials or scene graphs
- [`ghost-mode.js`](../client/world/ghost-mode.js) — Zero-UI-coupling Ghost Mode free-fly controller (`createGhostModeController`) with `G` toggle, `WASD + E/Q/Space/C`, 3 speed tiers (`Slow 3.5` / `Cruise 8.5` / `Fast 18.0 m/s`), `Shift` 1.8× boost, and optional `isActiveGuard`
- AI Skill: [`skills/physics-walk-ghost-mode/SKILL.md`](../skills/physics-walk-ghost-mode/SKILL.md) — Reusable engineering patterns & curb/wall-clipping guardrails for coding agents

---

## 1. 10-Line Integration (Any Three.js Scene)

```js
import { createWalking } from './client/world/mercer/walking.js';
import { createGhostModeController } from './client/world/ghost-mode.js';

// 1. Build dual-world Rapier3D walking colliders from any Three.js Object3D or { root, modules }
const walking = await createWalking(scene);
const floorY = walking.floorAt(pos.x, pos.z);                  // smooth asphalt (-0.16 m) -> sidewalk (0.00 m)
const blocked = walking.blocks({ x: nextX, y: floorY, z: nextZ }, 0.28, 1.68);

// 2. Attach one-key Ghost Mode free-fly controller (press G to clip through walls & fly)
const ghost = createGhostModeController({
  camera,
  canvas: renderer.domElement,
  isActiveGuard: () => currentMode === 'walk',
});
// In your render loop: if (ghost.enabled) ghost.step(dt);
```

> **Subpath-safe WASM**: `@dimforge/rapier3d-compat` inlines its WebAssembly binary as base64 inside the JS module, so `esbuild` bundles everything into `dist/app.js` with **zero extra `.wasm` fetches** on GitHub Pages (`/freeblock/`).

---

## 2. Why Dual-World Rapier3D Never Snags on `16 cm` Curbs

Standard single-world trimesh capsule colliders snag feet on `15–18 cm` sidewalk curbs, forcing developers to either shrink the capsule (causing wall clipping) or sculpt invisible ramps in Blender. FreeBlock solves this cleanly at runtime with two lightweight Rapier3D worlds:

| World | Meshes Included | Query Purpose |
| --- | --- | --- |
| **`groundWorld`** | Walkable road asphalt, concrete sidewalks, interior floors, walls & props | Downward raycast (`floorAt`) + **step-tolerant** capsule check raised by `CURB_STEP_CLEARANCE = 0.21 m` so `0.16 m` curbs never snag feet |
| **`obstacleWorld`** | Everything **except** `road_asphalt` & `sidewalk_concrete` (walls, jambs, counters, pillars, props) | **Full-height** capsule intersection (`height = 1.68 m`, `radius = 0.28 m`) so walls, counters, and street props always block cleanly |

### Axis-Split Wall Sliding
When moving by `(dx, dz)` in Walk Mode:
1. Test `(x + dx, z + dz)` against `walking.blocks(...)`.
2. If blocked, test `(x + dx, z)` and `(x, z + dz)` independently so walking obliquely into a building facade slides smoothly along the wall instead of sticking in corners.
3. Smoothly damp camera eye height toward `floorY + eyeHeight` (`1.62 m`) so stepping across the `16 cm` curb feels fluid with zero camera pop.

---

## 3. `three-mesh-bvh` Non-Invasive Collider Proxy

[`colliderProxy(sourceMesh)`](../client/world/collider-bvh.js) builds and caches an indirect `MeshBVH` per geometry revision (tracked via `WeakMap` on `position`, `index`, and `drawRange`) without mutating the source mesh's material, scene graph, or `raycast` method:
- Accelerated raycasts via `acceleratedRaycast` bound only during proxy raycast calls.
- `proxy.userData.ciwIntersectsBox(box, floorPlane, step)` performs world-space triangle shapecasts filtered by `isFloorContact()` from [`geometry.js`](../client/world/geometry.js).

---

## 4. API Reference

### `createWalking(loaded)`
- `loaded`: Either a `THREE.Object3D` scene root or `{ root, modules: [{ id, root }, ...] }`.
- Returns `{ floorAt, blocks, curbStepClearance, dispose }`:
  - `floorAt(x, z, fromY = 0.24, maxToi = 0.68)` → `number` (`NaN` if no floor within ray distance).
  - `blocks({ x, y, z }, radius = 0.28, height = 1.68)` → `boolean`.
  - `dispose()` → frees both Rapier3D WASM worlds cleanly.

### `navigationSurface(walking, { minX, maxX, minZ, maxZ }, size = 0.2)`
- Samples walkable cells across the XZ window, eases the `16 cm` curb transition (`2 cm/cell`), coalesces equal-height rectangles into minimal triangles, and returns a `THREE.Mesh` (`mercer_navigation_surface`).

### `createGhostModeController(options)`
- Options: `{ camera, canvas?, toggleCode = 'KeyG', speedTiers?, initialTier = 1, minY = -2, maxY = 80, isActiveGuard?, onToggle?, onSpeedChange?, onUserInput? }`.
- Controls (only active when `isActiveGuard()` returns `true` and focus is not in a text input):
  - `G`: Toggle Ghost Mode on/off
  - `WASD` / Arrow keys: 3D camera-relative flight
  - `E` / `Space`: Ascend · `Q` / `C`: Descend
  - `[` / `]`: Cycle speed tier (`Slow 3.5` / `Cruise 8.5` / `Fast 18.0 m/s`)
  - `Shift`: 1.8× speed boost · Left-drag: Pitch & yaw look
- Safe exit: When leaving Ghost Mode back to Walk Mode, snap to the nearest valid `floorAt` & `!blocks` ground spot if currently airborne or inside solid geometry.

**Shareable URL Parameters:**
- `?mode=walk` *(Day 5 default)* | `?mode=autonav` | `?mode=lighting` | `?mode=slots` | `?mode=inspector`
- `?ghost=1` *(boot directly in Ghost Mode)* · `?demo=curb_walk|ghost_fly`
- `?lang=en|zh` · `?hud=0` · `?backend=webgl2`

---

<a id="中文技术规范与接入说明"></a>

## 中文技术规范与接入说明

FreeBlock Day 5 开源了零 UI 耦合、零向上依赖的 **物理防卡马路牙子行走 + BVH 加速代理 + 幽灵穿墙飞行套件**：
- [`walking.js`](../client/world/mercer/walking.js)：基于 `@dimforge/rapier3d-compat` 内联 WASM 构建双物理世界（`groundWorld` + `obstacleWorld`），配合 `21 cm` `CURB_STEP_CLEARANCE` 抬脚余量，做到 **16 cm 人行道马路牙子零卡脚**，同时对建筑实墙、门框、柜台、立柱与街头设施保持完整胶囊体碰撞拦截。
- [`open-doors.js`](../client/world/mercer/open-doors.js)：纯 Three.js 幂等开门工具（含第一储备银行玻璃双开门顶点铰链旋转），确保门扇只开一次、绝不重复旋转。
- [`collider-bvh.js`](../client/world/collider-bvh.js)：非侵入式 `three-mesh-bvh` 代理，按几何版本号缓存 `MeshBVH`，不污染原网格材质与场景树。
- [`ghost-mode.js`](../client/world/ghost-mode.js)：一键幽灵穿墙自由飞控制器（`G` 切换、`WASD` + `E/Q/Space/C` 升降、`[ / ]` 三档速、`Shift` 1.8× 加速），支持 `isActiveGuard` 作用域隔离，切出 Walk 模式自动释放热键并安全落地防卡墙。
- 可复用 AI Skill：[`skills/physics-walk-ghost-mode/SKILL.md`](../skills/physics-walk-ghost-mode/SKILL.md)。
