[← Back to README](../../README.md) · **English** · [简体中文](day-06.zh-CN.md) · [← Prev: Day 5](day-05.md) · [Next: Day 7 →](day-07.md)

---

# Day 6 (`v0.3.6` · M3 Start) — Declarative Street Interactions, 14 Interactive Props & Event Receipts

Branch: [`day6`](https://github.com/ZeshenTian/freeblock/tree/day6) · Live Demo: **[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · Tech Spec: [`docs/INTERACTIONS.md`](../INTERACTIONS.md) · AI Skill: [`skills/interactive-world-fixtures`](../../skills/interactive-world-fixtures/SKILL.md) · **100% MIT Code & World · Zero API Keys Needed**

<p align="center">
  <img src="../media/day6-cover-16x9.jpg" alt="FreeBlock Day 6 — Interactive Street Fixtures, Neon Jukebox, Bank Alarm Strobe & Custom Corner Newsstand" width="100%" />
</p>

<p align="center">
  <img src="../media/day6-contact-sheet.jpg" alt="FreeBlock Day 6 — 10-frame showcase across Bank Alarm strobe & reset, Afterglow Bar jukebox, 24/7 Store espresso bar & custom Mercer Daily newsstand" width="100%" />
</p>

## Highlights

1. **14 Live Proximity-Triggered Street & Interior Interactions (Starts Milestone 3)**
   Step onto any glowing mint approach ring within `2.2 m` and press `F` (or click the floating prompt / pick from the workbench dropdown / launch the built-in 3-stop **Interact Tour**):
   - **First Reserve Bank (5 actions)**: Trigger pulsing crimson emergency strobe & alarm tones (`trigger_bank_alarm`), reset back to calm (`reset_bank_alarm`), teller service (`bank_service`), rob bank (`rob_bank`), and touchscreen ATM (`use_atm`).
   - **Afterglow Neon Bar (3 actions)**: Ignite the retro Wurlitzer jukebox with pulsing neon glow & procedural Web Audio jazz chords (`toggle_jukebox`), order a cocktail (`order_drink`), and sit in the velvet booths (`sit_booth`).
   - **24/7 Convenience Store (3 actions)**: Brew fresh espresso (`buy_coffee`), grab a cold drink from the 3-door chiller (`grab_drink`), and ring up at the checkout island (`use_checkout`).
   - **Mercer Street Sidewalk (3 actions)**: Inspect the USPS blue mailbox (`inspect_mailbox`), search the street trash bin (`search_trash`), and read the runtime-registered **`Mercer Daily` Corner Newsstand** (`check_newsstand`).

2. **10-Line Custom Fixture Registry, Observable Receipts & AI Skill**
   Register custom interactive fixtures at runtime via [`client/world/mercer/actions.js`](../../client/world/mercer/actions.js) and subscribe to deduplicated action receipts via [`client/director/room-interactions.js`](../../client/director/room-interactions.js)—or hand [`skills/interactive-world-fixtures/SKILL.md`](../../skills/interactive-world-fixtures/SKILL.md) to your coding agent:

   ```js
   import { registerWorldFixture, createActions } from './client/world/mercer/actions.js';

   registerWorldFixture(manifest, {
     node: 'paper_box', action: 'read_paper',
     label: '翻阅晨报', labelEn: 'Read Morning Paper',
     approachPoints: [{ x: 6.4, y: 0, z: -5.5 }],
     tone: [620, 0.14, 0.18, 'sine'],
   });
   const actions = createActions({ manifest, modules });
   const near = actions.nearest(playerPos, 2.2);
   if (near) actions.triggerAction(near.action);
   ```

## Architecture Summary

- **Declarative Fixture Registry (`client/world/mercer/actions.js`)**: `registerWorldFixture(manifest, fixture)` validates unique node/action IDs and registers world-space approach coordinates, bilingual labels, and custom Web Audio cues without mutating built-in fixtures.
- **Approach Rings & Custom Prop (`client/world/fixture-markers.js`)**: Generates pulsing mint ground rings directly from the manifest and builds the procedural `Mercer Daily` newsstand prop as a live runtime registration example.
- **Deduplicated Event Receipts (`client/director/room-interactions.js`)**: `observeRoomInteractions()` wraps synchronous room actions to emit structured `{ type, position, sourceChannel }` receipts and cleanly unsubscribes via `AbortSignal`.
- **Markerless 3D Affordance & Seat Detector (`client/world/affordance-detector.js` & `client/npc/actions/seat-solver.js`)**: Pure-math 3D geometry solver that infers sittable pads, seating facing, body-cleared stand-up positions, approach points, and pluggable custom affordances (worktops, leanable rails) for unlabeled scenes (see [`docs/affordance-detector.md`](../affordance-detector.md)).
- **Full Street Mocap & Facial Expressions (`client/npc/locomotion-mixer.js`)**: Unlocks all street motion-capture clips plus ARKit facial expression presets and natural blinking for expressive NPC interaction demos.

## Quick Start

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open the local URL printed in your terminal (default `localhost:4173`). Optional URL params:
- `?mode=walk` (Day 6 Walk & Interact default) · `?demo=interact_tour` · `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand`
- `?ghost=1` · `?demo=curb_walk` / `ghost_fly` (Day 5) · `?mode=lighting` (Day 3) · `?mode=slots` (Day 2) · `?mode=inspector` (Day 1)
- `?lang=zh` · `?backend=webgl2` · `?hud=0`
