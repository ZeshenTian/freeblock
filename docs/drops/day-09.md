[← Back to README](../../README.md) · **English** · [简体中文](day-09.zh-CN.md) · [← Day 8](day-08.md)

---

# Day 9 (`v0.3.9` · M3) — World Studio v2, 4-Theme Seeded Towns & 9 Walk-In MIT Shops

[Live World Studio](https://zeshentian.github.io/freeblock/?mode=studio) · [Day 9 branch](https://github.com/ZeshenTian/freeblock/tree/day9) · [Generator guide](../WORLD-GENERATOR.md) · [Asset manifest](../../ASSETS.md) · [AI Skill](../../skills/vibe-world-generator/SKILL.md) · [MIT license](../../LICENSE)

<p align="center">
  <img src="../media/day9-studio-v2.jpg" alt="FreeBlock Day 9 — World Studio v2 with 2x2 zero-scroll dock, 2D block slot map, and generated New York dusk town" width="100%" />
</p>

<p align="center">
  <img src="../media/day9-shops-contact-sheet.jpg" alt="FreeBlock Day 9 — 6 brand-new Blender-crafted walk-in MIT shops: Corner Cafe, Ramen Shop, Retro Arcade, 24h Laundromat, Barber Shop, and Antique Shop" width="100%" />
</p>

## Highlights

1. **World Studio v2: 4 distinct city themes, 4 scales, orthogonal Time × Weather.**
   - **City themes with real architectural contrast**: Switch between **New York** (brownstone brick, black fire escapes, rooftop water towers, steel overpass, yellow cabs), **Shibuya** (glass curtain walls, 109-style corner cylinder & twin LED screens, layered vertical neon signs, scramble crosswalks), **Coast** (palm boardwalk & piers), and **Chinatown** (two-tier archway, red street lanterns & covered arcades) without losing your current seed, scale, time, weather, or shop lineup.
   - **4 road-network scales**: `1×·3` (single street), `Cross·4` (orthogonal intersection), `2×2·6` (loop road & central park), and `3×3·9` (multi-block town) hosting `3 / 4 / 6 / 9` walk-in storefronts.
   - **Orthogonal Time × Weather**: Independently combine `Day / Dusk / Night` with `Clear / Cloudy / Rain / Snow` (12 combinations, including dynamic snow accumulation & clean restoration).
2. **9 Walk-In MIT Shops (6 Brand-New Blender-Crafted Modules + 3 Mercer Classics).**
   - Every city theme automatically pairs curated walk-in shops, and every storefront can be swapped live via the **2D block map** or **3D storefront slot picker** (or by dropping your own `≤4 MB` baked `.glb`):
     - **Corner Cafe** (`mod_corner_cafe.glb`, 2.31 MB) — Espresso bar, pastry case, herringbone floor, `[F]` steam & extraction FX
     - **Ramen Shop** (`mod_ramen_shop.glb`, 1.88 MB) — Open broth kitchen, kumiko booths, paper lanterns, `[F]` chime & simmering broth FX
     - **Retro Arcade** (`mod_retro_arcade.glb`, 2.31 MB) — CRT cabinet rows, center island, neon wall art, `[F]` 8-bit coin insert FX
     - **24h Laundromat** (`mod_laundromat.glb`, 1.98 MB) — Stacked stainless washers, folding tables, detergent vendor, `[F]` drum spin cycle FX
     - **Barber Shop** (`mod_barber_shop.glb`, 1.92 MB) — Chrome barber chairs, classic mirrors, tonic shelves, `[F]` barber pole & clippers FX
     - **Antique Shop** (`mod_antique_shop.glb`, 2.67 MB) — Mahogany curios, brass gramophone, grandfather clock, `[F]` chime & gramophone FX
     - Plus the 3 Mercer classics (**24/7 Store**, **Bank Lobby**, **Afterglow Bar**) and an automatic **Procedural Shop** fallback.
   - Full Blender procedural craft scripts (`tools/shop-craft/`), GLB audit tool (`audit_glb.py`), and reference sheets (`refs/`) are open-sourced under MIT.
3. **Walk, drive, fly, and interact straight inside your generated town.**
   - Click **Play** to drop into the street at any time: `WASD` to walk straight through open shop doorways, `F` to trigger shop-specific audio/visual interactions or sit on benches, `E` to drive the crimson coupe through yielding two-way traffic (`Space` brake, `L` headlights, `H` horn), and `G` to toggle free-fly ghost camera.

<p align="center">
  <img src="../media/day9-contact-sheet.jpg" alt="FreeBlock Day 9 — four themed streets, seed layouts, shop interiors, and driving" width="100%" />
</p>

## Use the generator without Studio

Run this in the repository root after `npm ci`. It builds a deterministic town, checks the share-link round trip, and prints its landmark, number of roads, and room IDs. Add `town.root` to a Three.js scene to render the procedural town.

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

- **Blueprint as source of truth.** `world.blueprint.v1` / `v2` describes the seed, scale, city theme, orthogonal `timeOfDay` + `weatherKind`, and shop slot bindings. Validation repairs imports and stays backward-compatible with older `#bp=` share links.
- **Two catalogs + open-source Blender shop pipeline.** Register a walk-in `.glb` once in [public/worlds/room-catalog.json](../../public/worlds/room-catalog.json), or save a full town blueprint in [public/worlds/scene-presets.json](../../public/worlds/scene-presets.json). Inspect or remix all 6 shop generators in [`tools/shop-craft/`](../../tools/shop-craft/). [Authoring guide](../WORLD-GENERATOR.md) · [Asset manifest](../../ASSETS.md)
- **100% client-side, zero API keys.** Studio renders with AgX tone mapping, real-time soft shadows, and procedural sky reflections (`112–124` draw calls on 3×3 towns on Apple M4 Metal). Everything ships inside `dist-pages/` for static GitHub Pages hosting.

## Quick start

Play live on GitHub Pages: **[https://zeshentian.github.io/freeblock/?mode=studio](https://zeshentian.github.io/freeblock/?mode=studio)**

Or run locally with Node.js 22.13+:

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

Open [http://localhost:4173/?mode=studio](http://localhost:4173/?mode=studio) (or the address printed in the terminal).

| Try | URL or controls |
| --- | --- |
| World Studio v2 | `?mode=studio` (add `&lang=zh` for Chinese or `&hud=0` for clean capture) |
| Custom district | `?mode=studio&seed=42&scale=district_2x2&theme=tokyo_shibuya_rain&time=night&weather=rain` |
| Four scales | `single_street` (3 shops), `crossroads` (4), `district_2x2` (6), `town_3x3` (9) |
| Orthogonal Time × Weather | `time`: `day` / `dusk` / `night` × `weather`: `clear` / `cloudy` / `rain` / `snow` |
| Walk & shop `[F]` FX | Click **Play**, click canvas to look around. `WASD` walks into any shop, `F` triggers shop FX or sits, `Esc` releases cursor. |
| Drive or fly | `E` enters/exits the car (`WASD`, `Space` brake, `L` headlights, `H` horn). On foot, `G` toggles free flight (`Space` up, `Shift` down). |
| Swap shops & share | Open **Rooms** in the dock to click any slot on the 2D map or 3D building outline, pick from 9 MIT shops, or upload a `≤4 MB .glb`. **Export** saves blueprint JSON & `#bp=` share links. |
| Earlier workbenches | `?mode=play`, `?mode=walk`, `?mode=autonav`, `?mode=lighting`, `?mode=slots`, or `?mode=inspector` |

For static hosting, run `npm run build:pages` and serve `dist-pages/`.
