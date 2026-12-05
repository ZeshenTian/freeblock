# FreeBlock Auto-Nav Spatial Scanner & A* Walk Grid (`freeblock.autonav.v1`)

**English** · [简体中文](#中文技术规范与接入说明)

Drop **any Three.js scene** (`.glb`, procedural blockout, or hot-swapped Lego street) into FreeBlock's standalone L2 navigation stack and automatically discover **walkable ground meshes, rooms/zones, obstacle AABBs, and an 8-directional A* walk grid with line-of-sight string-pulling**—with **zero manual navmesh baking, zero UI coupling, and zero upward dependencies**.

Modules included in [`client/world/`](../client/world/) and [`client/npc/`](../client/npc/):
- [`geometry.js`](../client/world/geometry.js) — World-space mesh AABB, sky-dome filtering, CPU geometry validation, and slope/curb floor-contact checks
- [`floor-detector.js`](../client/world/floor-detector.js) — Multi-level walkable floor clustering, local survey sampling, ramp/stair connector detection, and scale-unit sanity checks
- [`world-scanner.js`](../client/world/world-scanner.js) — Scene-graph zone & obstacle scanner, automatic wall-divider room inference, semantic object categorization, and deterministic SHA-256 scene fingerprinting
- [`walk-grid.js`](../client/world/walk-grid.js) — Chunked / sparse lazy walk-grid baker, 8-neighbor binary-heap A* router, line-of-sight string-pulling smoother, nearest walkable projection, and doorway bottleneck region splitting
- [`npc-navigator.js`](../client/npc/npc-navigator.js) — Zero-UI-coupling rigged human NPC pathfinder wrapping [`locomotion-mixer.js`](../client/npc/locomotion-mixer.js) + `walk-grid`, smooth acceleration/turning, and WebGPU-safe per-frame `skeleton.update()` flushing
- AI Skill: [`skills/auto-nav-npc-pathfinding/SKILL.md`](../skills/auto-nav-npc-pathfinding/SKILL.md) — Reusable engineering guide & WebGPU guardrails for coding agents

---

## 1. 10-Line Integration (Any Three.js Scene + Optional Guide NPC)

```js
import { scanWorld } from './client/world/world-scanner.js';
import { createWalkGrid } from './client/world/walk-grid.js';
import { createNpcNavigator } from './client/npc/npc-navigator.js';

const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 0, z: -6.0 } });
const grid = createWalkGrid(snapshot.ground, queries, {
  gridCellSize: 0.45,
  npcRadius: 0.35,
  npcHeight: 1.82,
  walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
});
const { points } = grid.route(grid.project(start), grid.project(goal)); // smoothed A* waypoints

// Optional: drop a rigged mocap human NPC straight onto the walk grid
const guide = createNpcNavigator({
  grid,
  parent: scene,
  modelUrl: './worlds/assets/mercer/npc/office.glb',
  mocapUrl: './worlds/assets/mercer/npc/street-mocap.glb',
});
await guide.load();
guide.place(start, 0);
guide.moveTo(goal, { speed: 1.85 }); // call guide.update(dt) every frame
```

> **Minimal `queries` adapter**: `createWalkGrid` is renderer- and physics-engine-agnostic. Supply any object implementing:
> - `raycastGround(x, z, fromY, far)` → returns highest walkable floor `y` (`number | null`)
> - `hasBodyClearance(point, radius, height)` → returns `boolean` whether a standing capsule/box at `{ x, y, z }` is free of obstacles
> - *(Optional)* `raycastGroundLevels(x, z, fromY, far)` → returns sorted array of walkable floor heights (`number[]`) for multi-storey buildings and bridges

---

## 2. How Automatic Scene Scanning Works

| Stage | Module | What It Does | Why It Matters |
| --- | --- | --- | --- |
| **1. Floor Clustering & Local Survey** | [`floor-detector.js`](../client/world/floor-detector.js) | Samples upward-facing triangles (`normal.y >= 0.85`, ramps `>= 0.707`), ignores sky domes & skinned meshes, clusters horizontal area in the lower 35% of scene bounds, and runs a 3×3 local raycast survey near `discoveryStart` | Prevents huge distant terrain plates or sky domes from hijacking the ground height in open outdoor scenes |
| **2. Multi-Level & Connector Detection** | [`floor-detector.js`](../client/world/floor-detector.js) | Detects ramps and stepped stair tread sequences (`rise <= 0.235 m`) connecting lower and upper walkable slabs while rejecting standalone furniture tops | Automatically discovers multi-storey decks without mistaking tables or counters for walkable floors |
| **3. Zone & Obstacle Discovery** | [`world-scanner.js`](../client/world/world-scanner.js) | Traverses visible geometry (skipping lights, cameras, helpers, and `ciwNavigationExcluded` nodes), binds explicit `zones` or infers room splits from continuous interior walls (`>= 65%` span), and classifies `0.25–4.0 m` obstacles | Produces structured `{ ground, zones, objects }` metadata even on unlabeled third-party `.glb` models |
| **4. Chunked / Sparse A* Walk Grid** | [`walk-grid.js`](../client/world/walk-grid.js) | Bakes `6 m × 6 m` chunks (`Float32Array` or layered arrays) within `walkBounds`—or switches automatically to on-demand sparse caching when an unbounded world exceeds `12,000` cells | Fast startup (`< 150 ms` on Mercer block) and supports incremental `updateGridRegion(box)` when doors open or slots swap |
| **5. String-Pulling Path Smoother** | [`walk-grid.js`](../client/world/walk-grid.js) | Runs 8-directional A* (preventing diagonal corner cutting across blocked orthogonal neighbors) followed by multi-span ray/step clearance string-pulling (`12 / 24 / 48 / 96` lookahead) | Replaces jagged grid staircases with clean, natural straight segments that still respect curbs (`<= 0.25 m`) and obstacle clearance |

---

## 3. API & Parameter Reference

### `scanWorld(scene, options?)`

- `scene`: Root `THREE.Object3D` or `THREE.Scene` to scan.
- `options.ground`: Optional authored ground mesh or array of meshes to override automatic floor discovery.
- `options.zones`: Optional `Map<zoneId, { root, name }>` for explicit named zones (e.g. modular street slots).
- `options.excludedZones`: Optional `Set<THREE.Object3D>` to skip from scanning (such as debug overlays or visual-only helpers).
- `options.discoveryStart` / `options.viewpoint`: `{ x, y, z }` world hint used to anchor the local floor survey in large outdoor worlds.
- **Returns**: `{ objects, zones, nodes, ground, floor, materials }`.

Node-level opt-in / opt-out flags on `object.userData`:
- `userData.ciwNavigationExcluded = true` — Completely excludes a subtree from floor detection and obstacle scanning (always set this on 3D debug overlays!).
- `userData.ciwWalkable = true` — Explicitly marks an upper surface as walkable.
- `userData.ciwLandmark = { name, category?, isObstacle?, approachPoints? }` — Annotates a custom landmark node.

### `createWalkGrid(ground, queries, options?)`

| Option | Default | Range / Notes |
| --- | --- | --- |
| `gridCellSize` | `0.3` | `0.15` – `0.6` meters (`0.45`–`0.5` m balances indoor doorways and street coverage cleanly) |
| `npcRadius` | `0.35` | Horizontal body clearance radius in meters |
| `npcHeight` | `1.7` | Vertical headroom check in meters |
| `walkBounds` | `undefined` | Optional `{ minX, maxX, minZ, maxZ }` world-XZ clip window for deterministic chunk baking |

Returned `grid` methods & getters:
- `grid.route(start, goal, { maxVisited? })` → `{ points }` (array of `{ x, y, z }` smoothed waypoints excluding `start`, ending at `goal`) or `{ points: null, blockedNear, searchLimited? }` if unreachable.
- `grid.project(position)` → Nearest walkable cell `{ x, y, z }` within `1.2 m` (or `undefined`).
- `grid.spawnNear(target, excluded?, minDistance?)` → Finds a non-overlapping walkable spawn point near `target`.
- `grid.segmentIsClear(a, b)` → Tests continuous step-height and body clearance along segment `a -> b`.
- `grid.updateGridRegion(box?, latestQueries?, nextGround?)` → Incrementally re-bakes affected chunks after scene edits or slot swaps.
- `grid.discoveryRegions(bounds)` → Splits a bounding box at narrow doorway bottlenecks (`width <= 7` cells).
- `grid.statistics` → `{ chunks, bakedCells, bakeMs }`, and `grid.revision`.

---

## 4. Open-Source Playable Auto-Nav Workbench & URL Parameters

Open FreeBlock (`npm ci && npm run dev`) or the live GitHub Pages demo to explore the **Auto-Nav** mode interactively:
- **Natural Sunlit Street Guide**: Meet **Alex** standing on Mercer Ave (*"Heading to First Reserve Bank? I'll take you there."*). Click **Yes, take me there** to watch him nod, weave around sidewalk props, and escort you through open bronze double doors into the bank lobby with a doorway-safe path-trailing camera.
- **Click Anywhere to Walk**: After arriving (click **Click Anywhere (Aerial)**) or anytime from any camera angle, click **any** walkable spot—inside 24/7 Store, Bank Lobby, Afterglow Bar, sidewalks, asphalt road across `0.16 m` curbs, or under the Overpass—and Alex routes live from his current position and walks right there.
- **Optional 3D Inspection Overlays**: Toggle **Walk Grid** (6,300+ glowing walkable cells + South-to-North radar scan wave), **Zones & Obstacles** (color-coded room bounds + coral obstacle wireframes), **A* Path** (subtle daylight ribbon or high-contrast amber/gold ribbon over Walk Grid / X-Ray), and **X-Ray Dim**.
- **Hot-Swap + Rescan**: Swap in a custom `.glb` or Easter Egg in **Slots** mode, switch back to **Auto-Nav**, and hit **Rescan Scene** to watch the grid and obstacles adapt immediately.

**Shareable URL Parameters:**
- `?mode=autonav` *(Day 4 default)* | `?mode=lighting` *(Day 3)* | `?mode=slots` *(Day 2)* | `?mode=inspector` *(Day 1)*
- `?route=cross_street` | `store_to_bank` | `overpass_run`
- `?lang=en` | `zh` · `?hud=0` *(clean capture mode)* · `?backend=webgl2`

---

<a id="中文技术规范与接入说明"></a>

## 中文技术规范与接入说明

FreeBlock Day 4 开源了零 UI 耦合、零向上依赖的 **L2 自动空间扫描与 A* 寻路 4 件套**（[`geometry.js`](../client/world/geometry.js)、[`floor-detector.js`](../client/world/floor-detector.js)、[`walk-grid.js`](../client/world/walk-grid.js)、[`world-scanner.js`](../client/world/world-scanner.js)），以及独立零 UI 耦合的 **自然动捕 NPC 导航控制器**（[`npc-navigator.js`](../client/npc/npc-navigator.js)）和可复用 AI Skill（[`skills/auto-nav-npc-pathfinding/SKILL.md`](../skills/auto-nav-npc-pathfinding/SKILL.md)）。把任意 Three.js 场景（`.glb`、白盒街区或热插拔店铺）直接扔进去，无需在 Blender 里手工烘焙 NavMesh，即可自动完成：

1. **自动地面聚类与局部探测（`floor-detector.js`）**：按世界法线筛选水平/缓坡三角面，自动跳过天空盒与骨骼角色；在室外大场景中通过 `discoveryStart` 局部 3×3 射线采样锁定真实脚下地面高度，并能识别斜坡与连续台阶连接体。
2. **房间区域与障碍物自动扫描（`world-scanner.js`）**：支持显式传入 `zones`（如乐高槽位），对无标注场景则自动基于连续内墙推断房间分割，提取 `0.25–4.0 m` 的障碍物包围盒与语义类别，并可生成 SHA-256 场景指纹。
3. **分块 / 按需稀疏 A* 行走网格（`walk-grid.js`）**：在 `walkBounds` 范围内按 `6 m × 6 m` 分块烘焙可行走高度与人体净空（超出 12,000 格的无界大世界自动切为按需稀疏缓存）；支持 `updateGridRegion()` 局部重扫，适配开门或换建筑。
4. **8 方向防穿角 A* + 视线拉直平滑（String-Pulling）**：内置二叉堆优先队列，禁止对角线擦穿墙角，寻路成功后自动按多跨度视线检测拉直折线，输出兼顾马路牙子高差（`<= 0.25 m`）与胶囊体净空的平滑路点。

### 10 行代码接入任意 Three.js 场景（含可选带路 NPC）

```js
import { scanWorld } from './client/world/world-scanner.js';
import { createWalkGrid } from './client/world/walk-grid.js';
import { createNpcNavigator } from './client/npc/npc-navigator.js';

const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 0, z: -6.0 } });
const grid = createWalkGrid(snapshot.ground, queries, {
  gridCellSize: 0.45,
  npcRadius: 0.35,
  npcHeight: 1.82,
  walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
});
const { points } = grid.route(grid.project(start), grid.project(goal));

// 可选：直接放一个带双足 IK 与动捕的写实 NPC 上网寻路
const guide = createNpcNavigator({
  grid,
  parent: scene,
  modelUrl: './worlds/assets/mercer/npc/office.glb',
  mocapUrl: './worlds/assets/mercer/npc/street-mocap.glb',
});
await guide.load();
guide.place(start, 0);
guide.moveTo(goal, { speed: 1.85 }); // 渲染循环中调用 guide.update(dt)
```

> **提示**：如果你在场景里挂载了 3D 调试线框、全息框或粒子，请务必给对应父节点打上 `group.userData.ciwNavigationExcluded = true`，这样自动扫描器会自动忽略调试图层，不会把调试网格误判成地面或障碍。
