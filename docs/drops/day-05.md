[← Back to README](../../README.md) · **English** · [简体中文](day-05.zh-CN.md) · [← Prev: Day 4](day-04.md) · [Next: Day 6 →](day-06.md)

---

# Day 5 (`v0.3.5` · M2 Finale) — Curb-Tolerant Rapier3D Physics Walking, Mesh BVH & One-Key Ghost Mode Free-Fly

Branch: [`day5`](https://github.com/ZeshenTian/freeblock/tree/day5) · Live Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · AI Skill: [`skills/physics-walk-ghost-mode`](../../skills/physics-walk-ghost-mode/SKILL.md) · **100% MIT Code & World · Zero API Keys Needed**

<p align="center">
  <img src="../media/day5-cover-16x9.jpg" alt="FreeBlock Day 5 — One-Key Ghost Mode Free-Fly & Curb-Tolerant Rapier3D Physics Walking" width="100%" />
</p>

<p align="center">
  <img src="../media/day5-contact-sheet.jpg" alt="FreeBlock Day 5 — 10-frame Ghost Mode wall-clip flight, 16cm curb step-up & solid wall hex-shield preview" width="100%" />
</p>

## Highlights

1. **Live Interactive `Walk & Ghost` Physics Workbench (Default Mode · Closes Milestone 2)**
   Walk the sunlit street block in real-time WebGPU with production-grade collision and zero API keys:
   - **One-Key Ghost Mode (`G`)**: Press `G` (or click **Ghost Mode**) to fire a 3D cyan-violet phase-shift shockwave and fly straight through solid walls and roofs with `WASD`, `E / Space` (ascend), `Q / C` (descend), `[ / ]` 3 speed tiers (`Slow 3.5` / `Cruise 8.5` / `Fast 18.0 m/s`), volumetric speed streaks, and automatic safe-ground landing when returning to Walk mode.
   - **Curb-Tolerant Rapier3D Walking (`16 cm` Zero-Snag Curbs)**: Dual-world Rapier3D capsule collision (`groundWorld` + `obstacleWorld` with `21 cm` curb step-up clearance and damped eye-height smoothing) lets you step effortlessly up and down between asphalt road (`-0.16 m`) and concrete sidewalks (`0.00 m`) with a kinetic ground ripple.
   - **Solid Wall Collision Hex Shield & Smooth Wall Sliding**: Walls, pillars, counters, and street props block cleanly—triggering a holographic amber-coral hex-shield ripple on contact while axis-split sliding keeps movement silky along facades.
   - **Built-In Tours + Unified Guide NPC**: Run **Curb & Store Walk** or **Ghost Flight** in one click, or click **Alex** / any walkable spot to combine Day 4 A* auto-nav directly in the same dock.

2. **Reusable 10-Line L2 Walking + BVH + Ghost Mode Stack & AI Skill**
   Drop [`client/world/mercer/walking.js`](../../client/world/mercer/walking.js), [`client/world/collider-bvh.js`](../../client/world/collider-bvh.js), and [`client/world/ghost-mode.js`](../../client/world/ghost-mode.js) into any Three.js scene with zero UI coupling, or hand [`skills/physics-walk-ghost-mode/SKILL.md`](../../skills/physics-walk-ghost-mode/SKILL.md) to your coding agent (full spec in [`docs/MOVEMENT.md`](../MOVEMENT.md)):

   ```js
   import { createWalking } from './client/world/mercer/walking.js';
   import { createGhostModeController } from './client/world/ghost-mode.js';

   const walking = await createWalking({ root: worldRoot, modules });
   const ghost = createGhostModeController({ camera, canvas, toggleCode: 'KeyG' });

   // In your render loop: smooth 16cm curb stepping + solid wall collision
   const floorY = walking.floorAt(x, z);
   const blocked = walking.blocks({ x, y: floorY, z }, 0.28, 1.68);
   ghost.step(dt); // press G anytime to fly through walls & roofs
   ```

## Architecture Summary

- **Dual-World Rapier3D Curb Clearance (`client/world/mercer/walking.js`)**: Splits road/sidewalk ground trimeshes from solid walls/props so the full-height capsule blocks on walls and interiors while a `21 cm`-raised step capsule glides smoothly over `16 cm` street curbs.
- **Non-Intrusive Mesh BVH Proxy (`client/world/collider-bvh.js`)**: Wraps Three.js meshes with cached `three-mesh-bvh` acceleration structures without mutating host materials or scene graphs.
- **Zero-Coupling Ghost Mode (`client/world/ghost-mode.js`)**: Standalone `G`-key free-fly camera with `isActiveGuard` mode scoping, 3 speed tiers, and `Shift` boost—bundled with inline `@dimforge/rapier3d-compat` WASM for zero-404 static GitHub Pages deploys.

## Quick Start

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Optional URL params:
- `?mode=walk` (Day 5 Walk & Ghost default) · `?ghost=1` · `?demo=curb_walk` / `ghost_fly`
- `?mode=lighting` (Day 3) · `?mode=slots` (Day 2) · `?mode=inspector` (Day 1)
- `?lang=zh` · `?backend=webgl2` · `?hud=0`
