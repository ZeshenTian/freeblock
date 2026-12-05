[← Back to README](../../README.md) · **English** · [简体中文](day-04.zh-CN.md) · [← Prev: Day 3](day-03.md) · [Next: Day 5 →](day-05.md)

---

# Day 4 (`v0.3-auto-nav`) — Zero-Bake 3D Scene Scanner, A* Walk Grid, Natural Guide NPC & Reusable AI Skill

Branch: [`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) · Live Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · AI Skill: [`skills/auto-nav-npc-pathfinding`](../../skills/auto-nav-npc-pathfinding/SKILL.md) · **MIT Code & World + Open-Licensed Guide NPC ([`ASSETS.md`](../../ASSETS.md)) · Zero API Keys Needed**

<p align="center">
  <img src="../media/day4-cover-16x9.jpg" alt="FreeBlock Day 4 — Natural Human Guide NPC, Zero-Bake 3D Scene Scanner & Live A* Pathfinding" width="100%" />
</p>

<p align="center">
  <img src="../media/day4-contact-sheet.jpg" alt="FreeBlock Day 4 — 10-Frame Natural Guide NPC Encounter, Doorway Escort & Aerial Walk-Grid Scan Showcase" width="100%" />
</p>

## What's New in Day 4

1. **Natural Sunlit Street Guide & Click-Anywhere Auto-Nav Workbench (New Default Mode)**
   Open the live GitHub Pages demo (`https://zeshentian.github.io/freeblock/`) or run `npm run dev` to watch FreeBlock turn raw 3D geometry into a navigable street in `< 200 ms`—zero manual navmesh baking:
   - **Human Street Encounter → Escort Into the Bank**: Meet **Alex**, a natural motion-captured local guide standing on sunny Mercer Ave (*"Heading to First Reserve Bank? I'll take you there."*). Click **Yes, take me there** and watch him nod, turn, weave around sidewalk mailboxes and trash bins, and lead you straight through the open bronze double doors into First Reserve Bank Lobby with a doorway-safe path-trailing follow camera.
   - **Send the NPC Anywhere on the Map**: Upon arrival, click **Click Anywhere (Aerial)** (or switch camera anytime) and click **any** walkable floor—inside the 24/7 Store, Bank Lobby, Afterglow Bar, west/east sidewalks, asphalt road across `0.16 m` curbs, or under the Overpass. Alex immediately computes a fresh smoothed A* route from his current position and walks right there.
   - **4 Optional Spatial Inspection Overlays**:
     1. **Walk Grid**: 6,300+ crisp glowing instanced floor tiles across sidewalks, road, and all 3 walk-in shop interiors with a South-to-North radar scan wave.
     2. **Zones & Obstacles**: Color-coded zone bounds for every street slot and inferred room, paired with merged single-draw-call coral wireframes around every detected obstacle (`0.25–4.0 m`).
     3. **A* Path**: Subtle daylight sky-blue guide ribbon (automatically switching to high-contrast amber/gold when Walk Grid or X-Ray Dim is enabled).
     4. **X-Ray Dim**: Optional twilight blueprint backdrop for inspecting spatial overlays in high contrast.
   - **Remix with Day 2 Lego Slots + One-Click Rescan**: Hot-swap a custom `.glb` building or Easter Egg in **Slots** mode, jump back into **Auto-Nav**, and hit **Rescan Scene** to watch the floor detector, obstacle boxes, and A* walk grid rebuild immediately.

2. **Reusable L2 Auto-Nav + NPC Pathfinder Stack & AI Skill**
   Zero UI coupling, zero upward dependencies—reuse [`client/world/`](../../client/world/) (`world-scanner.js`, `floor-detector.js`, `walk-grid.js`, `geometry.js`) and [`client/npc/npc-navigator.js`](../../client/npc/npc-navigator.js) in any Three.js scene, or give [`skills/auto-nav-npc-pathfinding/SKILL.md`](../../skills/auto-nav-npc-pathfinding/SKILL.md) to your AI coding agent (full API in [`docs/AUTO-NAV.md`](../AUTO-NAV.md)):

   ```js
   import { scanWorld } from './client/world/world-scanner.js';
   import { createWalkGrid } from './client/world/walk-grid.js';
   import { createNpcNavigator } from './client/npc/npc-navigator.js';

   const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
   const grid = createWalkGrid(snapshot.ground, queries, {
     gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.82,
     walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
   });
   const guide = createNpcNavigator({
     grid, parent: scene,
     modelUrl: './worlds/assets/mercer/npc/office.glb',
     mocapUrl: './worlds/assets/mercer/npc/street-mocap.glb',
   });
   await guide.load();
   guide.place({ x: -6.6, y: 0, z: -2.0 }, 0);
   guide.moveTo({ x: -11.6, y: 0, z: -12.0 }); // call guide.update(dt) each frame
   ```

## Technical Highlights

- **Automatic Floor Clustering & Local Survey (`floor-detector.js`)**: Samples upward-facing triangles (`normal.y >= 0.85`), ignores sky domes and skinned meshes, anchors outdoor elevation via a 3×3 local survey, and recognizes ramps & continuous stair treads without misclassifying tabletops.
- **Zero-Label Room & Obstacle Discovery (`world-scanner.js`)**: Binds explicit zones (such as Lego street slots) or infers room boundaries from continuous interior walls (`>= 65%` span), extracts semantic obstacle AABBs, and supports deterministic SHA-256 scene fingerprinting.
- **Chunked / Sparse A* + String-Pulling (`walk-grid.js`)**: Bakes `6 m × 6 m` chunks in `~30 ms` using spatial-hashed ground & vertical wall triangle queries (respecting solid walls while passing straight through open doorways and `0.16 m` curbs), runs 8-directional anti-corner-cutting A*, and smooths paths via multi-span line-of-sight string-pulling.
- **WebGPU-Safe Mocap Locomotion (`npc-navigator.js` & `locomotion-mixer.js`)**: Retargets CMU mocap clips with two-bone foot IK and explicitly flushes `skeleton.update()` every tick so Three.js r180+ `WebGPURenderer` `SkinningNode` never serves stale bone matrices.

## Quick Start (Day 4 Workbench)

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Useful URL parameters:
- `?mode=autonav` *(Day 4 default)* · `?mode=lighting` *(Day 3)* · `?mode=slots` *(Day 2)* · `?mode=inspector` *(Day 1)*
- `?route=cross_street` · `?route=store_to_bank` · `?route=overpass_run`
- `?lang=zh` · `?backend=webgl2` · `?hud=0`
