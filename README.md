<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4">
  <img src="docs/media/freeblock-hero-en.jpg" alt="FreeBlock — Open-Source 3D Living World in the Browser" width="100%" />
</a>

# FreeBlock

**An open-source, modular 3D living-world street block running right in your browser.**

**English** · [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#quick-start)
[![Current Drop](https://img.shields.io/badge/Release-Day%205%20%C2%B7%20v0.3.5--walk--ghost-brightgreen.svg)](#whats-new)
[![Live Workbench](https://img.shields.io/badge/%E2%9C%A8%20Play%20Live%20Workbench-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/freeblock/)
[![Watch Teaser](https://img.shields.io/badge/%E2%96%B6%20Watch%2020s%20Teaser-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

</div>

---

## Quick Start

> 🌐 **Try the Interactive Workbench right in your browser (no install needed):** **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)**
> Explore Day 5 curb-tolerant Rapier3D physics walking, wall-collision hex shield FX & one-key Ghost Mode free-fly (plus live street guide NPC & click-anywhere A* pathfinding), Day 3 live rain-to-snow weather & flickering neon, Day 2 Lego street slots, and Day 1 3D asset inspector—deployed directly from `main` via GitHub Pages.

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Then open the local URL printed in your terminal (default `localhost:4173`).
Optional URL params: `?mode=walk` (Day 5 Walk & Ghost default), `?ghost=1` (boot directly in Ghost Mode), `?demo=curb_walk` / `ghost_fly`, `?mode=lighting` (Day 3 weather & lighting), `?preset=winter_snow` / `neon_blaze` / `full_moon` / `sunny_day` / `overcast_day`, `?mode=slots` (Day 2 Lego slots), `?mode=inspector` (Day 1 viewer), `?backend=webgl2` to test WebGL2 fallback, `?lang=zh` for Chinese UI, `?hud=0` for clean recording view.

---

## What is FreeBlock?

**FreeBlock** is an open, playable 3D street block right in your browser—roam freely, step into shops, drive the avenue, stir up rumors with AI citizens, and make the neighborhood your own. We're open-sourcing the entire world step by step, one usable drop a day, so anyone can play, remix, or reuse any piece.

### Preview

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/street-dusk.jpg" alt="Main Street at dusk with wet neon reflections" width="100%" />
      <p align="center"><em>Main Street — Wet dusk neon reflections in WebGPU</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-convenience-store.jpg" alt="Walk-in 24/7 Convenience Store interior" width="100%" />
      <p align="center"><em>24/7 Convenience Store — Walk-in aisles &amp; checkout counter</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/scene-bank-lobby.jpg" alt="Walk-in First Reserve Bank Lobby" width="100%" />
      <p align="center"><em>First Reserve Bank — Neoclassical lobby &amp; teller hall</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-afterglow-bar.jpg" alt="Walk-in Afterglow Neon Bar interior" width="100%" />
      <p align="center"><em>Afterglow Bar — Neon lounge, booths &amp; bartender</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/gameplay-rumor.jpg" alt="Spreading rumors to AI citizens on Mercer Street" width="100%" />
      <p align="center"><em>Rumor Mill — Plant a rumor on the street and watch AI citizens spread it</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/gameplay-driving.jpg" alt="Driving down wet neon-lit Mercer Street" width="100%" />
      <p align="center"><em>Night Drive — Cruise wet neon avenues alongside live traffic &amp; citizens</em></p>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%">
      <a href="https://zeshentian.github.io/freeblock/">
        <img src="docs/media/lighting-workbench.jpg" alt="FreeBlock M1 Interactive Lighting, Weather & Street Slots Workbench" width="100%" />
      </a>
      <p align="center"><em><a href="https://zeshentian.github.io/freeblock/">M1 World &amp; Weather Workbench (Live Demo)</a> — Drag real-time rain-to-snow, vivid neon, daylight/full moon &amp; Lego street slots right in the browser.</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/character-studio.jpg" alt="FreeBlock Character Studio — Modular 3D outfits and Hair &amp; Wardrobe workbench" width="100%" />
      <p align="center"><em>Character Studio (Coming in Chapter 2) — Real-time 3D body, face, hair, modular outfits, color dyes &amp; persona cards applied straight to the street.</em></p>
    </td>
  </tr>
</table>

> 🎬 **Watch the full 20-second teaser video:** [FreeBlock Teaser (1080p MP4)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

---

## What's New

### Day 5 (`v0.3.5` · M2 Finale) — Curb-Tolerant Rapier3D Physics Walking, Mesh BVH, One-Key Ghost Mode & Reusable AI Skill

Branch: [`day5`](https://github.com/ZeshenTian/freeblock/tree/day5) · Details: [Day 5](docs/drops/day-05.md) · Tech Spec: [`docs/MOVEMENT.md`](docs/MOVEMENT.md) · AI Skill: [`skills/physics-walk-ghost-mode`](skills/physics-walk-ghost-mode/SKILL.md) · **100% MIT Code & World · Zero API Keys Needed**

<p align="center">
  <img src="docs/media/day5-cover-16x9.jpg" alt="FreeBlock Day 5 — Curb-Tolerant Rapier3D Walking, Wall Shield FX & One-Key Ghost Mode Free-Fly" width="100%" />
</p>

1. **Live Interactive `Walk & Ghost` Physics Workbench (Default Mode · Closes Milestone 2)**
   - **One-Key Ghost Mode (`G`)**: Press `G` (or click **Ghost Mode**) to trigger a 3D phase-shift shockwave and fly straight through walls and roofs with `WASD` + `E / Space` (up) + `Q / C` (down) + `[ / ]` 3 speed tiers (`Slow 3.5` / `Cruise 8.5` / `Fast 18.0 m/s`), volumetric speed streaks, and automatic safe-ground landing when you toggle back.
   - **Curb-Tolerant Rapier3D Walking**: Walk smoothly across the `16 cm` sidewalk curb (`-0.16 m` asphalt ↔ `0.00 m` concrete) with zero snagging (`21 cm` step clearance + smooth eye-height damping) while solid walls, pillars, and counters block cleanly with a holographic hex-shield impact ripple and smooth axis-split wall sliding.
   - **Built-In Tours + Live Guide NPC**: Run **Curb & Store Walk** or **Ghost Flight** in one click, or click **Alex** (or any walkable spot) to combine Day 4 A* auto-nav directly inside the unified Walk & Ghost workbench.

2. **Reusable 10-Line Dual-World Rapier3D Walking + Ghost Mode Stack & AI Skill**
   Drop [`client/world/mercer/walking.js`](client/world/mercer/walking.js), [`client/world/collider-bvh.js`](client/world/collider-bvh.js), and [`client/world/ghost-mode.js`](client/world/ghost-mode.js) into any Three.js scene with zero UI coupling—or hand [`skills/physics-walk-ghost-mode/SKILL.md`](skills/physics-walk-ghost-mode/SKILL.md) to your coding agent (full spec in [`docs/MOVEMENT.md`](docs/MOVEMENT.md)):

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

> Looking for earlier drops ([Day 4](docs/drops/day-04.md) Auto-Nav & Guide NPC, [Day 3](docs/drops/day-03.md) 4-Axis Weather/Lighting, [Day 2](docs/drops/day-02.md) Lego Street Slots, or [Day 1](docs/drops/day-01.md) MIT `.glb` assets & `web-3d-world` Skill)? Browse every drop in the [30-Day Open-Source Roadmap](#30-day-open-source-roadmap) below.

---

## 30-Day Open-Source Roadmap

Every drop lands on its own branch (`day1`, `day2`, ...) with a dedicated page, and rolls forward into `main`.

| Chapter | Days | Key Milestones |
| --- | --- | --- |
| **Chapter 1 · Build the World** | Day 1 – 10 | Modular MIT 3D world & WebGPU lookdev (`M1`) · Auto-nav & physics movement (`M2`) · Interactive fixtures, drivable cars & first autonomous NPC (`M3`) |
| **Chapter 2 · Living Citizens** | Day 11 – 21 | Character Studio for looks & soul (`M4`) · Street mocap, streaming voice & `<0.1s` reflexes (`M5`) · Social graph, community rules & 14-citizen 60 FPS block (`M6`) |
| **Chapter 3 · Emergent Stories & Live Director** *(Preview 🔮)* | Day 22 – 30 | **Coming next:** Live world director, rippling street rumors, multi-character memory chains, playable street scenarios & shareable world seeds |

> 💬 **Feedback & Ideas Welcome!**
> This is a 30-day open build and we're shaping upcoming chapters in the open. Have ideas for **Chapter 3** scenarios, want a specific 3D module, or hit any snag? [Open an Issue](https://github.com/ZeshenTian/freeblock/issues) and tell us what you want to see next!

### Chapter 1 · Build the World (`Day 1 – 10`)

| Day | Status | What Drops | Details | Branch |
| --- | --- | --- | --- | --- |
| **Day 1** | ✅ Live | MIT 3D world assets (4 `.glb` modules), browser 3D viewer & `web-3d-world` AI Skill | [Day 1](docs/drops/day-01.md) | [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) |
| **Day 2** | ✅ Live | Modular Lego street slots workbench, standalone `slot-loader.js`, procedural Easter Eggs & custom `.glb` auto-fit | [Day 2](docs/drops/day-02.md) | [`day2`](https://github.com/ZeshenTian/freeblock/tree/day2) |
| **Day 3** | ✅ Live | 4-axis real-time weather (rain→snow) & lighting workbench, standalone `atmosphere-controller.js`, JSON recipes & `webgpu-atmosphere-weather` AI Skill | [Day 3](docs/drops/day-03.md) | [`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) |
| **Day 4** | ✅ Live | Zero-bake 3D floor/obstacle scanner, A* walk grid, natural guide NPC (`npc-navigator.js`), click-anywhere workbench & `auto-nav-npc-pathfinding` AI Skill | [Day 4](docs/drops/day-04.md) | [`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) |
| **Day 5** | ✅ Live | Curb-tolerant Rapier3D physics walking (`walking.js`), `three-mesh-bvh` collider proxy, one-key Ghost Mode free-fly (`ghost-mode.js`) & `physics-walk-ghost-mode` AI Skill | [Day 5](docs/drops/day-05.md) | [`day5`](https://github.com/ZeshenTian/freeblock/tree/day5) |
| **Day 6** | 🔜 Coming Soon | Custom interactive fixture registry & 14 built-in street props | — | — |
| **Day 7** | 🔜 Coming Soon | Markerless 3D affordance detector (seats & 8-direction approach anchors) | — | — |
| **Day 8** | 🔜 Coming Soon | Drivable player vehicle, multi-lane street traffic AI, headlights & horn | — | — |
| **Day 9** | 🔜 Coming Soon | Coming Soon *(flexible community slot)* | — | — |
| **Day 10** | 🔜 Coming Soon | Complete walk/fly/drive/interact world foundation + first autonomous NPC | — | — |

<details>
<summary><strong>Chapter 2 · Living Citizens (Day 11 – 21)</strong> — click to expand</summary>

| Day | Status | What Drops | Details | Branch |
| --- | --- | --- | --- | --- |
| **Day 11** | 🔜 Coming Soon | Character Soul Workbench: portable character cards, personality traits & autonomous fixture usage | — | — |
| **Day 12** | 🔜 Coming Soon | Modular 3D Appearance Workbench (body morphs, modular wardrobe & color dyes) | — | — |
| **Day 13** | 🔜 Coming Soon | Full Character Studio (`v0.5`): Appearance + Soul + presets & randomizer | — | — |
| **Day 14** | 🔜 Coming Soon | In-world real-time 3D dressing camera & live street makeover | — | — |
| **Day 15** | 🔜 Coming Soon | 28-clip street locomotion & gesture library + layered blending & eye tracking | — | — |
| **Day 16** | 🔜 Coming Soon | Streaming sentence voice, barge-in interrupt & 52-blendshape lip-sync | — | — |
| **Day 17** | 🔜 Coming Soon | `<0.1s` street reflexes, anti-overlap 3D bubbles & full-body interaction demo | — | — |
| **Day 18** | 🔜 Coming Soon | 5-tier community relationship graph & anti-OOC personality guard | — | — |
| **Day 19** | 🔜 Coming Soon | Extensible social attributes & rules plugin contract *(flexible slot)* | — | — |
| **Day 20** | 🔜 Coming Soon | Social rules emergent showcase & replay *(flexible slot)* | — | — |
| **Day 21** | 🔜 Coming Soon | 14-citizen 60 FPS living community (`v0.7`) & full bilingual UI | — | — |

</details>

<details>
<summary><strong>Chapter 3 · Emergent Stories &amp; Live Director (Day 22 – 30)</strong> — Coming Soon 🔮</summary>

| Day | Status | What Drops | Details | Branch |
| --- | --- | --- | --- | --- |
| **Day 22 – 30** | 🔜 Coming Soon | Live world director, rumor propagation across citizens, multi-character memory chains, playable street scenarios & shareable world seeds (`Share Seed #42`) | — | — |

</details>

---

## License

All original code, documentation, skills, and world `.glb` assets in Day 1 – Day 5 (`v0.3.5`) are released under the [MIT License](LICENSE); open-licensed NPC & motion-capture assets (CC0 / CC BY / CMU) are credited in [ASSETS.md](ASSETS.md). See [docs/SLOTS.md](docs/SLOTS.md), [docs/ATMOSPHERE.md](docs/ATMOSPHERE.md), [docs/AUTO-NAV.md](docs/AUTO-NAV.md), and [docs/MOVEMENT.md](docs/MOVEMENT.md) for full specifications.
