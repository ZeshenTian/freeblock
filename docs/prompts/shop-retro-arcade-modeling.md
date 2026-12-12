# Modeling Spec: Retro Arcade (`shop_retro_arcade` / `mod_retro_arcade.glb`)

## 1. Mandatory Approved References (Read Before Modeling)
- `refs/retro_arcade/01-exterior-front-3q.jpg`
- `refs/retro_arcade/02-interior-entrance-overview.jpg`
- `refs/retro_arcade/03-interior-reverse-to-street.jpg`
- `refs/retro_arcade/04-interior-secondary-zone.jpg`
- `refs/retro_arcade/05-interior-hero-detail.jpg`
- `refs/retro_arcade/06-cutaway-isometric-floorplan.jpg` (authoritative spatial blueprint; lock central island strictly to back-to-back 2-cabinet bank per `02/03/04` for wide aisles)

## 2. Coordinate Contract & Structural Guardrails
- glTF 2.0 right-handed (`+Y` up, `1 unit = 1m`), local origin `[0, 0, 0]` = front center recessed double doorway threshold on finished floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` toward street, `-Z` into interior).
- Net interior dimensions: **`9.0m W × 8.5m D × 3.6m H`** (`X ∈ [-4.5, +4.5]`, `Y ∈ [0, 3.6]`, `Z ∈ [-8.5, 0.0]`).
- Solid perimeter walls `>= 0.30m` thick (dark weathered charcoal urban brick exterior & interior).
- Roof overhang: `>= +0.26m` projecting steel marquee canopy with glowing magenta/cyan neon tube trim + warm underside marquee bulbs inside `roof_ceiling_group`.
- Doorway: wide open center dark-steel entrance (`clear width >= 1.60m`, `clear height >= 2.25m`, zero door-leaf obstruction on walk-in raycast).
- Compression & cap: Blender 5.3 native `EXT_meshopt_compression` + `EXT_texture_webp` + MikkTSpace tangents, **`< 4.0 MB`**.

## 3. Zone-by-Zone Craft Checklist
- **Exterior Facade**: Dark charcoal weathered brick piers, projecting matte-black steel marquee canopy (`+0.42m` depth over entrance) with warm soffit bulbs & glowing magenta/cyan `"ARCADE"` neon fascia sign (`emissive_sign_retro_arcade`), large clear dark-steel storefront windows (`glass_storefront`, recessed `18cm`) showcasing upright cabinets, neon wall art, and claw machines inside.
- **Floor & Ceiling**: Worn diagonal black-and-off-white checkerboard vinyl tile floor (`floor_main`) + dark entrance mat; exposed matte charcoal ceiling with dark metallic HVAC duct runs, dual parallel magenta + cyan perimeter neon cove tubes (`light_cove`, `emissive_neon_magenta`, `emissive_neon_cyan`) inside `roof_ceiling_group`.
- **Left Wall (`-X`, Classic Upright Arcade Row)**:
  - **5 sculpted upright retro arcade cabinets** using genuine extruded **S-curve classic cabinet side silhouettes** (distinct blue/amber/navy/red side panels, recessed angled glowing CRT pixel-art screens `emissive_arcade_crt_01..03`, backlit marquee headers, sloped control decks with ball-top joysticks & colorful push buttons, brushed metal coin doors with glowing red coin slots).
  - **4 standalone chrome-and-red padded round arcade stools** (`stool_arcade_01..04`, seat top `Y = 0.58m`, chrome foot-ring legs) lined neatly in front of the cabinets.
  - Framed retro pixel posters mounted along the upper dark brick wall.
- **Right Wall (`+X`, Claw Machines, Token Exchanger & Sit-Down Cabinets)**:
  - Front-right: **2 glowing pastel-pink & pastel-cyan UFO claw catcher machines** (single-sided transparent showcase glass upper box, overhead steel rail & 3-prong mechanical claw, colorful plush spheres piled inside, glowing header & joystick control box).
  - Mid-right: Brushed stainless-steel **token / coin exchange machine** with glowing red LED numeric readout (`emissive_token_led`) and coin dispenser tray.
  - Rear-right: **3 Japanese-style white sit-down CRT candy cabinets** (sculpted angled fiberglass silhouette, glowing CRT screens, joysticks) paired with **3 standalone padded arcade benches** (`chair_candy_01..03`, seat top `Y = 0.46m`).
- **Center & Back Wall (`-Z`)**:
  - Central back-to-back **2-cabinet hero upright arcade island** centered near `X = 0, Z = -4.2` (leaving `>= 1.6m` clear walkable aisles on both left and right!).
  - Rear dark brick wall: **red tufted-channel vinyl waiting bench** (`sofa_arcade_bench`, seat top `Y = 0.45m`), metallic trash bin, framed posters, and signature **cyan + magenta geometric neon wall sculpture** (`emissive_neon_cyan`, `emissive_neon_magenta`).

## 4. Protected Materials & Nodes
- Nodes: `roof_ceiling_group`, `floor_main`, `stool_arcade_01..04`, `chair_candy_01..03`, `sofa_arcade_bench`.
- Materials: `glass_storefront`, `light_cove`, `emissive_sign_retro_arcade`, `emissive_arcade_crt_01..03`, `emissive_neon_magenta`, `emissive_neon_cyan`.

## 5. Deliverables & Acceptance Bar
- Blender build script: `tools/shop-craft/build_retro_arcade.py`
- Output GLB: `public/worlds/assets/shops/mod_retro_arcade.glb` (`< 4.0 MB`, `audit_glb.py` 100% PASS)
- Real Metal GPU 6-camera renders + side-by-side Ref-vs-Render comparison sheet (`>= 8/10` + Independent Adversarial Verifier sign-off).
