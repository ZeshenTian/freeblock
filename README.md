<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4">
  <img src="docs/media/freeblock-hero-en.jpg" alt="FreeBlock — Open-Source 3D Living World in the Browser" width="100%" />
</a>

# FreeBlock

**An open-source, modular 3D living-world street block running right in your browser.**

**English** · [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#quick-start)
[![Current Drop](https://img.shields.io/badge/Release-Day%204%20%C2%B7%20v0.3--auto--nav-brightgreen.svg)](#whats-new)
[![Live Workbench](https://img.shields.io/badge/%E2%9C%A8%20Play%20Live%20Workbench-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/freeblock/)
[![Watch Teaser](https://img.shields.io/badge/%E2%96%B6%20Watch%2020s%20Teaser-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

</div>

---

## Quick Start

> 🌐 **Try the Interactive Workbench right in your browser (no install needed):** **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)**
> Explore Day 4 natural human guide NPC & click-anywhere A* pathfinding (with optional Walk Grid / X-Ray overlays), Day 3 live rain-to-snow weather & flickering neon, Day 2 Lego street slots, and Day 1 3D asset inspector—deployed directly from `main` via GitHub Pages.

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Then open the local URL printed in your terminal (default `localhost:4173`).
Optional URL params: `?mode=autonav` (Day 4 auto-nav default), `?route=cross_street` / `store_to_bank` / `overpass_run`, `?mode=lighting` (Day 3 weather & lighting), `?preset=winter_snow` / `neon_blaze` / `full_moon` / `sunny_day` / `overcast_day`, `?mode=slots` (Day 2 Lego slots), `?mode=inspector` (Day 1 viewer), `?backend=webgl2` to test WebGL2 fallback, `?lang=zh` for Chinese UI, `?hud=0` for clean recording view.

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

### Day 4 (`v0.3-auto-nav`) — Zero-Bake 3D Scene Scanner, A* Walk Grid, Natural Guide NPC & Reusable AI Skill

Branch: [`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) · Details: [Day 4](docs/drops/day-04.md) · Tech Spec: [`docs/AUTO-NAV.md`](docs/AUTO-NAV.md) · AI Skill: [`skills/auto-nav-npc-pathfinding`](skills/auto-nav-npc-pathfinding/SKILL.md) · **MIT Code & World + Open-Licensed Guide NPC ([`ASSETS.md`](ASSETS.md)) · Zero API Keys Needed**

<p align="center">
  <img src="docs/media/day4-cover-16x9.jpg" alt="FreeBlock Day 4 — Natural Human Guide NPC, Zero-Bake 3D Scene Scanner & Live A* Pathfinding" width="100%" />
</p>

1. **Live Interactive Guide NPC & Click-Anywhere Auto-Nav Workbench (Default Mode)**
   - **Natural Sunlit Street Encounter**: Open the live demo and meet **Alex**, a natural motion-captured local guide standing on sunny Mercer Ave (*"Heading to First Reserve Bank? I'll take you there."*). Click **Yes, take me there** and watch him nod, turn, weave around mailboxes and trash bins, and walk you straight through the open bronze double doors into First Reserve Bank Lobby.
   - **Click Anywhere on the Map**: After arriving (or anytime via **Click Anywhere (Aerial)**), click **any** walkable spot—inside 24/7 Store, Bank Lobby, Afterglow Bar, sidewalks, asphalt road across `0.16 m` curbs, or under the Overpass—and Alex computes a fresh smoothed A* route from his current position and walks right there.
   - **Zero-Bake Spatial Scan (`< 200 ms`) & Optional Inspector Overlays**: Automatically discovers 75+ walkable ground meshes, 9 street/shop zones, 70+ obstacles, and 6,300+ walk cells with zero Blender navmesh baking. Toggle **Walk Grid** (radar scan wave), **Zones & Obstacles**, **A* Path**, or **X-Ray Dim** anytime—or hot-swap a custom `.glb` in **Slots** mode and hit **Rescan Scene**.

2. **Reusable 10-Line L2 Auto-Nav + NPC Pathfinder Stack & AI Skill**
   Drop [`client/world/`](client/world/) (`world-scanner.js`, `floor-detector.js`, `walk-grid.js`, `geometry.js`) and [`client/npc/npc-navigator.js`](client/npc/npc-navigator.js) into any Three.js scene with zero UI coupling—or hand [`skills/auto-nav-npc-pathfinding/SKILL.md`](skills/auto-nav-npc-pathfinding/SKILL.md) to your coding agent (full spec in [`docs/AUTO-NAV.md`](docs/AUTO-NAV.md)):

   ```js
   import { scanWorld } from './client/world/world-scanner.js';
   import { createWalkGrid } from './client/world/walk-grid.js';
   import { createNpcNavigator } from './client/npc/npc-navigator.js';

   const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
   const grid = createWalkGrid(snapshot.ground, queries, {
     gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.82,
     walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
   });
   const guide = createNpcNavigator({ grid, parent: scene, modelUrl, mocapUrl });
   await guide.load();
   guide.moveTo({ x: -11.6, y: 0, z: -12.0 }); // call guide.update(dt) in render loop
   ```

> Looking for earlier drops ([Day 3](docs/drops/day-03.md) 4-Axis Weather/Lighting & `atmosphere-controller.js`, [Day 2](docs/drops/day-02.md) Lego Street Slots & `slot-loader.js`, or [Day 1](docs/drops/day-01.md) MIT `.glb` assets & `web-3d-world` Skill)? Browse every drop in the [30-Day Open-Source Roadmap](#30-day-open-source-roadmap) below.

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
| **Day 5** | 🔜 Coming Soon | Curb-tolerant physics walking & one-key Ghost Mode free-fly camera | — | — |
| **Day 6** | 🔜 Coming Soon | Markerless 3D affordance detector (seats & 8-direction approach anchors) | — | — |
| **Day 7** | 🔜 Coming Soon | Custom interactive fixture registry & 14 built-in street props | — | — |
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

All original code, documentation, skills, and world `.glb` assets in Day 1 – Day 4 (`v0.3.0`) are released under the [MIT License](LICENSE); the open-licensed Day 4 guide NPC & motion-capture clip library (CC0 / CC BY / CMU) are credited in [ASSETS.md](ASSETS.md). See [docs/SLOTS.md](docs/SLOTS.md), [docs/ATMOSPHERE.md](docs/ATMOSPHERE.md), and [docs/AUTO-NAV.md](docs/AUTO-NAV.md) for the slot, atmosphere & auto-nav specifications.
