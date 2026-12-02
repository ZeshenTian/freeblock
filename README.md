<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4">
  <img src="docs/media/freeblock-hero-en.jpg" alt="FreeBlock — Open-Source 3D Living World in the Browser" width="100%" />
</a>

# FreeBlock

**An open-source, modular 3D living-world street block running right in your browser.**

**English** · [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#quick-start)
[![Current Drop](https://img.shields.io/badge/Release-Day%201%20%C2%B7%20v0.1-brightgreen.svg)](#day-1-v01--todays-drop)
[![Watch Teaser](https://img.shields.io/badge/%E2%96%B6%20Watch%2020s%20Teaser-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

</div>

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

<p align="center">
  <img src="docs/media/character-studio.jpg" alt="FreeBlock Character Studio — Modular 3D outfits and Hair &amp; Wardrobe workbench" width="100%" />
</p>
<p align="center">
  <em>Character Studio — Real-time 3D body, face, hair, modular outfits, color dyes &amp; persona cards applied straight to the street.</em>
</p>

> 🎬 **Watch the full 20-second teaser video:** [FreeBlock Teaser (1080p MP4)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

### 30-Day Open-Source Roadmap

| Chapter | Days | Key Milestones |
| --- | --- | --- |
| **Chapter 1 · Build the World** | Day 1 – 10 | Modular MIT 3D world & WebGPU lookdev (`M1`) · Auto-nav & physics movement (`M2`) · Interactive fixtures, drivable cars & first autonomous NPC (`M3`) |
| **Chapter 2 · Living Citizens** | Day 11 – 21 | Character Studio for looks & soul (`M4`) · Street mocap, streaming voice & `<0.1s` reflexes (`M5`) · Social graph, community rules & 14-citizen 60 FPS block (`M6`) |
| **Chapter 3 · Emergent Stories & Live Director** *(Preview 🔮)* | Day 22 – 30 | **Coming next:** Live world director, rippling street rumors, multi-character memory chains, playable street scenarios & shareable world seeds |

> 💬 **Feedback & Ideas Welcome!**
> This is a 30-day open build and we're shaping upcoming chapters in the open. Have ideas for **Chapter 3** scenarios, want a specific 3D module, or hit any snag running Day 1? [Open an Issue](https://github.com/ZeshenTian/freeblock/issues) and tell us what you want to see next!

### Daily Drop Schedule

Every drop lands on its own branch (`day1`, `day2`, ...) and rolls forward into `main`.

#### Chapter 1 · Build the World (`Day 1 – 10`)

| Day | Status | What Drops | Branch |
| --- | --- | --- | --- |
| **Day 1** | ✅ Live | MIT 3D world assets (4 `.glb` modules), browser 3D viewer & `web-3d-world` AI Skill | [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) |
| **Day 2** | 🔜 Coming Soon | Modular Lego street slots, hot-swap shop loader & open doorways | — |
| **Day 3** | 🔜 Coming Soon | One-click WebGPU lookdev pipeline, 5 atmosphere presets & live JSON recipe workbench | — |
| **Day 4** | 🔜 Coming Soon | Auto 3D floor detection, room scanner & A* walk-grid generator | — |
| **Day 5** | 🔜 Coming Soon | Curb-tolerant physics walking & one-key Ghost Mode free-fly camera | — |
| **Day 6** | 🔜 Coming Soon | Markerless 3D affordance detector (seats & 8-direction approach anchors) | — |
| **Day 7** | 🔜 Coming Soon | Custom interactive fixture registry & 14 built-in street props | — |
| **Day 8** | 🔜 Coming Soon | Drivable player vehicle, multi-lane street traffic AI, headlights & horn | — |
| **Day 9** | 🔜 Coming Soon | Coming Soon *(flexible community slot)* | — |
| **Day 10** | 🔜 Coming Soon | Complete walk/fly/drive/interact world foundation + first autonomous NPC | — |

<details>
<summary><strong>Chapter 2 · Living Citizens (Day 11 – 21)</strong> — click to expand</summary>

| Day | Status | What Drops | Branch |
| --- | --- | --- | --- |
| **Day 11** | 🔜 Coming Soon | Character Soul Workbench: portable character cards, personality traits & autonomous fixture usage | — |
| **Day 12** | 🔜 Coming Soon | Modular 3D Appearance Workbench (body morphs, modular wardrobe & color dyes) | — |
| **Day 13** | 🔜 Coming Soon | Full Character Studio (`v0.5`): Appearance + Soul + presets & randomizer | — |
| **Day 14** | 🔜 Coming Soon | In-world real-time 3D dressing camera & live street makeover | — |
| **Day 15** | 🔜 Coming Soon | 28-clip street locomotion & gesture library + layered blending & eye tracking | — |
| **Day 16** | 🔜 Coming Soon | Streaming sentence voice, barge-in interrupt & 52-blendshape lip-sync | — |
| **Day 17** | 🔜 Coming Soon | `<0.1s` street reflexes, anti-overlap 3D bubbles & full-body interaction demo | — |
| **Day 18** | 🔜 Coming Soon | 5-tier community relationship graph & anti-OOC personality guard | — |
| **Day 19** | 🔜 Coming Soon | Extensible social attributes & rules plugin contract *(flexible slot)* | — |
| **Day 20** | 🔜 Coming Soon | Social rules emergent showcase & replay *(flexible slot)* | — |
| **Day 21** | 🔜 Coming Soon | 14-citizen 60 FPS living community (`v0.7`) & full bilingual UI | — |

</details>

<details>
<summary><strong>Chapter 3 · Emergent Stories &amp; Live Director (Day 22 – 30)</strong> — Coming Soon 🔮</summary>

| Day | Status | What Drops | Branch |
| --- | --- | --- | --- |
| **Day 22 – 30** | 🔜 Coming Soon | Live world director, rumor propagation across citizens, multi-character memory chains, playable street scenarios & shareable world seeds (`Share Seed #42`) | — |

</details>

---

## Day 1 (`v0.1`) — Today's Drop

Branch: [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) · Tag: [`v0.1`](https://github.com/ZeshenTian/freeblock/releases/tag/v0.1) · **100% Original MIT License · Zero API Keys Needed**

<p align="center">
  <a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/day1-walkthrough-16x9.mp4">
    <img src="docs/media/day1-street.jpg" alt="Day 1 — FreeBlock Street & Walk-in Shops" width="100%" />
  </a>
</p>

<p align="center">
  <img src="docs/media/day1-contact-sheet.jpg" alt="Day 1 multi-angle contact sheet" width="100%" />
</p>

<p align="center">
  🎬 <a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/day1-walkthrough-16x9.mp4"><strong>Watch Day 1 Walkthrough Video (1080p MP4)</strong></a>
</p>

### What's Included in Day 1

1. **4 Original MIT 3D `.glb` Modules (`16.63 MB` total, Meshopt + WebP PBR)**
   - `mod_base_street.glb` (`7.83 MB`) — Compact 45 m street corridor with named shop slots & elevated overpass
   - `mod_convenience_store.glb` (`3.31 MB`) — Walk-in 24/7 convenience store interior
   - `mod_bank_lobby.glb` (`2.11 MB`) — Walk-in neoclassical bank lobby interior
   - `mod_afterglow_bar.glb` (`3.38 MB`) — Walk-in neon bar interior & street patio
2. **Zero-Key Browser 3D Viewer & Simple Free Roam**
   - 360° single-module inspection (`Textured` / `Clay` / `Wireframe` + Turntable)
   - Full-district assembly view + **Free Roam** (`WASD` + Drag Look)
3. **Reusable Open-Source AI Skill: [`web-3d-world`](skills/web-3d-world/SKILL.md)**
   - Drop [`skills/web-3d-world/`](skills/web-3d-world/SKILL.md) into your AI coding agent (Claude Code, Codex, Antigravity, Cursor, etc.) to build modular Blender + Three.js WebGPU worlds without falling into UV collapse, lighting stalls, or boxy prototypes.

### Quick Start

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Then open the local URL printed in your terminal (default `localhost:4173`).
Optional URL params: `?backend=webgl2` to test WebGL2 fallback, `?lang=zh` for Chinese UI.

---

## License

All code, documentation, skills, and 3D `.glb` assets in Day 1 (`v0.1`) are released under the [MIT License](LICENSE). See [ASSETS.md](ASSETS.md) for the full asset manifest.
