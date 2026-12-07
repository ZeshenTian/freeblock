<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4">
  <img src="docs/media/freeblock-hero-en.jpg" alt="FreeBlock — Open-Source 3D Living World in the Browser" width="100%" />
</a>

# FreeBlock

**An open-source, modular 3D living-world street block running right in your browser.**

**English** · [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#quick-start)
[![Current Drop](https://img.shields.io/badge/Release-Day%206%20%C2%B7%20v0.3.6--interactions-brightgreen.svg)](#whats-new)
[![Live Workbench](https://img.shields.io/badge/%E2%9C%A8%20Play%20Live%20Workbench-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/freeblock/)
[![Watch Teaser](https://img.shields.io/badge/%E2%96%B6%20Watch%2020s%20Teaser-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

</div>

---

## Quick Start

> 🌐 **Try the Interactive Workbench right in your browser (no install needed):** **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)**
> Explore Day 6 proximity-triggered street interactions (14 interactive props across the bank, neon bar, 24/7 store & custom corner newsstand with reactive lights, Web Audio & event receipts), Day 5 curb-tolerant Rapier3D physics walking & one-key Ghost Mode free-fly (plus live street guide NPC & A* pathfinding), Day 3 live rain-to-snow weather & neon, Day 2 Lego street slots, and Day 1 3D asset inspector—deployed directly from `main` via GitHub Pages.

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Then open the local URL printed in your terminal (default `localhost:4173`).
Optional URL params: `?mode=walk` (Day 6 Walk & Interact default), `?demo=interact_tour` / `curb_walk` / `ghost_fly`, `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand`, `?ghost=1` (boot directly in Ghost Mode), `?mode=lighting` (Day 3 weather & lighting), `?preset=winter_snow` / `neon_blaze` / `full_moon` / `sunny_day` / `overcast_day`, `?mode=slots` (Day 2 Lego slots), `?mode=inspector` (Day 1 viewer), `?backend=webgl2` to test WebGL2 fallback, `?lang=zh` for Chinese UI, `?hud=0` for clean recording view.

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

### Day 6 (`v0.3.6` · M3 Start) — NPC & Player World Interactions, Custom Fixture Registry, Markerless Affordance Detector & AI Skill

Branch: [`day6`](https://github.com/ZeshenTian/freeblock/tree/day6) · Details: [Day 6](docs/drops/day-06.md) · Tech Specs: [`docs/INTERACTIONS.md`](docs/INTERACTIONS.md) · [`docs/affordance-detector.md`](docs/affordance-detector.md) · AI Skill: [`skills/interactive-world-fixtures`](skills/interactive-world-fixtures/SKILL.md) · **100% MIT Code & World · Zero API Keys Needed**

<p align="center">
  <img src="docs/media/day6-cover-16x9.jpg" alt="FreeBlock Day 6 — NPC & Player World Interactions, Bank Alarm Strobe, Neon Jukebox & Custom Newsstand" width="100%" />
</p>

1. **NPCs & Players Can Truly Interact With the World (Starts Milestone 3)**
   - **Step Up & Interact (`F`)**: Glowing mint approach rings mark interactive props across First Reserve Bank (pulsing crimson security alarm & reset, teller counter, ATM), Afterglow Neon Bar (retro Wurlitzer jukebox with pulsing neon & Web Audio jazz chords, bar counter, velvet booths), 24/7 Convenience Store (espresso bar, cold drink chiller, checkout), and Mercer Street (USPS mailbox, trash bin, and the runtime-registered `Mercer Daily` corner newsstand).
   - **Unified Action Entry, Stateful Toggles & Receipts**: Press `F`, click the floating prompt, pick from the workbench dropdown, or launch the built-in **Interact Tour**—every trigger fires stateful lights/audio and emits deduplicated structured receipts through [`observeRoomInteractions()`](client/director/room-interactions.js).

2. **Declarative Custom Fixture Registry + Markerless 3D Seat & Affordance Detector**
   Register custom interactive fixtures at runtime with [`client/world/mercer/actions.js`](client/world/mercer/actions.js), detect unlabeled seats and body-cleared approach anchors in any Three.js scene with [`client/world/affordance-detector.js`](client/world/affordance-detector.js) & [`client/npc/actions/seat-solver.js`](client/npc/actions/seat-solver.js), or hand [`skills/interactive-world-fixtures/SKILL.md`](skills/interactive-world-fixtures/SKILL.md) to your coding agent:

   ```js
   import { registerWorldFixture, createActions } from './client/world/mercer/actions.js';
   import { createAffordanceDetector } from './client/world/affordance-detector.js';

   registerWorldFixture(manifest, {
     node: 'paper_box', action: 'read_paper',
     label: '翻阅晨报', labelEn: 'Read Morning Paper',
     approachPoints: [{ x: 6.4, y: 0, z: -5.5 }],
     tone: [620, 0.14, 0.18, 'sine'],
   });
   const detector = createAffordanceDetector({ includeWorktop: true, includeLeanable: true });
   const actions = createActions({ manifest, modules });
   ```

> Looking for earlier drops ([Day 5](docs/drops/day-05.md) Rapier3D Walking & Ghost Mode, [Day 4](docs/drops/day-04.md) Auto-Nav & Guide NPC, [Day 3](docs/drops/day-03.md) 4-Axis Weather/Lighting, [Day 2](docs/drops/day-02.md) Lego Street Slots, or [Day 1](docs/drops/day-01.md) MIT `.glb` assets)? Browse every drop in the [30-Day Open-Source Roadmap](#30-day-open-source-roadmap) below.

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
| **Day 6** | ✅ Live | NPC & player world interactions (`actions.js`, `room-interactions.js`), markerless 3D affordance & seat detector (`affordance-detector.js`, `seat-solver.js`) & `interactive-world-fixtures` AI Skill | [Day 6](docs/drops/day-06.md) | [`day6`](https://github.com/ZeshenTian/freeblock/tree/day6) |
| **Day 7** | 🔜 Coming Soon | Drivable player vehicle, two-way street traffic AI, headlights & horn | — | — |
| **Day 8** | 🔜 Coming Soon | Coming Soon *(flexible community slot)* | — | — |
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

All original code, documentation, skills, and world `.glb` assets in Day 1 – Day 6 (`v0.3.6`) are released under the [MIT License](LICENSE); open-licensed NPC & motion-capture assets (CC0 / CC BY / CMU) are credited in [ASSETS.md](ASSETS.md). See [docs/SLOTS.md](docs/SLOTS.md), [docs/ATMOSPHERE.md](docs/ATMOSPHERE.md), [docs/AUTO-NAV.md](docs/AUTO-NAV.md), [docs/MOVEMENT.md](docs/MOVEMENT.md), [docs/INTERACTIONS.md](docs/INTERACTIONS.md), and [docs/affordance-detector.md](docs/affordance-detector.md) for full specifications.
