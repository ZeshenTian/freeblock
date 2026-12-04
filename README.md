<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4">
  <img src="docs/media/freeblock-hero-en.jpg" alt="FreeBlock — Open-Source 3D Living World in the Browser" width="100%" />
</a>

# FreeBlock

**An open-source, modular 3D living-world street block running right in your browser.**

**English** · [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#quick-start)
[![Current Drop](https://img.shields.io/badge/Release-Day%203%20%C2%B7%20M1%20Complete-brightgreen.svg)](#whats-new)
[![Live M1 Demo](https://img.shields.io/badge/%E2%9C%A8%20Play%20Live%20M1%20Workbench-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/freeblock/)
[![Watch Teaser](https://img.shields.io/badge/%E2%96%B6%20Watch%2020s%20Teaser-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

</div>

---

## Quick Start

> 🌐 **Try the M1 Interactive Workbench right in your browser (no install needed):** **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)**
> Drag live weather (`Dry → Rain → Snow`), flickering neon, overcast/sun, full moon, Lego street slots, and 3D asset inspector—deployed directly from `main` via GitHub Pages.

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Then open the local URL printed in your terminal (default `localhost:4173`).
Optional URL params: `?mode=lighting` (Day 3 weather & lighting workbench default), `?preset=winter_snow` / `neon_blaze` / `full_moon` / `sunny_day` / `overcast_day`, `?mode=slots` (Day 2 Lego slots), `?mode=inspector` (Day 1 viewer), `?backend=webgl2` to test WebGL2 fallback, `?lang=zh` for Chinese UI, `?hud=0` for clean recording view.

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

### Day 3 (`v0.2.0`) — 4-Axis Real-Time Weather & Lighting Workbench, `atmosphere-controller.js` & Reusable AI Skill

Branch: [`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) · Details: [Day 3](docs/drops/day-03.md) · Tech Spec: [`docs/ATMOSPHERE.md`](docs/ATMOSPHERE.md) · **100% Original MIT License · Zero API Keys Needed**

<p align="center">
  <img src="docs/media/day3-cover-16x9.jpg" alt="FreeBlock Day 3 — Real-Time WebGPU Weather, Vivid Neon, Daylight & Full Moon" width="100%" />
</p>

1. **Open-Source Playable Weather & Lighting Workbench (Default Mode)**
   - **4 Focused Drag-on-Canvas Axes**: Switch between **Weather** (`Dry → Damp → Heavy Rain & Ripples → 3D Snowfall & Tire-Rut Snow Accumulation`), **Lights** (`Faint Twinkling Sparks → Vivid Flickering Neon + Synced Wet-Road Reflections`), **Day** (`Heavy Overcast → Crisp Blue-Sky Sun & Shadows`), and **Night** (`Pitch Dark → Starry Full Moon & Moon Shadows`), then drag directly across the 3D street at 60 FPS.
   - **5 Presets + Recipe JSON + Shareable URL**: Toggle `Winter Snow`, `Neon Blaze`, `Sunny Day`, `Full Moon`, or `Overcast`, export/import `lighting-recipe.json`, copy a shareable playground URL, or drop your own custom `.glb` in **Slots (Day 2)** and test it under snow, rain, and neon right away.
   - **Single Geometry / PBR Set**: `0` extra Day/Night/Snow GLBs, `0` runtime shader recompiles, and automatic dry-shelter masking under overpasses & awnings.

2. **5-Line Standalone `AtmosphereController` ([`client/world/atmosphere-controller.js`](client/world/atmosphere-controller.js))**
   Drop the full WebGPU / WebGL2 TSL weather & lighting engine into any Three.js (`r180+`) scene with zero UI coupling (full spec in [`docs/ATMOSPHERE.md`](docs/ATMOSPHERE.md)):

   ```js
   import { AtmosphereController } from './client/world/atmosphere-controller.js';

   const atmosphere = new AtmosphereController({ scene, renderer });
   atmosphere.attachStreet(streetRoot);
   atmosphere.setWeather(0.95); // Dry -> Damp -> Rain -> Heavy Snow + Accumulation
   ```

3. **Reusable Open-Source AI Skill: [`webgpu-atmosphere-weather`](skills/webgpu-atmosphere-weather/SKILL.md)**
   Drop [`skills/webgpu-atmosphere-weather/`](skills/webgpu-atmosphere-weather/SKILL.md) into Claude Code, Codex, Antigravity, or Cursor so your agent can build rain-to-snow shaders, AgX-safe vivid neon, planar wet reflections, and dynamic clouds/moon on any Three.js scene without hitting WebGPU pitfalls.

> Looking for earlier drops (e.g., [Day 2](docs/drops/day-02.md) Lego Street Slots & `slot-loader.js`, or [Day 1](docs/drops/day-01.md) MIT `.glb` assets & `web-3d-world` Skill)? Browse every drop in the [30-Day Open-Source Roadmap](#30-day-open-source-roadmap) below.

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
| **Day 4** | 🔜 Coming Soon | Auto 3D floor detection, room scanner & A* walk-grid generator | — | — |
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

All code, documentation, skills, and 3D `.glb` assets in Day 1 – Day 3 (`v0.2.0`) are released under the [MIT License](LICENSE). See [ASSETS.md](ASSETS.md), [docs/SLOTS.md](docs/SLOTS.md), and [docs/ATMOSPHERE.md](docs/ATMOSPHERE.md) for the asset, slot & atmosphere specifications.
