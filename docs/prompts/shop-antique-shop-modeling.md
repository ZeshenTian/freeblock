# Modeling Spec: Antique Shop (`shop_antique_shop` / `mod_antique_shop.glb`)

## 1. Mandatory Approved References (Read Before Modeling)
- `refs/antique_shop/01-exterior-front-3q.jpg`
- `refs/antique_shop/02-interior-entrance-overview.jpg`
- `refs/antique_shop/03-interior-reverse-to-street.jpg`
- `refs/antique_shop/04-interior-secondary-zone.jpg`
- `refs/antique_shop/05-interior-hero-detail.jpg`
- `refs/antique_shop/06-cutaway-isometric-floorplan.jpg` (authoritative blueprint; align glass showcase counter straight front-to-back on left-center per `02/03` so center Persian rug corridor stays wide and unobstructed)

## 2. Coordinate Contract & Structural Guardrails
- glTF 2.0 right-handed (`+Y` up, `1 unit = 1m`), local origin `[0, 0, 0]` = front center recessed wood-and-glass doorway threshold on finished floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` toward street, `-Z` into interior).
- Net interior dimensions: **`8.5m W × 8.5m D × 3.8m H`** (`X ∈ [-4.25, +4.25]`, `Y ∈ [0, 3.8]`, `Z ∈ [-8.5, 0.0]`).
- Solid perimeter walls `>= 0.30m` thick (dark weathered brick piers exterior + aged warm antique ochre/beige plaster & dark walnut wainscoting interior).
- Roof overhang: `>= +0.26m` projecting carved dark walnut cornice inside `roof_ceiling_group`.
- Doorway: clear unobstructed center wood-framed entrance (`clear width >= 1.40m`, `clear height >= 2.28m`, zero door-leaf obstruction on walk-in raycast).
- Compression & cap: Blender 5.3 native `EXT_meshopt_compression` + `EXT_texture_webp` + MikkTSpace tangents, **`< 4.0 MB`**.

## 3. Zone-by-Zone Craft Checklist
- **Exterior Facade**: Dark weathered brick side piers + carved dark walnut pilasters, paneled bulkheads, dentil cornice overhang, softly backlit gilded fascia sign (`emissive_sign_antique_shop`: `"ANTIQUE SHOP"`), tall recessed mullioned wood storefront bay windows (`glass_storefront`, single-sided low-haze) displaying lathed blue-and-white porcelain ginger jars, brass tripod telescopes, and an antique tabletop globe.
- **Floor & Ceiling**: Aged dark wide-plank oak floorboards (`floor_main`) + richly patterned **crimson-and-indigo Persian rug** centered in the open walkway; coffered dark-walnut ceiling beams over warm plaster with warm recessed `light_cove` and **2 ornate aged-brass 5-globe chandeliers** (`emissive_chandelier_warm`) inside `roof_ceiling_group`.
- **Left Wall (`-X`, Curio Shelving & Grandfather Clock)**:
  - Tall dark walnut **multi-tier curio / scholar's display shelving (`duobao` grid)** with warm under-shelf accent strips, stocked with lathed blue-and-white porcelain vases/ginger jars, tarnished brass candlesticks, antique mantel clocks, and leather-bound book stacks.
  - Rear-left corner: hero **tall ornate walnut-and-brass grandfather clock** (carved broken-pediment crown with finials, circular ivory clock dial with hands, glazed lower pendulum case with brass weights & pendulum disk).
- **Left-Center Showcase Counter**:
  - Mahogany & beveled-glass **antique curio display counter** (`Y = 0.94m`, chamfered front corner, dark emerald velvet lining with pocket watches & brass compasses inside) topped with:
    - Hero **vintage brass-horn gramophone** (carved walnut base box, turntable platter, curved tone arm, genuinely lathed flared scalloped antique brass horn!).
    - Glowing **emerald-green glass banker's lamp** (`emissive_banker_lamp`) on brass stem.
    - Ornate vintage embossed brass cash register.
- **Right Wall (`+X`, Collector's Reading Nook & Vitrines)**:
  - **2 standalone named vintage tufted dark-brown leather wingback armchairs** (`chair_armchair_01..02`, sculpted wing ears, rolled armrests, tufted backrest, seat top `Y = 0.46m`, generous clear floor in front) flanking a round turned walnut side table with a glowing pleated vintage table lamp (`emissive_table_lamp`) and brass armillary globe.
  - Two tall narrow glass-front walnut curio vitrines (front-right & rear-right), gilded framed oil landscape painting, and 2 antique wooden hanging pendulum wall clocks.
- **Back Wall (`-Z`)**:
  - Dark walnut multi-drawer apothecary credenza with brass cup pulls, tall arched wooden curio cabinet, ornate gilded baroque wall mirror, floating display shelves, and paneled dark walnut back door.

## 4. Protected Materials & Nodes
- Nodes: `roof_ceiling_group`, `floor_main`, `chair_armchair_01..02`, `chair_stool_reading`.
- Materials: `glass_storefront`, `light_cove`, `emissive_sign_antique_shop`, `emissive_banker_lamp`, `emissive_chandelier_warm`, `emissive_table_lamp`.

## 5. Deliverables & Acceptance Bar
- Blender build script: `tools/shop-craft/build_antique_shop.py`
- Output GLB: `public/worlds/assets/shops/mod_antique_shop.glb` (`< 4.0 MB`, `audit_glb.py` 100% PASS)
- Real Metal GPU 6-camera renders + side-by-side Ref-vs-Render comparison sheet (`>= 8/10` + Independent Adversarial Verifier sign-off).
