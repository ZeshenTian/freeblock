<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4">
  <img src="docs/media/freeblock-hero-en.jpg" alt="FreeBlock — Open-Source 3D Living World in the Browser" width="100%" />
</a>

# FreeBlock

**An open-source, modular 3D living-world street block running right in your browser (Three.js + WebGPU / WebGL2).**

**English** · [简体中文](README.zh-CN.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#quick-start)
[![Current Drop](https://img.shields.io/badge/Release-Day%201%20%C2%B7%20v0.1-brightgreen.svg)](#day-1-v01--todays-drop)
[![Watch Teaser](https://img.shields.io/badge/%E2%96%B6%20Watch%2020s%20Teaser-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

</div>

---

## What is FreeBlock?

Most browser 3D worlds are either flat box prototypes or closed-source demos you can't learn from or reuse. **FreeBlock** is a full 3D living-world street block—with walk-in shops, wet-street neon reflections, auto-navigation, interactive props, drivable vehicles, and autonomous AI citizens—**open-sourced step by step, one usable piece per day**.

Every release lives on its own branch (`day1`, `day2`, ..., `dayX`) and rolls forward into `main`, so you can grab just the layer you need or follow the entire build from zero.

### Visual Preview

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/street-dusk.jpg" alt="Dusk wet street with neon reflections" width="100%" />
      <p align="center"><em>Main Street — Wet dusk neon reflections in WebGPU</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-convenience-store.jpg" alt="Walk-in 24/7 Convenience Store" width="100%" />
      <p align="center"><em>24/7 Convenience Store — Walk-in interior &amp; espresso counter</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/scene-bank-lobby.jpg" alt="Walk-in First Reserve Bank Lobby" width="100%" />
      <p align="center"><em>First Reserve Bank — Neoclassical lobby &amp; teller hall</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-afterglow-bar.jpg" alt="Walk-in Afterglow Neon Bar" width="100%" />
      <p align="center"><em>Afterglow Bar — Neon lounge, booths &amp; bartender</em></p>
    </td>
  </tr>
</table>

### Character Studio Preview *(Chapter 2)*

<p align="center">
  <img src="docs/media/character-studio.jpg" alt="FreeBlock Character Studio — 3D body, face, wardrobe & soul workbench" width="100%" />
</p>
<p align="center">
  <em>Built-in 3D Citizen Workbench — real-time body/face sliders, modular wardrobe, personality &amp; memory cards, applied straight to the street.</em>
</p>

> 🎬 **Watch the full 20-second teaser video:** [FreeBlock Teaser (1080p MP4)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

### 30-Day Open-Source Roadmap (`day1` → `day30`)

| Chapter | Days | What Unlocks | Branch |
| --- | --- | --- | --- |
| **Chapter 1 · Build the World** | Day 1 – 10 | MIT 3D world assets & viewer, Lego modular slots, real-time atmosphere workbench, auto-nav & A*, curb physics & Ghost Mode, markerless affordance detector, 14 interactive fixtures, drivable cars & traffic AI, first autonomous NPC | `day1` ✅ → `day10` |
| **Chapter 2 · Living Citizens** | Day 11 – 21 | Character Studio (looks + soul), 28 street mocap clips, interruptible streaming voice & lip-sync, sub-100ms street reflexes, 5-tier social graph & social rules, 14-citizen community at 60 FPS | `day11` → `day21` |
| **Chapter 3 · Emergent Stories & Live Director** *(Preview 🔮)* | Day 22 – 30 | **Coming next:** A live world director that turns the living block into an emergent story sandbox—rumors rippling across citizens, multi-character memory chains, playable street scenarios, and shareable world seeds (`Share Seed #42 · Meet the same citizens`) | `day22` → `day30` |

> 💬 **Feedback & Ideas Welcome!**
> This is a 30-day open build and we're shaping upcoming chapters in the open. Have ideas for **Chapter 3** scenarios, want a specific 3D module, or hit any snag running Day 1? [Open an Issue](https://github.com/ZeshenTian/freeblock/issues) and tell us what you want to see next!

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
