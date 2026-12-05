# FreeBlock Asset Attribution & License Manifest / 资产来源与许可清单

> Stage: `day04` (M2 · v0.3) · Asset Tier: `mit-world + open-npc-guide`

This release contains **100% original MIT code and architectural world assets**, plus a single open-licensed human guide citizen and motion library for Day 4 Auto-Nav live guiding.

## Original 3D Architectural World Modules (`MIT`) / 原创 3D 街区与室内资产

All 4 architectural `.glb` modules and `street-slots.json` below are **100% original works** created for FreeBlock in Blender and released under the permissive **[MIT License](LICENSE)**.

| File Path | Bytes | Size (MiB) | Compression | Coordinate Origin | License |
| --- | ---: | ---: | --- | --- | --- |
| `public/worlds/assets/mercer/mod_base_street.glb` | `8,209,300` | `7.83 MB` | Meshopt + WebP PBR | World `[0, 0, 0]`, sidewalk `Y = 0.0 m`, road `-0.16 m` | MIT |
| `public/worlds/assets/mercer/mod_convenience_store.glb` | `3,469,300` | `3.31 MB` | Meshopt + WebP PBR | Front doorway threshold `[0, 0, 0]` (`+Z` street, `-Z` interior) | MIT |
| `public/worlds/assets/mercer/mod_bank_lobby.glb` | `2,209,456` | `2.11 MB` | Meshopt + WebP PBR | Bronze double-door threshold `[0, 0, 0]` (`+Z` street, `-Z` lobby) | MIT |
| `public/worlds/assets/mercer/mod_afterglow_bar.glb` | `3,547,152` | `3.38 MB` | Meshopt + WebP PBR | Recessed brick doorway threshold `[0, 0, 0]` (`+Z` street, `-Z` bar) | MIT |
| `public/worlds/assets/mercer/street-slots.json` | `5,303` | `0.01 MB` | UTF-8 JSON | Right-handed glTF 2.0 (`+Y` up, `1 unit = 1 meter`) | MIT |
| **Total World Payload** | **`17,435,208`** | **`16.63 MB`** | — | — | **MIT** |

## Open-Licensed Guide NPC & Locomotion Library (`CC0` / `CC BY` / `CMU`) / 街区向导角色与动作库

| File Path | Size | Upstream Sources & Licenses |
| --- | ---: | --- |
| `public/worlds/assets/mercer/npc/office.glb` | `3.30 MB` | MakeHuman System Assets & Hair (`CC0`), Margaret Toigo `toigo_male_suit_3` (`CC0`), Elvaerwyn `elvs_male_trouser` (`CC BY`), reyshapes `Briefcase` (`CC0`) |
| `public/worlds/assets/mercer/npc/street-mocap.glb` | `1.20 MB` | Quaternius Universal Animation Library 1 & 2 (`CC0 1.0`), CMU Graphics Lab Motion Capture Database (embedded use permitted; funded by NSF EIA-0196217), Ian Mason 100STYLE (`CC BY 4.0`) |
