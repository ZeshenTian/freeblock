# Pipeline, Coordinate Contract & Blender-to-GLB Notes

Reference for Steps 1–4 of `web-3d-world`.

## 1. Modular Split & Coordinate Contract

Split a district into:
- **1 Base Environment** (`mod_base_street`): road, sidewalks, skyline, street props, foliage, parked cars, and named `slot_*` empties (with optional `proxy_*` placeholders).
- **N Independent Walk-In Buildings** (`mod_coffee_shop`, `mod_bar`, etc.): each with its own `.blend`, textures, Meshopt+WebP `.glb`, standalone WebGPU preview HTML, and 6-camera QA script.

**glTF 2.0 Origin Rules:**
- Right-handed **`+Y` up**, **`1 unit = 1 meter`**.
- Building local `[0, 0, 0]` = center of front doorway threshold on the finished floor (`Y = 0` flush with sidewalk, `Z = 0` exterior facade plane, `+Z` street, `-Z` interior).
- `street-slots.json` stores each `slot_*`'s world `position`, `rotation`, and net `W × D × H` bounding box.
- **One geometry/PBR set** for all weather/time modes: drive `day_clear`, `golden_afternoon`, `dusk_wet`, `night_rain` via uniforms (`uWetness`, `uPuddleStrength`, `uNightGlow`, `uRainIntensity`), `SkyMesh`, PMREM, and dry-shelter masks (`0` GPU memory delta).
- Lock runtime names up front: `slot_*`, `proxy_*`, `door_*`, `light_cove`, `emissive_neon_*`, `glass_storefront`, `mat_road_asphalt`, `mat_sidewalk_concrete`, `roof_ceiling_group`.

## 2. 6-Angle Reference Lists (Approve Before Modeling)

Reject empty, sterile architectural mock-ups early; anchor references in real street photography (cracked asphalt, lane markings, municipal props, varied rooflines).

**Walk-In Building (6 views):**
1. `01-exterior-front-3q.jpg` — Exterior 3/4 facade and storefront depth.
2. `02-interior-entrance-overview.jpg` — First-person view just inside the entrance.
3. `03-interior-reverse-to-street.jpg` — Looking back out through storefront glass toward the street.
4. `04-interior-secondary-zone.jpg` — Secondary aisles, seating, or counter.
5. `05-interior-hero-detail.jpg` — Close-up of hero props and surface PBR texture.
6. `06-cutaway-isometric-floorplan.jpg` — Cutaway isometric floorplan (spatial layout blueprint).

**Base Street (6 + 1 views):**
1. `01-aerial-masterplan.jpg` — 45° aerial masterplan.
2. `02-hero-street-vista.jpg` — Eye-level daylight/golden-hour vista.
3. `03-reverse-vista.jpg` — Reverse vista from the opposite end or under a landmark.
4. `04-left-sidewalk-elevation.jpg` — Continuous left/west sidewalk elevation.
5. `05-right-sidewalk-elevation.jpg` — Continuous right/east sidewalk elevation.
6. `06-props-and-infrastructure-detail.jpg` — Street props, trees, cars, and material close-up.
7. `07-dusk-wet-mood-target.jpg` — Target wet dusk/night lighting and reflection mood.

## 3. Per-Module Spec & Worktree Hygiene

Lock in each module spec: the 6 ref paths, `[0,0,0]` origin and net `W × D × H`, structural dimensions (`wall >= 0.28 m`, `roof overhang >= +0.15 m`, `45°` beveled doorway jambs, aisles `>= 1.4 m` retail / `>= 0.55 m` tight seating), material/prop list, and 6-camera `>= 8/10` visual bar.

Use one isolated git worktree/branch (`feat/mod-<name>`) per module with zero cross-module edits. Concurrent Vite servers auto-increment ports (`5178 -> 5179`), so always report the exact active port, preview URL (`/<module>-preview.html`), and HUD title.

## 4. Eight Blender → GLB Traps (Run Audit Before Screenshots)

| Trap | Symptom | Fix & Check |
|---|---|---|
| `bmesh.ops.bevel` UV collapse | Beveled edges lose UVs and look like flat plastic | Re-project/preserve UVs after bevel; assert `0%` collapsed UV triangles |
| Smooth shading on flat walls/ceilings | Curved dark light-cutoff arcs near 90° corners | Only smooth beveled/curved faces (`bevel > 0.0004`); keep flat slabs flat-shaded + export MikkTSpace tangents |
| `gltf-transform` strips/merges names | Runtime can't find `emissive_neon_*`, `light_cove`, `slot_*` | Protect runtime material/node names; assert all required hooks exist in exported GLB |
| Foliage with `alphaMode: BLEND` | Canopies vanish or sort wrong from behind | Export leaf cards as `alphaMode: MASK` with `depthWrite = true` |
| Double-sided or frosted storefront glass | Milky washout hides interior depth | Use single-sided low-haze `MeshPhysicalMaterial` |
| `45°` jamb bevels narrow doorway | Door leaves clip jambs or capsules snag | Measure clear `W × H`, check zero jamb-door overlap, and test live walk-in clearance |
| Unwired normal/roughness maps | Brick, plaster, and metal look like flat wallpaper | Assert `100%` of non-emissive architectural PBR materials wire both `normalMap` and `metallicRoughnessMap` |
| Dynamic light bloat | FPS drops or harsh circular wall rings | Keep `<= 14–16` active dynamic lights (fewer on WebGL2), use emissive fixtures + `shadow.autoUpdate = false` |
