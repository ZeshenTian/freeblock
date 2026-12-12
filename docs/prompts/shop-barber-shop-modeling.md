# Modeling Spec: Barber Shop (`shop_barber_shop` / `mod_barber_shop.glb`)

## 1. Mandatory Approved References (Read Before Modeling)
- `refs/barber_shop/01-exterior-front-3q.jpg`
- `refs/barber_shop/02-interior-entrance-overview.jpg`
- `refs/barber_shop/03-interior-reverse-to-street.jpg`
- `refs/barber_shop/04-interior-secondary-zone.jpg`
- `refs/barber_shop/05-interior-hero-detail.jpg`
- `refs/barber_shop/06-cutaway-isometric-floorplan.jpg` (authoritative spatial blueprint)

## 2. Coordinate Contract & Structural Guardrails
- glTF 2.0 right-handed (`+Y` up, `1 unit = 1m`), local origin `[0, 0, 0]` = front center recessed wood-and-glass doorway threshold on finished floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` toward street, `-Z` into interior).
- Net interior dimensions: **`8.0m W × 7.5m D × 3.5m H`** (`X ∈ [-4.0, +4.0]`, `Y ∈ [0, 3.5]`, `Z ∈ [-7.5, 0.0]`).
- Solid perimeter walls `>= 0.30m` thick (dark weathered urban brick exterior + aged warm mottled plaster & dark mahogany wainscoting interior).
- Roof overhang: `>= +0.25m` projecting deep forest-green painted wood cornice with corbel brackets inside `roof_ceiling_group`.
- Doorway: clear unobstructed center entrance (`clear width >= 1.40m`, `clear height >= 2.25m`, zero door-leaf obstruction on walk-in raycast).
- Compression & cap: Blender 5.3 native `EXT_meshopt_compression` + `EXT_texture_webp` + MikkTSpace tangents, **`< 4.0 MB`**.

## 3. Zone-by-Zone Craft Checklist
- **Exterior Facade**: Weathered brick piers + deep forest-green paneled wood bulkheads & transom mullions (`glass_storefront` recessed `18cm`, single-sided low-haze), gilded fascia signboard (`emissive_sign_barber_shop`: `"BARBER SHOP"`), and iconic exterior **illuminated rotating red-white-blue striped glass barber pole** (`emissive_barber_pole` + lathed chrome end-caps + glowing white top globe) mounted cleanly on the right brick pier outside (`Z = +0.22m`).
- **Floor & Ceiling**: Slightly worn classic black-and-white ceramic checkerboard floor tile (`floor_main`); cream pressed-tin coffered ceiling with mahogany crown molding, warm `light_cove` perimeter strip, and **4 lathed milk-glass schoolhouse brass globe pendants** (`emissive_pendant_warm`) inside `roof_ceiling_group`.
- **Left Wall (`-X`, Vintage Barber Stations)**:
  - Ornate dark mahogany backbar cabinet unit with veined white marble countertop (`Y = 0.88m`), recessed knee bays, brass drawer pulls, and **3 tall arched brass-framed mirrors** with molded wooden pilasters and 4 warm milk-glass brass wall sconces between the arches.
  - Counter props: blue glass Barbicide disinfectant jars with chrome lids, amber glass hair tonic bottles, vintage chrome clippers, shaving brush & mug, neat stacks of folded white hot towels.
  - **3 standalone named vintage chrome-and-oxblood-red tufted leather barber chairs** (`chair_barber_01..03`, lathed circular chrome hydraulic pedestal, curved footrest platform, tufted oxblood leather seat `Y = 0.56m`, tufted backrest, sculpted chrome armrests, adjustable headrest).
- **Right Wall (`+X`, Gentleman's Waiting Lounge)**:
  - Dark mahogany paneled wainscoting + aged warm cream plaster + 5 framed vintage sepia grooming prints + 2 brass wall sconces.
  - **Tufted oxblood-chestnut leather Chesterfield waiting sofa** (`sofa_chesterfield_01`, sculpted rolled arms, button-tufted backrest, 3 seat cushions `Y = 0.45m`).
  - **1 standalone vintage leather club armchair** (`chair_club_01`, seat top `Y = 0.45m`), low dark walnut coffee table with magazines, and a lathed bentwood standing coat rack near the front-right window.
- **Back Wall (`-Z`)**:
  - Rear-left ceramic shampoo sink basin + framed wall mirror; center dark paneled rear door with frosted glass transom & round vintage wall clock above; rear-right twin tall mahogany apothecary & folded white towel cabinets.

## 4. Protected Materials & Nodes
- Nodes: `roof_ceiling_group`, `floor_main`, `chair_barber_01..03`, `sofa_chesterfield_01`, `chair_club_01`.
- Materials: `glass_storefront`, `light_cove`, `emissive_sign_barber_shop`, `emissive_barber_pole`, `emissive_pendant_warm`.

## 5. Deliverables & Acceptance Bar
- Blender build script: `tools/shop-craft/build_barber_shop.py`
- Output GLB: `public/worlds/assets/shops/mod_barber_shop.glb` (`< 4.0 MB`, `audit_glb.py` 100% PASS)
- Real Metal GPU 6-camera renders + side-by-side Ref-vs-Render comparison sheet (`>= 8/10` + Independent Adversarial Verifier sign-off).
