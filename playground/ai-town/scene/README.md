# `playground/ai-town/scene` — FreeBlock 2.0 P1 3D River-Town Scene

Pure-code procedural Three.js scene (zero external binary assets, single-file offline safe) adapted from `dd6a63f4`'s architectural language and paired with `playground/ai-town/sim/map.js` collision.

## Public Exports

- **`index.js`**: `mountScene(container, { onSelect }) -> { render(frame, viewOpts), destroy() }`
  - Consumes `frame.people` and `frame.time` read-only. Never mutates `frame`.
  - `viewOpts`: `{ selectedId, follow, speed, lang }` where `lang` is `'zh' | 'en'`.
- **`shops.js`**:
  - `INTERIORS`: 12 interior stop coordinates `[x, z, 中文名]` (`till`, `round`, `print`, `counter`, `crates`, `cart`, `cafeIn`, `marketIn`, `innIn`, `tailorIn`, `teaIn`, `potteryIn`) for Router integration into `PLACES` / `visit`.
  - `SHOPS`: 9 walk-in shop architectural definitions (west & east quays plus Pottery Alley).
  - `RESIDENCES`, `getBuildingColliders()`, `getShopAt(x, z, margin)`, `getShopBounds(shop)`, `getShopWallSegments(shop)`.
- **`signs.js`**: Procedural bilingual painted-enamel signboards (`zh`/`en`) with `Path2D` shop motifs and `civico` house plaques.
- **`world.js`**: Riverbanks, animated canal, Flower Bridge + South Footbridge, 9 walk-in shops with open doorways, furnished interiors, automatic roof/upper-story cutaway, bakery upper wooden gallery, residences, trees with camera-occlusion ducking, streetlamps, and boats.
- **`residents.js`**: Articulated two-segment limb residents with periodic eye blinking and bilingual action poses (`walk`, `work`, `talk`, `sip`, `photo`, `idle`); pauses cleanly when `speed === 0`.
- **`camera.js`**: Desktop & landscape-touch orbital camera with click-vs-drag disambiguation and automatic interior cutaway follow framing.

## Verification

- Pathfinding, `INTERIORS` contract, and wall/furniture/residence collision:
  `node --test playground/ai-town/scene/scene.test.mjs playground/ai-town/sim/sim.test.mjs`
- Headless Chrome GPU rendering & interaction verification (synthetic sample frames):
  `node playground/ai-town/scene/verify.mjs`
