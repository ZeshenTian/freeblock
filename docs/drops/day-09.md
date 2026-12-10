[← Back to README](../../README.md) · **English** · [简体中文](day-09.zh-CN.md) · [← Day 8](day-08.md)

---

# Day 9 (`v0.3.9` · M3) — Build a Town, Open the Shops, Drive the Streets

[Day 9 branch](https://github.com/ZeshenTian/freeblock/tree/day9) · [Generator guide](../WORLD-GENERATOR.md) · [AI Skill](../../skills/vibe-world-generator/SKILL.md) · [MIT license](../../LICENSE)

<p align="center">
  <img src="../media/day9-cover-16x9.jpg" alt="FreeBlock Day 9 — a generated, playable city street in World Studio" width="100%" />
</p>

<p align="center">
  <img src="../media/day9-contact-sheet.jpg" alt="FreeBlock Day 9 browser captures of four themed streets, seed layouts, shop interiors, and driving" width="100%" />
</p>

## Highlights

1. **One seed builds a repeatable town.** Shuffle the seed to change the street plan. Walk a boulevard with side streets, cross a scramble intersection, or drive a loop around a park that spans several lots. Buildings step down from the center toward the edge.
2. **Four themes, four recognizable places.** New York gets a steel overpass you can shelter under. Shibuya gets diagonal crossings and a corner LED screen. The sunny coast gets a palm-lined boardwalk and piers. Chinatown gets a two-tier gateway, red lanterns over the road, and covered storefronts. Six lighting and weather presets carry the same streets from clear sun to wet dusk, neon rain, and a blizzard.
3. **Walk straight into the shops.** Generated towns open with three furnished Mercer GLBs already in place. Visit the convenience store, bank lobby, and Afterglow Bar. Swap a room from the catalog or drop in a self-contained baked GLB up to 4 MB. The adapter cuts a doorway and looks for places to sit. If a shop asset fails to load, the slot opens with a furnished procedural interior.
4. **Take the red coupe out.** The Day 7 vehicle brings steering, brakes, headlights, and a two-tone horn to Studio. Traffic yields at junctions and nearby pedestrians react to the horn. Step out and press `F` to sit on a bench, ring the shop bell, trigger the bank alarm, or play jazz at the bar.

## Use the generator without Studio

Run this in the repository root after `npm ci`. It builds a deterministic town, checks the share-link round trip, and prints its landmark, number of roads, and room IDs. Add `town.root` to a Three.js scene to render the procedural town. Studio adds the room loader, traffic, lighting, and controls on top.

```bash
node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import { generateTown } from './client/world/town-generator.js';
import {
  decodeBlueprintFromHash,
  encodeBlueprintToHash,
  validateAndRepairBlueprint,
} from './client/world/world-blueprint.js';

const { blueprint } = validateAndRepairBlueprint({
  meta: { seed: 42 },
  scale: 'district_2x2',
  theme: 'tokyo_shibuya_rain',
  archetype: 'scramble_cross',
});
const town = generateTown(blueprint);
try {
  assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(blueprint)), blueprint);
  console.log({
    landmark: town.landmarks[0].id,
    roads: town.roadGraph.nodes.length,
    rooms: town.roomSlots.map(({ id }) => id),
  });
} finally {
  town.dispose();
}
NODE
```

## How it works

- **The blueprint is the source of truth.** `world.blueprint.v1` describes the seed, layout, and slots. Validation repairs imports and reads older share links. The generator returns an instanced scene, road graph, walkable surfaces, shelters, and interaction points.
- **Two catalogs give you two ways to build.** Register a room GLB once in the room catalog and attach it to a slot. Save a hand-tuned town and its opening camera in the scene catalog to make the whole place selectable. [Room catalog](../../public/worlds/room-catalog.json) · [Scene presets](../../public/worlds/scene-presets.json) · [Authoring guide](../WORLD-GENERATOR.md)
- **The browser renders and runs everything locally.** Studio renders with AgX, real-time soft shadows, and reflections from a procedural sky. The 3×3 overview measured 116 draw calls in New York, 116 in Shibuya, 123 on the coast, and 117 in Chinatown on Apple M4 Metal. The baked-room path was tested with a synthetic GLB fixture. The packaged site uses repository assets and needs no API key or backend.

## Quick start

[Public FreeBlock playground](https://zeshentian.github.io/freeblock/?mode=play) runs from `main`. World Studio `v0.3.9` is on the `day9` branch. Use Node.js 22.13+ to launch it locally.

```bash
git clone --branch day9 https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

[Open local World Studio](http://localhost:4173/?mode=studio) or use the address printed in the terminal.

| Try | URL or controls |
| --- | --- |
| Five curated scenes | `?mode=studio&preset=shibuya_scramble_rain`. Other IDs are `ny_overpass_dusk`, `coastal_boardwalk_sun`, `chinatown_arch_neon`, and `mercer_flagship_classic`. |
| Build your own district | `?mode=studio&seed=42&scale=district_2x2&theme=tokyo_shibuya_rain&weather=night_rain`. Drag to orbit and scroll to zoom. |
| Four sizes | `single_street`, `crossroads`, `district_2x2`, `town_3x3` |
| Six weather presets | `day_clear`, `golden_afternoon`, `dusk_wet`, `night_rain`, `neon_blaze`, `snow_blizzard` |
| Walk and interact | Select **Play**, then click the scene to look around. `WASD` walks and `F` uses the nearby object. `Esc` releases the mouse. |
| Drive or fly | `E` enters or exits the car. `WASD` drives, `Space` brakes, `L` toggles headlights, and `H` honks. On foot, `G` toggles free flight, with `Space` up and left `Shift` down. |
| Share and present | **Export** saves the blueprint JSON. Append `#bp=<encoded blueprint>` to share it. Use `&lang=zh` for Chinese or `&hud=0` to hide controls. |
| Earlier workbenches | `?mode=play`, `?mode=walk`, `?mode=autonav`, `?mode=lighting`, `?mode=slots`, or `?mode=inspector` |

For static hosting, run `npm run build:pages` and serve the resulting `dist-pages/` directory.
