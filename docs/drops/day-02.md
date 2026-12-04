[← Back to README](../../README.md) · **English** · [简体中文](day-02.zh-CN.md) · [← Prev: Day 1](day-01.md) · [Next: Day 3 →](day-03.md)

---

# Day 2 (`v0.1.5`) — Lego Street Slots Workbench & `slot-loader.js`

Branch: [`day2`](https://github.com/ZeshenTian/freeblock/tree/day2) · **100% Original MIT License · Zero API Keys Needed**

## What's New in Day 2

1. **Interactive Lego Street Slots Workbench (Default Mode)**
   - **Holographic Empty Slots**: Clear all slots to reveal glowing cyan wireframe alcoves, corner brackets, and live dimensions (`8.0 × 7.0 × 3.4m`).
   - **Spin-and-Snap Drop Physics**: Hot-swapping any shop spins the outgoing module out (releasing GPU memory cleanly) and snaps the new module down from above with a spring bounce and landing shockwave pulse.
   - **Cross-Slot Swapping & 2 Zero-KB Procedural Easter Eggs**: Swap any built-in shop into any slot with automatic scaling, or snap in the **Cyber Cube Gallery** and **Neon Vending Hub** (pure Three.js procedural geometry, `0 KB` external assets).
   - **3D Rubik's Cube Orbital Assembly Showcase**: Toggle showcase mode to watch modular street pieces orbit and assemble smoothly around the block.
   - **Drag & Drop Custom `.glb` Auto-Fit**: Drop any local `.glb` file directly onto the viewport or a slot card—`autoFitToSlot()` automatically grounds (`minY = 0`), centers, and uniformly scales it into the slot. Fine-tune angle/offset/scale and export an updated `street-slots.json`.
   - **Seamless Mode Switch**: Toggle between **Lego Slots (Day 2)** and **Asset Inspector (Day 1)** anytime from the top pill, or walk right inside any mounted shop with **Free Roam (`WASD`)**.

2. **5-Line Reusable `StreetSlotLoader` ([`client/world/slot-loader.js`](../../client/world/slot-loader.js))**
   Drop FreeBlock's Lego street assembly into any Three.js WebGPU / WebGL2 project with zero UI coupling (full spec in [`docs/SLOTS.md`](../SLOTS.md)):

   ```js
   import { StreetSlotLoader } from './client/world/slot-loader.js';

   const slotLoader = new StreetSlotLoader();
   scene.add(await slotLoader.loadBaseStreet());
   await slotLoader.mountModule('slot_convenience_store', '/worlds/assets/mercer/mod_convenience_store.glb');
   ```

## Quick Start (Day 2 View)

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Useful URL params: `?mode=slots` (Day 2 default), `?mode=inspector` (Day 1 viewer), `?backend=webgl2`, `?lang=zh`, `?hud=0`.
