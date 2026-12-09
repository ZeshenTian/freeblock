---
name: street-chaos-director
description: Add a 10-citizen emergent street chaos loop (coffee snatch relays, shove knockback, crowd scare stampedes, traffic brake-dive reactions, 45-deg God View, offline Web Audio SFX, and tabloid recap) to any Three.js WebGPU/WebGL scene. Trigger when building GTA-style NPC crowd reactions, god-view sandbox pranks, relay chase state machines, or procedural street chaos in Three.js.
license: MIT
---

# Street Chaos Director & 45° God View (Three.js WebGPU / WebGL)

Drop a **living 10-citizen emergent chaos loop**—3-skill prank targeting (`1 Snatch`, `2 Shove`, `3 Scare`), relay coffee chases, ground-spill puddles, traffic brake-dive stampedes, procedural Web Audio SFX, 45° God View camera, and a bilingual Tabloid recap—into any Three.js scene with zero API keys and zero UI coupling.

## Reusable Modules in This Repo

- `client/director/god-director.js` (`createGodDirector`, `SKILLS`) — Pure state machine for relay coffee snatches, rival shoves, crowd stampedes, traffic brake/horn hooks, 3 live challenges, 30s Chaos Rush, and bilingual tabloid recap generation.
- `client/director/town-cast.js` (`createTownCast`, `PROFILES`, `PACE_SPEEDS`) — 10-citizen crowd controller with A* routing, knockback/gesture blending, anti-overlap screen-projected speech bubbles, and selection ring highlights.
- `client/world/coffee-props.js` (`createCoffeeProps`) — Procedural 3D hot-coffee cups with rising steam wisps and ground-spill puddles (no external `.glb` or texture files).
- `client/audio/town-sfx.js` (`createTownSfx`) — Zero-asset Web Audio synthesizer for snatch zips, shoves, stampedes, tire screeches, spills, and tabloid chimes.
- `src/town-hud.js` (`createTownHud`) — Minimalist 3-skill toolbar, collapsible challenge tracker, 2-line news ticker, and Tabloid recap modal.

## 10-Line Integration (Any Three.js Scene)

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
// On citizen click: director.issueSkill(id, 'snatch_coffee'); per-frame: director.tick(dt);
```

## Architecture Blueprint

1. **Pure Director State Machine, Dumb Visual Cast**:
   - Keep chase relay logic, temper escalation, challenge tracking, and tabloid scoring inside `god-director.js` with pure callbacks (`onSpeech`, `onSfx`, `onCoffeeChange`) so the entire chaos loop can be unit-tested in Node (`scripts/test-town-director.mjs`) in `< 25 ms` without WebGL.
2. **Cat-Laser-Pointer 3-Skill Loop**:
   - Let players pick a skill (`1 Snatch`, `2 Shove`, `3 Scare`) and click any citizen directly in 3D space—no deep menus, no prompt boxes. Every click must trigger an immediate physical motion, speech bubble, sound cue, and downstream chain reaction (e.g. scared locals darting into traffic lanes to trigger car brake-dive stops).
3. **Anti-Overlap Speech Bubbles & Spill Auto-Refill**:
   - Project active citizen speech bubbles into 2D viewport space and push overlapping rects apart vertically so chaotic 10-citizen stampedes remain readable.
   - If a blocked coffee runner gets cornered for `> 1.5 s`, drop a 3D spill puddle on the pavement and auto-refill a fresh cup on another citizen so the loop never stalls.
4. **45° God View + Seamless Street/Car Continuity**:
   - Toggle `V` to smoothly transition between eye-level street walk/drive and an angled 45° overhead God View (`WASD` pan), letting players both orchestrate wide-angle stampedes and jump back down to drive the coupe (`E`).

## Non-Negotiable Engineering Guardrails

- **Immediate HUD Sync on Mode Exit**: When leaving Play Town mode, hide `town.root`, dismiss any open tabloid overlay, clear projected speech bubbles, and keep the top navigation bar above overlays so users are never trapped.
- **Zero External Asset Failure**: Synthesize coffee cups, spill puddles, and street SFX procedurally so the mode boots with `0` console errors and `0` missing-file 404s on static GitHub Pages subpaths.
- **Clean Disposal**: Call `sfx.dispose()`, `cast.dispose()`, `car.dispose()`, and `traffic.dispose()` on teardown.
