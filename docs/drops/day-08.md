[← Back to README](../../README.md) · **English** · [简体中文](day-08.zh-CN.md) · [← Prev: Day 7](day-07.md)

---

# Day 8 (`v0.3.8` · M3) — Street Coffee Heist Chaos, 45° God View, Tabloid Recap & Offline Web Audio SFX

Branch: [`day8`](https://github.com/ZeshenTian/freeblock/tree/day8) · Live Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · Tech Spec: [`docs/COFFEE-HEIST.md`](../COFFEE-HEIST.md) · AI Skill: [`skills/street-chaos-director`](../../skills/street-chaos-director/SKILL.md) · **100% MIT Code & World · Zero API Keys Needed**

<p align="center">
  <img src="../media/day8-cover-16x9.jpg" alt="FreeBlock Day 8 — Street coffee heist chase across Mercer Street with yielding taxi and live citizen speech bubbles" width="100%" />
</p>

<p align="center">
  <img src="../media/day8-contact-sheet.jpg" alt="FreeBlock Day 8 — 10-frame showcase: hot oat latte snatch, street chase, taxi brake-dive, 45-deg God View stampede, 3-skill HUD & Mercer Street Tabloid recap" width="100%" />
</p>

## Highlights

1. **Cat-Laser-Pointer 3-Skill Street Chaos (`1 Snatch` · `2 Shove` · `3 Scare` · `V` God View)**
   - **Click-to-Spark Relay Chases**: Pick a skill (`1` Snatch/Relay, `2` Shove Chaos, `3` Scare Crowd) and click any of the 10 Mercer Street residents directly in 3D space—no deep menus or API keys. Snatching the steaming oat latte triggers a multi-citizen relay chase across sidewalks and lanes, spilling coffee onto the pavement with automatic refill if a runner gets cornered.
   - **45° God View & Traffic Stampedes**: Press `V` (or click **God View**) to lift into a 45° overhead director view (`WASD` to pan) while scared locals dart into crosswalks and force oncoming taxis and sedans into brake-dive emergency stops.
   - **30s Chaos Rush & Mercer Street Tabloid**: Trigger a 30-second rush or click **Tabloid** anytime to publish a bilingual front-page recap tallying coffee snatches, cars halted, and locals pulled into the street theater—backed by zero-asset procedural Web Audio SFX (`client/audio/town-sfx.js`).

2. **Zero-UI-Coupling Chaos Director Modules & AI Skill**
   Drop [`client/director/god-director.js`](../../client/director/god-director.js), [`client/director/town-cast.js`](../../client/director/town-cast.js), [`client/world/coffee-props.js`](../../client/world/coffee-props.js), and [`client/audio/town-sfx.js`](../../client/audio/town-sfx.js) into any Three.js scene—or hand [`skills/street-chaos-director/SKILL.md`](../../skills/street-chaos-director/SKILL.md) to your coding agent:

   ```js
   import { createTownCast } from './client/director/town-cast.js';
   import { createGodDirector } from './client/director/god-director.js';
   import { createTownSfx } from './client/audio/town-sfx.js';

   const sfx = createTownSfx();
   const cast = await createTownCast({ scene, grid, floorAt, isBlocked });
   const director = createGodDirector(cast.citizens, {
     onSpeech: (c, text) => cast.say(c.id, text),
     onSfx: type => sfx.play(type),
     onCoffeeChange: (holderId, spillPos) => cast.syncCoffee(holderId, spillPos),
   });
   director.issueSkill(pickedCitizenId, 'snatch_coffee');
   ```

## Architecture Summary

- **Pure Chaos State Machine (`client/director/god-director.js`)**: Orchestrates relay coffee interceptions, shove knockbacks, crowd scare waves, traffic brake/horn reactions, 3 live challenges, 30s Rush timer, and bilingual Tabloid generation—100% unit-tested in Node (`scripts/test-town-director.mjs`).
- **10-Citizen Cast & Anti-Overlap Bubbles (`client/director/town-cast.js`)**: Drives 10 Mercer residents with A* street routing, gesture/knockback playback, target ring highlights, and screen-projected speech bubbles that automatically resolve vertical overlaps.
- **Procedural 3D Coffee & Offline Web Audio (`coffee-props.js` & `town-sfx.js`)**: Synthesizes steaming handheld cups, ground-spill puddles, and street chaos SFX in pure code with zero external asset 404s.
- **Clean Continuity with Day 1–7**: `Play Town` (`?mode=play`) boots as the default live experience while keeping `Workbench` modes (`Walk & Play` with Day 7 drivable coupe & 6-car traffic + Day 6 14 fixtures & Affordance Detector + Day 5 physics walking & Ghost Mode, Day 4 Auto-Nav, Day 3 Lighting, Day 2 Slots, and Day 1 Inspector) one click away.

## Quick Start

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Optional URL params:
- `?mode=play` (Day 8 Play Town default: 3-skill coffee heist chaos, 45° God View & Tabloid)
- `?mode=walk` (Day 7 Walk, Drive & Interact) · `?drive=1` · `?drive=1&preset=neon_blaze&headlights=1`
- `?demo=interact_tour` / `curb_walk` / `ghost_fly` · `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand` · `?ghost=1`
- `?mode=lighting` (Day 3) · `?mode=slots` (Day 2) · `?mode=inspector` (Day 1) · `?lang=zh` · `?backend=webgl2` · `?hud=0`
