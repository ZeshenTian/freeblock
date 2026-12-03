# FreeBlock Street Slot Specification (`street-slots.v1`)

**English** · [简体中文](#中文规范说明)

FreeBlock models a street block like a Lego baseplate (`mod_base_street.glb`) with named architectural slots defined in `client/world/mercer/assets/street-slots.json`. Any compatible `.glb` shop, custom local model, or procedural `THREE.Object3D` can be hot-swapped into any slot at runtime using the standalone, zero-UI [`StreetSlotLoader`](../client/world/slot-loader.js).

---

## 1. 5-Line Integration (Any Three.js Scene)

```js
import { StreetSlotLoader } from './client/world/slot-loader.js';

const slotLoader = new StreetSlotLoader();
scene.add(await slotLoader.loadBaseStreet());
await slotLoader.mountModule('slot_convenience_store', '/worlds/assets/mercer/mod_convenience_store.glb');
```

Swap in a user-dropped `.glb` (`File` / `Blob` / `ArrayBuffer`) or procedural `THREE.Object3D` with automatic bounding-box fitting:

```js
// Automatically grounded (minY = 0), centered, and uniformly scaled to fit the slot dimensions
await slotLoader.mountModule('slot_convenience_store', localGlbFile, { autoFit: true });
slotLoader.setSlotTransform('slot_convenience_store', { rotYDeg: 90, offsetX: 0, offsetZ: 0, scaleMultiplier: 1 });
const updatedManifest = slotLoader.exportManifest();
```

---

## 2. Coordinate System & `localOriginSpec`

| Property | Standard |
| --- | --- |
| Standard | glTF 2.0 (right-handed) |
| Up / Forward Axis | `+Y` up, `-Z` forward |
| Units | Meters (`1 unit = 1 m`) |
| Sidewalk Floor | `Y = 0.0` (road centerline `Y = -0.16`, curb `0.16 m`) |
| Slot Local Origin (`localOriginSpec`) | **Threshold floor center (`X = 0, Y = 0`), facade plane (`Z = 0`)** |
| Slot Local Volume | `X ∈ [-width/2, +width/2]`, `Y ∈ [0, height]`, `Z ∈ [-depth, 0]` (`+Z` faces the street, `-Z` goes into the interior) |

> **Tip for custom `.glb` authors:** Even if your model uses a different origin or scale, `StreetSlotLoader` calls `autoFitToSlot(object3d, slotSpec)` automatically for cross-slot swaps and local `.glb` files—computing exact vertex bounds, grounding `minY = 0`, centering `X = 0`, and scaling uniformly to fit inside `width × depth × height`.

---

## 3. Built-in Mercer Street Slots

| Slot ID | Side | World Position `[x, y, z]` | Rotation Y | Dimensions `W × D × H` (m) | Proxy Node(s) | Default Module |
| --- | --- | --- | --- | --- | --- | --- |
| `slot_convenience_store` | West | `[-8.8, 0.0, -2.5]` | `+90°` (`+π/2`) | `8.0 × 7.0 × 3.4` | `proxy_convenience_store` | `mod_convenience_store.glb` |
| `slot_bank_lobby` | West | `[-8.8, 0.0, -12.0]` | `+90°` (`+π/2`) | `11.0 × 9.5 × 5.2` | `proxy_bank_lobby` | `mod_bank_lobby.glb` |
| `slot_afterglow_bar` | East | `[8.8, 0.0, -2.75]` | `-90°` (`-π/2`) | `8.5 × 9.0 × 3.5` | `proxy_afterglow_bar`, `proxy_afterglow_patio_1`, `proxy_afterglow_patio_2` | `mod_afterglow_bar.glb` |

---

## 4. `StreetSlotLoader` API Reference

- `await loader.loadBaseStreet(urlOverride?)` — Loads `street-slots.json` and `mod_base_street.glb`, binds proxy nodes, and returns `rootGroup`.
- `loader.getSlots()` / `loader.getSlotState(slotId)` — Inspects slot specs, mounted module metadata, and transform values.
- `await loader.mountModule(slotId, source, options?)` — Mounts a URL string, local `File`/`Blob`, `ArrayBuffer`, `THREE.Object3D`, or procedural factory function `({ slot }) => Object3D`. Automatically disposes the previous module's GPU assets via `disposeModelAssets`.
- `loader.unmountSlot(slotId, { restoreProxy? })` — Unmounts the slot, frees GPU memory, and restores the street proxy (or exposes the open slot recess when `emptyDisplay: 'hologram'`).
- `autoFitToSlot(object3d, slotSpec, { alignZ?: 'center' | 'front', padding?: number })` — Standalone & method helper that grounds `minY = 0` and scales uniformly into `width × depth × height`.
- `loader.setSlotTransform(slotId, { rotYDeg, offsetX, offsetZ, scaleMultiplier })` — Pivots cleanly around the slot floor center `(0, 0, -depth/2)`.
- `loader.exportManifest()` — Returns an updated `street-slots.json` object with current mappings and transforms.
- `loader.dispose()` — Releases all mounted modules, base street GPU assets, and cached binary buffers.

---

<a id="中文规范说明"></a>

## 中文规范说明（乐高槽位协议）

FreeBlock 将整条街区抽象为一张「乐高底板」（`mod_base_street.glb`）+ 一份槽位清单（`client/world/mercer/assets/street-slots.json`）。借助零 UI 耦合的独立模块 [`client/world/slot-loader.js`](../client/world/slot-loader.js)，开发者只需 **5 行代码** 就能在自己的 Three.js 项目中完成热插拔拼装：

```js
import { StreetSlotLoader } from './client/world/slot-loader.js';

const slotLoader = new StreetSlotLoader();
scene.add(await slotLoader.loadBaseStreet());
await slotLoader.mountModule('slot_convenience_store', '/worlds/assets/mercer/mod_convenience_store.glb');
```

### 坐标系与原点规范（`localOriginSpec`）
- **标准**：glTF 2.0 右手坐标系，`+Y` 朝上，`-Z` 朝前，单位为米（`1 = 1m`），人行道地面 `Y = 0.0`。
- **门洞原点**：每个槽位局部坐标原点位于 **门洞地面中心（`X = 0, Y = 0`）且贴齐建筑外立面（`Z = 0`）**。
- **朝向与空间**：`+Z` 面向街道，`-Z` 深入室内；标准可容纳体积为 `X ∈ [-width/2, +width/2]`、`Y ∈ [0, height]`、`Z ∈ [-depth, 0]`。
- **自动适配**：跨槽位互换店铺或拖入任意自定义 `.glb` 时，`autoFitToSlot()` 会自动按顶点包围盒贴地居中（`minY = 0`）并等比缩放严丝合缝塞进对应槽位；微调旋转/缩放默认围绕槽位地面中心 `(0, 0, -depth/2)` 进行，不会把建筑转出马路。
- **显存安全**：卸载或替换模块时，统一通过 `disposeModelAssets()` 释放几何体、材质、贴图与骨架显存，并自动恢复主街对应 `proxyNodeName` 或切换为全息空槽位。
