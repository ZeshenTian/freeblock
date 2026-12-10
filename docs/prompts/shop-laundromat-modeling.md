# Modeling Spec: 24h Laundromat (`shop_laundromat` / `mod_laundromat.glb`)

## 1. Mandatory Approved References (Read Before Modeling)
- `refs/laundromat/01-exterior-front-3q.jpg`
- `refs/laundromat/02-interior-entrance-overview.jpg`
- `refs/laundromat/03-interior-reverse-to-street.jpg`
- `refs/laundromat/04-interior-secondary-zone.jpg`
- `refs/laundromat/05-interior-hero-detail.jpg`
- `refs/laundromat/06-cutaway-isometric-floorplan.jpg` (authoritative spatial blueprint)

## 2. Coordinate Contract & Structural Guardrails
- glTF 2.0 right-handed (`+Y` up, `1 unit = 1m`), local origin `[0, 0, 0]` = front center recessed doorway threshold on finished floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` toward street, `-Z` into interior).
- Net interior dimensions: **`8.5m W × 8.0m D × 3.5m H`** (`X ∈ [-4.25, +4.25]`, `Y ∈ [0, 3.5]`, `Z ∈ [-8.0, 0.0]`).
- Solid perimeter walls `>= 0.30m` thick (weathered pale concrete & dark teal painted steel piers exterior; concrete/pale seafoam-mint glazed subway tiles interior).
- Roof overhang: `>= +0.24m` dark teal steel cornice overhang inside `roof_ceiling_group`.
- Doorway: wide open center dark-aluminum-framed entrance (`clear width >= 1.45m`, `clear height >= 2.25m`, zero door-leaf obstruction on walk-in raycast).
- Compression & cap: Blender 5.3 native `EXT_meshopt_compression` + `EXT_texture_webp` + MikkTSpace tangents, **`< 4.0 MB`**.

## 3. Zone-by-Zone Craft Checklist
- **Exterior Facade**: Weathered grey concrete bulkheads + dark teal steel columns, projecting metal cornice, vivid glowing teal-and-orange lightbox/neon sign (`emissive_sign_laundromat`: `"24H LAUNDROMAT"`), tall recessed dark-framed storefront glazing (`glass_storefront` single-sided low-haze).
- **Floor & Ceiling**: Slightly scuffed speckled cream-grey terrazzo tile floor (`floor_main`); industrial matte concrete ceiling with galvanized HVAC duct trunk, dark conduit pipes, cool-cyan linear fluorescent light fixtures (`emissive_fluorescent_cool`) and `light_cove` inside `roof_ceiling_group`.
- **Left Wall (`-X`, Commercial Washer Bank)**:
  - Raised ceramic tiled plinth (`H = 0.14m`) topped with **6 commercial brushed-stainless-steel front-loading washing machines**: sculpted lathed chrome porthole bezel rings, dark rubber gaskets, recessed circular glass drum doors (`glass_washer_porthole`) with perforated stainless inner drum depth, dark control panels with glowing green/amber status indicator LEDs (`emissive_washer_led`), coin slide handles, and warm recessed soffit cove header above.
- **Back Wall (`-Z`, Stacked Dryers & Detergent Vending)**:
  - **4 stacked commercial double-deck stainless-steel tumble dryers** (8 circular porthole doors total, warm amber glow inside upper drums `emissive_dryer_warm`, central coin control strips).
  - Rear-right **brushed-steel detergent & coin vending machine** with transparent glass front displaying rows of colorful boxed detergent packs + glowing orange LED price readout (`emissive_vending_led`), plus round vintage wall clock above and grey trash bin at rear-left.
- **Center Zone**:
  - **2 parallel commercial folding tables** (pale laminate top + stainless-steel tubular frame & lower shelf, folded stack of white towels on front corner) + **2 wheeled chrome wire laundry carts** with overhead hanging rail, leaving `>= 1.35m` walkable aisles on all sides.
- **Right Wall (`+X`, Colorful Waiting Lounge)**:
  - Aged pale seafoam-mint glazed ceramic subway tile wall with dark grout + 2 warm amber glass bulkhead wall sconces (`emissive_sconce_warm`) + framed cork bulletin board + small stainless side table.
  - **5 standalone named mid-century colorful molded fiberglass waiting chairs** (`chair_wait_01..05`, alternating burnt-orange, mustard-yellow, teal-blue curved scoop shell seats on matte black T-pedestals, seat top `Y = 0.45m`, generous clear aisle in front!).

## 4. Protected Materials & Nodes
- Nodes: `roof_ceiling_group`, `floor_main`, `chair_wait_01..05`.
- Materials: `glass_storefront`, `light_cove`, `emissive_sign_laundromat`, `emissive_washer_led`, `emissive_fluorescent_cool`, `emissive_sconce_warm`.

## 5. Deliverables & Acceptance Bar
- Blender build script: `tools/shop-craft/build_laundromat.py`
- Output GLB: `public/worlds/assets/shops/mod_laundromat.glb` (`< 4.0 MB`, `audit_glb.py` 100% PASS)
- Real Metal GPU 6-camera renders + side-by-side Ref-vs-Render comparison sheet (`>= 8/10` + Independent Adversarial Verifier sign-off).
