# Modeling Spec: Corner Cafe (`shop_corner_cafe` / `mod_corner_cafe.glb`)

## 1. Mandatory Approved References (Read Before Modeling)
- `refs/corner_cafe/01-exterior-front-3q.jpg`
- `refs/corner_cafe/02-interior-entrance-overview.jpg`
- `refs/corner_cafe/03-interior-reverse-to-street.jpg`
- `refs/corner_cafe/04-interior-secondary-zone.jpg`
- `refs/corner_cafe/05-interior-hero-detail.jpg`
- `refs/corner_cafe/06-cutaway-isometric-floorplan.jpg` (authoritative spatial blueprint)

## 2. Coordinate Contract & Structural Guardrails
- glTF 2.0 right-handed (`+Y` up, `1 unit = 1m`), local origin `[0, 0, 0]` = front center doorway threshold on finished interior floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` toward street, `-Z` into interior).
- Net interior dimensions: **`8.5m W × 8.0m D × 3.6m H`** (`X ∈ [-4.25, +4.25]`, `Y ∈ [0, 3.6]`, `Z ∈ [-8.0, 0.0]`).
- Exterior perimeter wall thickness: `>= 0.30m` (outer weathered brick + inner exposed brick/plaster finish).
- Roof overhang: `>= +0.24m` projecting dark bronze cornice beyond `Z = 0` inside removable `roof_ceiling_group`.
- Doorway: center recessed open walk-through threshold at `X = 0, Z = 0`, clear width `>= 1.40m`, clear height `>= 2.25m`, zero door-leaf obstruction on walk-in raycast.
- Storefront glazing: `18cm` deep reveal (`Z = -0.18m`), single-sided low-haze `glass_storefront` (`alpha <= 0.18`), dark bronze mullions & brick bulkhead.
- Compression & cap: Blender 5.3 native `EXT_meshopt_compression` + `EXT_texture_webp` + MikkTSpace tangents, **`< 4.0 MB`**.

## 3. Zone-by-Zone Craft Checklist
- **Exterior Facade**: Weathered dark urban brick piers, dark bronze cornice overhang, warm glowing backlit dimensional fascia sign (`emissive_sign_corner_cafe`: `"CORNER CAFE"`), recessed full-height mullioned windows on left and right.
- **Floor & Ceiling**: Aged warm herringbone oak floor planks (`floor_main`) + matte dark hexagonal tile apron behind the espresso bar (`floor_apron`); dark timber ceiling beams inside recessed warm plaster coffer with perimeter `light_cove` and 5 spun-brass & ribbed amber glass pendant lamps (`roof_ceiling_group`).
- **Left Zone (`-X`, Espresso & Pour-Over Bar)**:
  - Fluted dark walnut bar counter with curved front-rear corner and honed dark terrazzo top (`Y = 0.96m`), toe-kick recess.
  - Hero **2-group Italian espresso machine** (lathed/sculpted polished chrome & brass body, dual groupheads, dual walnut-handle portafilters, dual curved steam wands, pressure gauges, top cup-warmer rail with stacked porcelain cups, warm power/extraction indicator `emissive_espresso_indicator`).
  - Dual matte-black burr coffee grinders with bean hoppers, copper gooseneck pour-over kettle + glass carafe on scale, 3 glass cloche pastry domes + illuminated warm glass pastry display case with croissants & muffins, POS terminal.
  - Backbar counter + dark forest-green glazed subway tile backsplash + floating walnut shelves stocked with coffee bean bags, canisters, and potted trailing plants + two matte charcoal rear service doors.
- **Front-Left Window Zone**: Walnut window-ledge bar (`Y = 0.88m`) + **3 standalone dark steel & walnut window stools** (`stool_window_01..03`, seat top `Y = 0.60m`, clear floor behind them for `affordance-detector.js`).
- **Right Zone (`+X`, Seating Lounge)**:
  - Built-in **tufted cognac leather banquette** (`sofa_banquette_01`, seat top `Y = 0.46m`, sculpted tufted back & seat cushion) against dark walnut wainscoting & exposed warm brick wall with 3 warm Edison brass wall sconces & framed chalkboard menu.
  - **3 square walnut cafe tables** with black cast-iron pedestals + **4 standalone bentwood cafe chairs** (`chair_cafe_01..04`, seat top `Y = 0.46m`, curved wood hoop backrest).
  - Front-right window nook: **2 small round white-marble bistro tables** + **2 standalone bentwood chairs** (`chair_bistro_01..02`, seat top `Y = 0.46m`).

## 4. Protected Materials & Nodes
- Nodes: `roof_ceiling_group`, `floor_main`, `stool_window_01..03`, `chair_cafe_01..04`, `chair_bistro_01..02`, `sofa_banquette_01`.
- Materials: `glass_storefront`, `light_cove`, `emissive_sign_corner_cafe`, `emissive_pendant_warm`, `emissive_espresso_indicator`.
- 100% of non-emissive PBR materials wire BOTH `normalTexture` AND `metallicRoughnessTexture`.

## 5. Deliverables & Acceptance Bar
- Blender build script: `tools/shop-craft/build_corner_cafe.py`
- Output GLB: `public/worlds/assets/shops/mod_corner_cafe.glb` (`< 4.0 MB`, `audit_glb.py` 100% PASS)
- Real Metal GPU 6-camera renders + side-by-side Ref-vs-Render comparison sheet (`>= 8/10` across all 6 shots after multi-round polish + Independent Adversarial Verifier sign-off).
