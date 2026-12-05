[← Back to README](../../README.md) · **English** · [简体中文](day-04.zh-CN.md) · [← Prev: Day 3](day-03.md)

---

# Day 4 (`v0.3-auto-nav`) — Automatic 3D Scene Scanner, A* Walk Grid & X-Ray Pathfinding Workbench

Branch: [`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) · Live Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · **100% Original MIT License · Zero API Keys Needed**

<p align="center">
  <img src="../media/day4-cover-16x9.jpg" alt="FreeBlock Day 4 — Automatic 3D Floor Detection, Room Scanner & Live A* Walk Grid" width="100%" />
</p>

<p align="center">
  <img src="../media/day4-contact-sheet.jpg" alt="FreeBlock Day 4 — 10-Frame Auto-Nav Scan Wave, Zone Wireframes & Live A* Pathfinding Showcase" width="100%" />
</p>

## What's New in Day 4

1. **Interactive X-Ray Auto-Nav Workbench (New Default Mode)**
   Drop into the browser workbench (`npm run dev` or the live GitHub Pages demo) and inspect how FreeBlock turns raw 3D geometry into a navigable world in `< 200 ms`—zero manual navmesh baking:
   - **4 Toggleable X-Ray 3D Overlays**:
     1. **Walk Grid**: 6,300+ crisp glowing instanced floor tiles covering sidewalks, lower asphalt road, and all 3 walk-in shop interiors—color-coded by elevation/interior with zero Z-fighting and a South-to-North radar scan wave.
     2. **Zones & Obstacles**: Distinct color-coded zone perimeters for every street slot and inferred room, paired with merged single-draw-call coral wireframes around every detected obstacle (`0.25–4.0 m`).
     3. **A* Path**: High-contrast glowing 3D path ribbon with start/goal beacons, turning waypoint nodes, and a dynamic glowing orb gliding smoothly along the string-pulled route.
     4. **X-Ray Dim**: Twilight blueprint contrast mode that dims ambient & direct sunlight so every spatial overlay pops cleanly in WebGPU.
   - **3 One-Click Demo Routes + Live Click-to-Route**:
     - **Cross Street** (West sidewalk across Mercer Ave straight into the open Afterglow Bar doorway)
     - **Store → Bank** (starts inside the 24/7 Convenience Store, exits the open storefront door, weaves around sidewalk props, and enters through the open bronze double doors into First Reserve Bank Lobby)
     - **Overpass Run** (long sweeping diagonal run north toward the elevated overpass)
     - **Click anywhere on the 3D floor** to compute and animate a brand-new smoothed A* route on the fly.
   - **Remix with Day 2 Lego Slots + One-Click Rescan**: Hot-swap a custom `.glb` building or Easter Egg in **Slots** mode, jump back into **Auto-Nav**, and hit **Rescan Scene** to watch the floor detector, obstacle boxes, and A* walk grid rebuild immediately.

2. **5-Line Standalone L2 Auto-Nav Stack ([`client/world/`](../../client/world/))**
   Zero UI coupling, zero upward dependencies on NPCs, directors, or servers—reuse `world-scanner.js`, `floor-detector.js`, `walk-grid.js`, and `geometry.js` in any Three.js scene (full API & architecture in [`docs/AUTO-NAV.md`](../AUTO-NAV.md)):

   ```js
   import { scanWorld } from './client/world/world-scanner.js';
   import { createWalkGrid } from './client/world/walk-grid.js';

   const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
   const grid = createWalkGrid(snapshot.ground, queries, {
     gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.7,
     walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
   });
   const { points } = grid.route(grid.project(start), grid.project(goal));
   ```

## Technical Highlights

- **Automatic Floor Clustering & Local Survey (`floor-detector.js`)**: Samples upward-facing triangles (`normal.y >= 0.85`), ignores sky domes and skinned meshes, anchors outdoor elevation via a 3×3 local survey, and recognizes ramps & continuous stair treads without misclassifying tabletops.
- **Zero-Label Room & Obstacle Discovery (`world-scanner.js`)**: Binds explicit zones (such as Lego street slots) or infers room boundaries from continuous interior walls (`>= 65%` span), extracts semantic obstacle AABBs, and supports deterministic SHA-256 scene fingerprinting.
- **Chunked / Sparse A* + String-Pulling (`walk-grid.js`)**: Bakes `6 m × 6 m` chunks in `~30 ms` using spatial-hashed ground & vertical wall triangle queries (respecting solid walls while passing straight through open doorways and `0.16 m` curbs), runs 8-directional anti-corner-cutting A*, and smooths paths via multi-span line-of-sight string-pulling.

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
