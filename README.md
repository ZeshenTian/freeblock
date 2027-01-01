# FreeBlock

[![CI](https://github.com/ZeshenTian/freeblock/actions/workflows/ci.yml/badge.svg)](https://github.com/ZeshenTian/freeblock/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[简体中文](README.zh-CN.md) · [Changelog](CHANGELOG.md) · [20-second teaser](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-en.mp4)

## FreeBlock 2.0 · 3D AI Town

[Play FreeBlock 2.0](https://zeshentian.github.io/freeblock/)

Follow Ada across Mercer Street to the bakery. Give each shop one vacancy instead of two, then compare where she went, whom she met and how much she earned.

With Node.js 22.13+, run `npm ci && npm run dev` and open the printed URL for English or add `?lang=zh` for Chinese. After building, open `dist/ai-town.html` directly for offline play. Resident decisions and dialogue use local rules by default. No API key is required. Saves stay in this browser. [Controls and simulation limits](playground/ai-town/README.md)

Local workbenches remain accessible at `?mode=play` (Mercer), `?mode=studio` and `?mode=studio&soul=1`. The links below point to previously released experiences.

### Existing online demos

| Studio / Experience | Live Demo | What You Can Do |
| --- | --- | --- |
| **1. Mercer Street (3D District)** | **[Open Mercer Street](https://zeshentian.github.io/freeblock/?mode=play&lang=en)** | Trigger a live coffee heist across a 3D street with vehicles, auto-nav, and an instant street tabloid |
| **2. World Studio (Town Builder)** | **[Open World Studio](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=en)** | Switch 4 city themes, place 9 walk-in shops, edit props, and jump straight into first/third-person play |
| **3. Character Studio (3D Sculptor)** | **[Open Character Studio](https://zeshentian.github.io/freeblock/character.html)** | Sculpt facial/body proportions with 50 sliders, dye outfits, and export reusable PNG/JSON character cards |
| **4. Behavior Studio (Causal Engine)** | **[Open Behavior Studio](https://zeshentian.github.io/freeblock/behavior.html?lang=en)** | Tune 21 economic, social, and personal parameters; watch 6 residents adapt and inspect full causal chains |
| **5. Multi-Generation Simulator** | **[Open 60-Year Sim](https://zeshentian.github.io/freeblock/generations/?lang=en)** | Fast-forward 60+ years through school, career, shops, family, inheritance, and multi-generation handoffs |
| **+ Soul Studio (Personality A/B)** | **[Open Soul Studio](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=en)** | Replay the same town seed with modified personality traits (and optional local Ollama / LLM chat in dev) |

[![A yellow car on Mercer Street at dusk](docs/media/street-dusk.jpg)](https://zeshentian.github.io/freeblock/?mode=play&lang=en)

---

## Why FreeBlock vs Classic 2D AI Town

| Dimension | Classic 2D AI Town | FreeBlock v1.0 |
| --- | --- | --- |
| **World & Space** | 2D top-down tile map | Walk-in 3D street & 9 enterable shops (WebGPU / WebGL2) |
| **Simulation Cost** | Requires continuous LLM API calls | **Zero-API-key deterministic core** runs 100% locally in browser |
| **Explainability** | Opaque prompt chains | **21-parameter counterfactual replay** with click-to-trace causal graphs |
| **Time Horizon** | Single-day loop | **60+ year life cycles** with career pivots, wills & multi-generation handoffs |
| **Authoring Tools** | Edit JSON / code by hand | **4 visual studios** (World, Character, Soul, Behavior) + standalone MIT repos |

---

## Four Visual Studios + Long-Horizon Engine

| [World Studio](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=en) | [Character Studio](https://zeshentian.github.io/freeblock/character.html) |
| --- | --- |
| ![Nine shops you can enter](docs/media/day10-nine-shops.jpg) | ![Sculpting a face in Character Studio](docs/media/character-editor.jpg) |
| Design a walkable street across New York, Shibuya, Coast, and Chinatown themes. Swap 9 MIT-licensed walk-in shops and export blueprints. ([Guide](docs/VIBE-WORLD-STUDIO.md) · [Standalone](https://github.com/ZeshenTian/world-studio)) | Shape residents with 50 sliders, swap lighting/poses, and export editable JSON cards or HD PNG portraits. ([Walkthrough](docs/drops/day-16.md) · [Standalone](https://github.com/ZeshenTian/character-studio)) |

| [Soul Studio](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=en) | Behavior Studio & 60-Year Generations |
| --- | --- |
| ![A-Yin at the jukebox in Soul Studio](docs/media/day11-street.jpg) | **Pure procedural 3D & zero-LLM rules.** In [Behavior Studio](https://zeshentian.github.io/freeblock/behavior.html?lang=en), raise bread price or lower trust and watch causal event chains branch in real time. In [Generations](https://zeshentian.github.io/freeblock/generations/?lang=en), fast-forward 60+ years and pass the family album to the next generation. |
| Fix seed 42, flip curiosity from 96 to 0, and compare A-Yin’s autonomous choices side by side. ([Guide](docs/drops/day-11.md)) | Fully deterministic, offline-capable, and covered by `node --test`. |

---

## 5-Layer Architecture & Extension Points

```text
+-----------------------------------------------------------------------+
| 5. Studios & UI         World / Character / Soul / Behavior / Gen UI  |
+-----------------------------------------------------------------------+
| 4. Long-Horizon & Rules Multi-Gen Life Engine (examples/generations)  |
|                         Zero-LLM Causal Engine (src/lake/life)        |
+-----------------------------------------------------------------------+
| 3. Autonomy & Director  Auto-Nav, Affordances, Traffic, Room Events   |
+-----------------------------------------------------------------------+
| 2. 3D World & Physics   Three.js (WebGPU/WebGL2), Rapier3D, Meshopt   |
+-----------------------------------------------------------------------+
| 1. Portable Assets      MIT GLB Shops, Avatars/Mocap¹, JSON Cards  |
+-----------------------------------------------------------------------+
```

¹ Third-party character and motion assets include CC0, CC BY and CMU material. See [asset credits and reuse terms](ASSETS.md) before redistributing them.

**Where to hack or fork:**
- **Swap or add 3D shops**: Drop a Meshopt-compressed `.glb` into `public/worlds/assets/shops/` and register its doorway/seats in `public/worlds/room-catalog.json` ([World Generator Guide](docs/WORLD-GENERATOR.md)).
- **Plug in local or cloud LLMs**: Run `FREEBLOCK_SOUL_MODEL=ollama OLLAMA_MODEL=qwen2.5:0.5b npm run dev` (or set `OPENCODE_API_KEY`) to connect live dialogue to Soul Studio ([Runbook](RUNBOOK.md)).
- **Reuse the causal behavior engine**: Import `src/lake/life/town.js` and `src/lake/life/settings.js` directly in Node.js or any browser app—zero external runtime dependencies.

---

## Run Locally

Requires **Node.js ≥ 22.13**.

```sh
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

| Local Entry | Path |
| --- | --- |
| Mercer Street | `/?lang=en` |
| World Studio | `/?mode=studio&view=build&lang=en` |
| Character Studio | `/character.html` |
| Behavior Studio | `/behavior.html?lang=en` |
| Multi-Generation Simulator | `/generations/?lang=en` |
| Soul Studio | `/?mode=studio&soul=1&lang=en` |

Run `node --test scripts/test-*.mjs` to execute the full deterministic test suite, and `npm run build:pages` to assemble a self-contained static bundle in `dist-pages/`. See [RUNBOOK.md](RUNBOOK.md) for verification workflows.

---

## Maintenance Status & License

**`v1.0.0` is the milestone final open-source release of FreeBlock.** All core studios, simulations, and tests are feature-complete and stable. The project is released under the [MIT License](LICENSE) (see [ASSETS.md](ASSETS.md) for third-party CC0/CC-BY credits)—forks, remixes, and custom towns are warmly encouraged. Maintainers will only review **bug fixes and security PRs** going forward (see [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md)).

### Inspired Commercial Title — Twinbridge (*双桥人生*)

Built on the open-source design philosophy explored in FreeBlock, an independent full commercial life-simulation title—**Twinbridge (*双桥人生*)**—is currently in separate development with expanded art, deeper social narratives, and bespoke worldbuilding. Stay tuned for future announcements.
