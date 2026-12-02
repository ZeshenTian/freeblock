# FreeBlock v0.1 (Day 1) — MIT 3D World Assets, WebGPU Viewer & World-Craft Skill

**FreeBlock** is an open-source, modular 3D living-world street block built for the modern web (Three.js + WebGPU/WebGL2).

**Day 1 (`v0.1`)** opens the entire foundational 3D architectural asset pack (100% original Blender-to-WebGPU `.glb` modules, **MIT License**), an interactive browser asset inspector with full-district simple free roam, and our reusable 3D world skill [`skills/web-3d-world/SKILL.md`](skills/web-3d-world/SKILL.md).

---

## What's Included / 本日包含

- **4 Original MIT 3D Modules (`16.63 MB` total, Meshopt + WebP PBR)**:
  - `mod_base_street.glb` (`7.83 MB`) — Compact 45 m street corridor with named shop slots & overpass
  - `mod_convenience_store.glb` (`3.31 MB`) — Walk-in 24/7 convenience store interior
  - `mod_bank_lobby.glb` (`2.11 MB`) — Walk-in neoclassical bank lobby interior
  - `mod_afterglow_bar.glb` (`3.38 MB`) — Walk-in neon bar interior & patio
- **Browser 3D Inspector + Simple Free Roam**:
  - Inspect each module in 360° orbit (`Textured` / `Clay` / `Wireframe` + Turntable)
  - Switch to **Full District** and enable **Free Roam** (`WASD` + Drag Look) to walk down the street
- **Reusable World-Craft Skill**:
  - [`skills/web-3d-world/SKILL.md`](skills/web-3d-world/SKILL.md) — Reusable MIT skill for building modular Blender + Three.js (WebGPU/WebGL2) 3D worlds.

## Quick Start / 快速运行

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:4173/` (add `?backend=webgl2` to test WebGL2 fallback, or `?lang=zh` for Chinese UI).

## License / 开源协议

All code, documentation, skills, and 3D `.glb` assets in FreeBlock v0.1 are released under the [MIT License](LICENSE). See [ASSETS.md](ASSETS.md) for full asset details.
