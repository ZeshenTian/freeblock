# Modeling Spec: Ramen Shop (`shop_ramen_shop` / `mod_ramen_shop.glb`)

## 1. Mandatory Approved References (Read Before Modeling)
- `refs/ramen_shop/01-exterior-front-3q.jpg`
- `refs/ramen_shop/02-interior-entrance-overview.jpg`
- `refs/ramen_shop/03-interior-reverse-to-street.jpg`
- `refs/ramen_shop/04-interior-secondary-zone.jpg`
- `refs/ramen_shop/05-interior-hero-detail.jpg`
- `refs/ramen_shop/06-cutaway-isometric-floorplan.jpg` (authoritative spatial blueprint)

## 2. Coordinate Contract & Structural Guardrails
- glTF 2.0 right-handed (`+Y` up, `1 unit = 1m`), local origin `[0, 0, 0]` = front center open sliding doorway threshold on finished floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` toward street, `-Z` into interior).
- Net interior dimensions: **`8.0m W × 7.5m D × 3.4m H`** (`X ∈ [-4.0, +4.0]`, `Y ∈ [0, 3.4]`, `Z ∈ [-7.5, 0.0]`).
- Solid perimeter walls `>= 0.30m` thick (outer charred cedar `shou sugi ban` + inner aged ceramic kitchen tile / warm beige-grey plaster + cedar framing).
- Roof overhang: `>= +0.28m` dark ceramic tiled eave & mini-canopy over the doorway inside removable `roof_ceiling_group`.
- Doorway: wide open center wooden sliding doorway (`clear width >= 1.50m`, `clear height >= 2.25m`), with 3-panel split indigo linen **noren curtain** hanging strictly in the upper opening (`Y ∈ [2.22, 2.75]`) so players walk underneath with 0 raycast hits!
- Compression & cap: Blender 5.3 native `EXT_meshopt_compression` + `EXT_texture_webp` + MikkTSpace tangents, **`< 4.0 MB`**.

## 3. Zone-by-Zone Craft Checklist
- **Exterior Facade**: Horizontal charred cedar (`shou sugi ban`) siding + vertical warm hinoki wood slat panels framing multi-pane wood-mullioned windows (`glass_storefront` recessed `18cm`), tiled projecting door eave with **3 lathed warm glowing cream paper chochin lanterns** (`emissive_lantern_warm`), indigo linen split noren, projecting vertical warm backlit lightbox sign (`emissive_sign_ramen_shop`: `"RAMEN"`).
- **Floor & Ceiling**: Dark weathered slate-grey stone tiles with grout (`floor_main`); exposed dark cedar timber beam grid ceiling with recessed warm `light_cove` and 4 hanging round ribbed washi paper pendant lanterns (`roof_ceiling_group`).
- **Left & Rear Center Zone (`-X`, `-Z`, L-Counter & Open Steaming Kitchen)**:
  - Thick oiled **L-shaped raw hinoki cypress bar counter** (two-tier ledge + lower dark vertical wood paneling + slate step plinth, bar top `Y = 0.92m`), dressed with ceramic ramen bowls, wooden chopstick caddies, chili oil & soy sauce bottles, stoneware water pitchers.
  - **7 standalone round solid-wood counter stools** (`stool_counter_01..07`, sculpted round turned wooden top & 4 splayed tapered legs + foot rungs, seat top `Y = 0.58m`, wide clear aisle behind them).
  - Open commercial stainless-steel ramen kitchen: brushed steel double-deck range with 3 deep stainless broth stockpots, recessed noodle-boiling vat with 3 wire/bamboo noodle strainer baskets (angled wood handles), wall-mounted brushed stainless exhaust hood with warm under-hood strip (`emissive_kitchen_hood`), hanging ladles, stacked ceramic ramen bowls on steel wall shelf, wooden hanging menu plaques on aged cream-sage glazed ceramic tiles.
- **Right Zone (`+X`, Kumiko Screens & Booth Alcoves)**:
  - Three bays of detailed warm **cedar vertical lattice (`kumiko`) screen panels** over textured beige-grey plaster & dark wood wainscoting.
  - Front-right window waiting bench (`sofa_wait_bench`, seat top `Y = 0.45m`).
  - **2 compact dark-wood booth alcoves** with vertical slatted privacy dividers, dark leather bench seats (`chair_booth_01..04`, seat top `Y = 0.45m`), and walnut tables.
  - Rear center-right staff kitchen doorway with hanging indigo split curtain.

## 4. Protected Materials & Nodes
- Nodes: `roof_ceiling_group`, `floor_main`, `stool_counter_01..07`, `chair_booth_01..04`, `sofa_wait_bench`.
- Materials: `glass_storefront`, `light_cove`, `emissive_sign_ramen_shop`, `emissive_lantern_warm`, `emissive_kitchen_hood`.

## 5. Deliverables & Acceptance Bar
- Blender build script: `tools/shop-craft/build_ramen_shop.py`
- Output GLB: `public/worlds/assets/shops/mod_ramen_shop.glb` (`< 4.0 MB`, `audit_glb.py` 100% PASS)
- Real Metal GPU 6-camera renders + side-by-side Ref-vs-Render comparison sheet (`>= 8/10` + Independent Adversarial Verifier sign-off).
