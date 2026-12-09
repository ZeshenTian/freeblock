[← Back to README](../../README.md) · **English** · [简体中文](day-07.zh-CN.md) · [← Prev: Day 6](day-06.md) · [Next: Day 8 →](day-08.md)

---

# Day 7 (`v0.3.7` · M3) — Drivable Coupe, Yielding Two-Way Street Traffic AI, Headlights & Horn

Branch: [`day7`](https://github.com/ZeshenTian/freeblock/tree/day7) · Live Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · Tech Spec: [`docs/DRIVING.md`](../DRIVING.md) · AI Skill: [`skills/drivable-street-traffic`](../../skills/drivable-street-traffic/SKILL.md) · **100% MIT Code & World · Zero API Keys Needed**

<p align="center">
  <img src="../media/day7-cover-16x9.jpg" alt="FreeBlock Day 7 — Drivable Crimson Coupe cruising wet neon Mercer Street alongside yielding two-way traffic" width="100%" />
</p>

<p align="center">
  <img src="../media/day7-contact-sheet.jpg" alt="FreeBlock Day 7 — 10-frame showcase: glowing boarding ring, daytime cruise, U-turn with headlights, neon street drive, traffic brake-dive yielding & curb parking" width="100%" />
</p>

## Highlights

1. **Drive Mercer Street Yourself (`E` Board/Exit · `WASD` · `Space` Brake · `L` Headlights · `H` Horn)**
   - **Glowing Boarding Ring & Safe Door Exit**: Spot the crimson coupe parked outside the 24/7 Store with its floating diamond beacon and ground perimeter glow. Press `E` within `3.75 m` (or click **Drive Coupe (E)** / `?drive=1`) to snap smoothly into third-person chase-cam driving.
   - **Anti-Trap Safety Guards**: High-speed exits (`|speed| > 1.6 m/s`) are blocked until you brake (`Space`), and exiting probes 12 door-clearance offsets so you never clip into walls, curbs, or traffic.
   - **Dynamic `SpotLight` Headlights & Procedural Dual-Tone Horn**: Press `L` to ignite real-time headlights across wet neon asphalt (pairs with Day 3's **Neon Blaze** preset), and press `H` for a procedural Web Audio dual-tone horn (`318 Hz + 405 Hz`) with zero external sound files.

2. **6-Car Two-Way Yielding Traffic AI (`client/world/street-traffic.js`)**
   - Yellow NYC taxis, dark sedans, and crimson coupes circulate in both directions along Mercer Ave, automatically obeying live red/green overhead traffic lights (`18 s` cycle).
   - **Live Yielding & Brake-Dive Pitch**: Cut across a lane, park in front of oncoming traffic, or step onto the crosswalk—traffic vehicles project your rotated vehicle/pedestrian footprint, slam the brakes with visible forward nose-dive pitch (`rotation.x`) and bright brake taillights, and emit `car_brake` / `traffic_horn` events.

3. **Zero-UI-Coupling Reusable Modules & AI Skill**
   Drop [`client/world/mercer-vehicle.js`](../../client/world/mercer-vehicle.js), [`client/world/player-vehicle.js`](../../client/world/player-vehicle.js), and [`client/world/street-traffic.js`](../../client/world/street-traffic.js) into any Three.js scene—or hand [`skills/drivable-street-traffic/SKILL.md`](../../skills/drivable-street-traffic/SKILL.md) to your coding agent:

   ```js
   import { mercerVehicle } from './client/world/mercer-vehicle.js';
   import { createPlayerVehicle } from './client/world/player-vehicle.js';
   import { createStreetTraffic } from './client/world/street-traffic.js';

   const traffic = createStreetTraffic(street, { onEvent: e => console.log(e.type) });
   scene.add(traffic.root);
   const car = createPlayerVehicle({
     scene, model: mercerVehicle(street), start: { x: -3.6, y: -0.16, z: -1, yaw: Math.PI },
     floorAt: (x, z) => walking.floorAt(x, z),
     blocked: (p, r) => walking.blocks(p, r, 1.3) || traffic.isBlocked(p.x, p.z, r),
   });
   ```

## Architecture Summary

- **Shared-Buffer Vehicle Cloner (`client/world/mercer-vehicle.js`)**: Clones named vehicle meshes straight from `mod_base_street.glb` (`veh_templates`), auto-aligns headlights to `+Z`, clones only emissive lamp materials per car (preventing shared brake-light bleed), and includes a procedural coupe fallback.
- **Player Vehicle Controller (`client/world/player-vehicle.js`)**: Substepped 3-point OBB clearance (`-front`, `0`, `+front`), speed-scaled steering, `SpotLight` headlight beam, Web Audio dual-tone horn, and 12-candidate safe exit search.
- **Two-Way Traffic AI (`client/world/street-traffic.js`)**: 6-car opposite-lane loop synced to street traffic-signal emissives, yielding to rotated player vehicles, pedestrians (including Alex the guide NPC), and upstream jams with realistic brake-dive pitch animation.
- **Clean Continuity with Day 1–6**: All 14 Day 6 interactive fixtures, Day 6 markerless Affordance Detector, Day 5 Rapier3D walking & Ghost Mode, Day 4 Auto-Nav guide NPC, Day 3 4-axis weather/lighting, Day 2 Lego street slots, and Day 1 3D asset inspector stay 100% intact.

## Quick Start

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Optional URL params:
- `?mode=walk` (Day 7 Walk, Drive & Interact default) · `?drive=1` (boot straight in the driver's seat) · `?drive=1&preset=neon_blaze&headlights=1` (night neon drive with headlights on)
- `?demo=interact_tour` / `curb_walk` / `ghost_fly` · `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand` · `?ghost=1`
- `?mode=lighting` (Day 3) · `?mode=slots` (Day 2) · `?mode=inspector` (Day 1) · `?lang=zh` · `?backend=webgl2` · `?hud=0`
