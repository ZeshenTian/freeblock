# FreeBlock Real-Time Atmosphere & Weather Engine (`freeblock.atmosphere.v2`)

**English** · [简体中文](#中文技术规范与接入说明)

FreeBlock drives **daylight clouds & sun, pitch-dark to full-moon night, flickering vivid neon, and continuous dry → damp → rain → snow accumulation** in real time on a **single geometry/PBR set** (`0` extra GLBs, `0` shader recompiles). Use the standalone, zero-UI [`AtmosphereController`](../client/world/atmosphere-controller.js) directly in any Three.js (`r180+`) WebGPU / WebGL2 project, play live in the open-source browser workbench, or drop the reusable [`webgpu-atmosphere-weather`](../skills/webgpu-atmosphere-weather/SKILL.md) AI Skill into your own coding agent.

---

## 1. 5-Line Integration (Any Three.js Scene)

```js
import { AtmosphereController } from './client/world/atmosphere-controller.js';

const atmosphere = new AtmosphereController({ scene, renderer });
atmosphere.attachStreet(streetRoot);   // upgrades road/sidewalk/props with TSL rain, ripples, reflections & snow
atmosphere.attachModule(shopRoot);     // wires shop interior lights, snowable awnings & emissive neon tiers

// Drive any of the 4 focused axes in real time (0.0 -> 1.0), or load a preset / JSON recipe:
atmosphere.setWeather(0.95);           // Dry (0) -> Damp (0.28) -> Heavy Rain (0.55) -> Heavy Snow + Accumulation (1.0)
atmosphere.setNightLights(0.98);       // Faint twinkling sparks (0) -> Hyper-vivid flickering neon blaze (1.0)
atmosphere.setDaylight(0.96);          // Gloomy overcast (0) -> Clear blue sunny day + sharp shadows (1.0)
atmosphere.setNightlight(0.96);        // Pitch-dark overcast night (0) -> Luminous full moon + moon shadows (1.0)

// Inside your render loop:
atmosphere.update(dt, camera);
atmosphere.renderReflection(camera);
renderer.render(scene, camera);
```

---

## 2. Core Technical Architecture

| Subsystem | Implementation | Why It Matters |
| --- | --- | --- |
| **4 Decoupled Uniform Axes** | Independent `weather`, `night_lights`, `daylight`, `nightlight` (`[0..1]`) driving live TSL `uniform()` nodes | Each horizontal drag changes **one unmistakable visual dimension** instead of muddying sky, lights, and weather together |
| **Procedural TSL Sky & Clouds** | `BackSide` `MeshBasicNodeMaterial` with 3-octave drifting `tslCloudFbm`, crisp circular full moon (`smoothstep(0.9985, 0.9992)`), sun halo & starfield | Smooth overcast ↔ clear sky transitions without loading multi-MB skybox textures |
| **0.5× Planar Wet Reflections + Ripples** | Dedicated `HalfFloatType` `RenderTarget` + `REFLECTION_LAYER` whitelist + `screenUV.flipX()` + Schlick Fresnel + procedural concentric raindrop ripples | True architectural reflections on wet asphalt with zero interior-prop overhead or inverted UVs |
| **Continuous Rain → Snow & Accumulation** | 540 instanced rain streaks + 920 round 3D wind-swaying snowflakes (`SphereGeometry`), world-XZ drainage/rut/gutter `DataTexture`, `normalWorld.y` top-snow on props, soft `0.72 m` dry-shelter SDF masks under overpasses & awnings | Snow blankets sidewalks, curbs, foliage, and asphalt while preserving darker slushy tire ruts, dry sheltered zones, and automatic puddle freeze-out |
| **AgX-Safe Vivid Flickering Neon** | Tiered emissives (`spark` → `lamp` → `interior` → `neon`), fixed `10`-light `PointLight` pool (`intensity` only, never `.visible`), synced ballast flicker uniforms (`uStoreFlicker` / `uBarFlicker` / `uVioletFlicker`), soft-compressed road bounce (`raw / (1 + 0.55 * raw)`) | Saturated cyan, hot magenta, ultraviolet, emerald & gold stay jewel-vivid under `AgXToneMapping` instead of bleaching pastel white, with `0` frame stalls |
| **Dual HDR PMREM Blending** | Pre-baked `day` + `dusk` HDR equirectangular maps blended via `scene.environmentNode = mix(pmremTexture(day), pmremTexture(dusk), uNightEnvBlend)` | Zero runtime IBL rebake hitching during continuous drag |

---

## 3. Open-Source Playable Workbench & URL Parameters

Anyone can clone FreeBlock and play freely in the browser (`npm ci && npm run dev`)—no API keys or build tweaks required:

- **Direct Canvas Drag**: Pick **Weather**, **Lights**, **Day**, or **Night**, then drag horizontally right across the 3D viewport to scrub effects live at 60 FPS.
- **5 Built-in Presets**: `Winter Snow`, `Neon Blaze`, `Sunny Day`, `Full Moon`, `Overcast`.
- **Save, Import & Share Looks**: Click **Export JSON** / **Import JSON** (`lighting-recipe.json`), or click **Share URL** to copy a permalink that restores your exact look.
- **Combine with Day 2 Lego Slots & Free Roam**: Drop your own `.glb` building into any slot in **Slots** mode, switch back to **Lighting**, and walk through your custom building in heavy rain, snow, or neon (`WASD`).

**Shareable URL Parameters:**
- `?mode=lighting` *(Day 3 default)* | `?mode=slots` *(Day 2)* | `?mode=inspector` *(Day 1)*
- `?preset=winter_snow` | `neon_blaze` | `sunny_day` | `full_moon` | `overcast_day`
- `?axis=weather` | `night_lights` | `daylight` | `nightlight`
- `?weather=0.95&lights=0.98&day=0.96&night=0.96`
- `?lang=zh` *(Chinese UI)* | `?backend=webgl2` *(force WebGL2 fallback)* | `?hud=0` *(clean capture mode)*

---

## 4. Material & Dry-Shelter Naming Contract

`attachStreet(root)` and `attachModule(root)` automatically upgrade matching materials (custom scenes can reuse the same names or pass custom `shelters`):

- **Wet + Snowable Ground**: `mat_road_asphalt` (planar reflection, puddles, ripples, tire-rut snow, flicker-synced neon spill), `mat_sidewalk_concrete` (dampness, contact AO, snow blanket)
- **Top-Facing Snowable Props**: `mat_tree_foliage` (`MASK + depthWrite: true`), `mat_curb_granite`, `mat_road_marking_white`, `mat_road_marking_yellow`, `mat_awning_*`, `mat_hydrant_red`, `mat_usps_blue_hero`, `mat_cornice_*`, `mat_newspaper_red`
- **Tiered Emissive Prefixes**: `emissive_skyline_*` / `emissive_window_warm` (`spark` tier), `emissive_street_lamp` / `emissive_subway_globe` (`lamp` tier), `light_*` (`interior` tier), `emissive_neon_cyan` / `emissive_neon_magenta` / `emissive_neon_amber` / `emissive_sign_*` (`neon` flicker tier)
- **Dry Shelters**: Array of `{ id, minX, maxX, minZ, maxZ }` world-XZ rectangles passed via `new AtmosphereController({ scene, renderer, shelters })`

---

## 5. `AtmosphereController` API & JSON Recipe Schema

- `atmosphere.attachStreet(root)` / `atmosphere.attachModule(root)` / `atmosphere.detachModule(root)`
- `atmosphere.setFocusMode('weather' | 'night_lights' | 'daylight' | 'nightlight')`
- `atmosphere.setWeather(0..1)` / `atmosphere.setNightLights(0..1)` / `atmosphere.setDaylight(0..1)` / `atmosphere.setNightlight(0..1)`
- `atmosphere.dragLight(normX, normY?, mode?)` — Direct viewport horizontal drag helper
- `atmosphere.applyPreset('winter_snow' | 'neon_blaze' | 'sunny_day' | 'full_moon' | 'overcast_day')`
- `atmosphere.setParams({ focusMode?, weatherLevel?, nightLightsLevel?, daylightLevel?, nightlightLevel? })`
- `atmosphere.exportRecipe()` / `atmosphere.importRecipe(recipeJson)`
- `atmosphere.update(dt, camera)` / `atmosphere.renderReflection(camera)` / `atmosphere.dispose()`

Example `lighting-recipe.json` (`freeblock.atmosphere.v2`):
```json
{
  "schema": "freeblock.atmosphere.v2",
  "preset": "winter_snow",
  "focusMode": "weather",
  "daylightLevel": 0.35,
  "nightlightLevel": 0.45,
  "nightLightsLevel": 0.72,
  "weatherLevel": 0.96,
  "wetness": 0.38,
  "rainIntensity": 0,
  "snowIntensity": 1,
  "snowAccumulation": 0.99,
  "cloudCover": 0.92,
  "exposure": 1.08
}
```

---

<a id="中文技术规范与接入说明"></a>

## 中文技术规范与接入说明

FreeBlock Day 3 在**同一套 3D 模型与 PBR 贴图**上，零额外资产、零着色器重编译，实时驱动 **雨雪天气渐变与积雪、点点微光到霓虹闪烁、阴天到晴天、极暗深夜到皎洁满月** 4 组独立光影效果。你可以：
1. **5 行代码直接复用**零 UI 耦合的 [`client/world/atmosphere-controller.js`](../client/world/atmosphere-controller.js)；
2. **直接把 [`skills/webgpu-atmosphere-weather/`](../skills/webgpu-atmosphere-weather/SKILL.md) 装进你的 AI 编程工具**（Claude Code / Codex / Antigravity / Cursor），让 AI 照着避坑清单给你的任意 Three.js 场景快速加上同款雨雪与光影系统；
3. **打开开源浏览器工作台随便玩**：无需 API Key，拖动画面实时调天气与光影、导入/导出 JSON 配方、一键复制分享链接，还能先在「槽位」模式拖入你自己的 `.glb` 建筑，再切回「光影」模式看自己的建筑下雪、淋雨、亮霓虹。

### 核心技术拆解
- **4 轴解耦实时调光**：将「雨雪天气」「夜景灯光」「白天明暗」「夜晚明暗」拆成 4 条独立 `[0..1]` 轴直接驱动 GPU 统一变量，避免单滑条混调看不清变化。
- **程序化 TSL 天空穹顶**：3 层漂移 FBM 云层平滑控制阴晴变化，搭配清晰圆月盘面、紧致月晕与星点，无需大体积天空盒贴图。
- **0.5× 平面湿路倒影 + 雨滴涟漪**：专用半分辨率半浮点离屏渲染目标 + `REFLECTION_LAYER` 反射白名单 + `screenUV.flipX()` 修正 WebGPU 反射方向 + Schlick 菲涅尔 + 积水同心涟漪法线扰动。
- **雨转雪与真实积雪**：预分配 540 条雨丝与 920 片低面圆球雪花（严格限制镜头前方安全距离防穿镜）；结合预烘焙道路排水/车辙/路沿贴图与高架桥/雨棚软边缘避雪遮罩，让路面呈现车辙泥雪与路沿积雪，并随积雪增厚自动压制水面镜面反射；路沿、树冠与遮阳棚按世界法线朝上自动积雪。
- **AgX 下高饱和霓虹闪烁**：分层点亮（远景微光 → 路灯 → 室内 → 霓虹），固定 10 盏常驻点光源只调 `intensity`（绝不切 `.visible` 防 WebGPU 卡死）；招牌、点光源与湿路彩色倒影共用同一套电感镇流器闪烁波形，并对路面霓虹反射做软压缩，防止 AgX 色调映射把高光漂成泛白淡粉色。
