[← Back to README](../../README.md) · **English** · [简体中文](day-03.zh-CN.md) · [← Prev: Day 2](day-02.md) · [Next: Day 4 →](day-04.md)

---

# Day 3 (`v0.2.0`) — Real-Time 4-Axis Weather & Lighting Workbench, `atmosphere-controller.js` & AI Skill

Branch: [`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) · Live M1 Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · **100% Original MIT License · Zero API Keys Needed**

<p align="center">
  <img src="../media/day3-cover-16x9.jpg" alt="FreeBlock Day 3 — Real-Time WebGPU Weather, Vivid Neon, Daylight & Full Moon" width="100%" />
</p>

<p align="center">
  <img src="../media/day3-contact-sheet.jpg" alt="FreeBlock Day 3 — 2×5 Ten-State Real-Time Weather & Lighting Showcase" width="100%" />
</p>

## What's New in Day 3

1. **Open-Source Real-Time Weather & Lighting Playground (Default Mode)**
   Clone, run `npm run dev`, and freely play right in your browser—no API keys or shaders to compile by hand:
   - **4 Focused, Independently Draggable Axes**: Click **Weather**, **Lights**, **Day**, or **Night**, then drag horizontally right across the 3D street to control one unmistakable visual dimension at a time:
     1. **Weather (`Dry → Damp → Rain → Snow`)**: Watch dry asphalt darken with damp reflections, break into heavy 3D rain streaks and concentric puddle ripples, then seamlessly crossfade into 920 wind-fluttering 3D snowflakes with realistic road accumulation (complete with darker slushy tire-track ruts, snowy trees/awnings/curbs, and dry sheltered zones under the overpass).
     2. **Night Lights (`Faint Sparks → Vivid Neon Flicker`)**: Sweep from a quiet dark night with scattered twinkling sparks up through streetlights, warm shop interiors, and hyper-vivid electric cyan, hot magenta, ultraviolet, and emerald neon tubes with live ballast flicker synced to wet-road reflections.
     3. **Daylight (`Overcast → Bright Sun`)**: Part thick procedural 3-octave FBM clouds to reveal crisp blue skies and raking directional sunlight shadows.
     4. **Night Sky (`Pitch Dark → Full Moon`)**: Shift from a pitch-dark clouded midnight to a starry night crowned by a crisp circular full moon casting cool silver shadows down Mercer Ave.
   - **5 Curated Presets + Save / Import / Share**: One-click **Winter Snow**, **Neon Blaze**, **Sunny Day**, **Full Moon**, and **Overcast** presets, **Auto Sweep** showcase, **Export / Import `lighting-recipe.json`**, and **Share URL** permalinks (`?preset=winter_snow`, `?axis=weather&weather=0.95`, etc.).
   - **Remix with Day 2 Lego Slots & Free Roam**: Drop any custom `.glb` building into a slot in **Slots** mode, jump straight back into **Lighting**, and walk inside your own building under snow, rain, or neon (`WASD`).

2. **5-Line Standalone `AtmosphereController` ([`client/world/atmosphere-controller.js`](../../client/world/atmosphere-controller.js))**
   Drop FreeBlock's entire WebGPU / WebGL2 TSL weather & lighting engine into any Three.js (`r180+`) project with zero UI coupling (full architecture & shader spec in [`docs/ATMOSPHERE.md`](../ATMOSPHERE.md)):

   ```js
   import { AtmosphereController } from './client/world/atmosphere-controller.js';

   const atmosphere = new AtmosphereController({ scene, renderer });
   atmosphere.attachStreet(streetRoot);
   atmosphere.setWeather(0.95); // Dry -> Damp -> Rain -> Heavy Snow + Accumulation
   // In render loop: atmosphere.update(dt, camera); atmosphere.renderReflection(camera); renderer.render(scene, camera);
   ```

3. **Reusable Open-Source AI Skill: [`webgpu-atmosphere-weather`](../../skills/webgpu-atmosphere-weather/SKILL.md)**
   Want your own AI coding agent (Claude Code, Codex, Antigravity, Cursor, etc.) to build this exact rain-to-snow, vivid AgX neon, planar wet-reflection, and dynamic cloud/moon pipeline on your own 3D project? Copy [`skills/webgpu-atmosphere-weather/`](../../skills/webgpu-atmosphere-weather/SKILL.md) into your skills folder—it bundles the 5-step playbook, copy-ready TSL formulas, and the exact WebGPU traps we hit and solved (`screenUV.flipX()`, AgX chroma compression, `PointLight.visible` stalls, shelter SDFs, tire-rut snow breakup, and headless Metal GPU capture).

## Technical Highlights

- **Single Geometry / PBR Set**: `0` extra Day/Night/Snow GLBs—everything runs live via TSL uniforms and pre-baked dual HDR PMREM blending (`0` GPU memory delta during drag).
- **0.5× Planar Reflections + Rain Ripples**: Whitelisted `REFLECTION_LAYER` mirror pass sampled via `screenUV.flipX()`, Schlick Fresnel, and procedural puddle ripples that automatically freeze out under heavy snow.
- **AgX-Safe Vivid Neon**: Fixed `10`-light `PointLight` pool (`intensity` only, never `.visible`) + soft-compressed wet-road neon bounce so saturated colors stay jewel-rich instead of washing pastel white under `AgXToneMapping`.

## Quick Start (Day 3 Workbench)

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Useful playground URL params:
- `?mode=lighting` *(Day 3 default)* · `?mode=slots` *(Day 2)* · `?mode=inspector` *(Day 1)*
- `?preset=winter_snow` · `?preset=neon_blaze` · `?preset=full_moon` · `?preset=sunny_day` · `?preset=overcast_day`
- `?axis=weather&weather=0.95` · `?lang=zh` · `?backend=webgl2` · `?hud=0`
