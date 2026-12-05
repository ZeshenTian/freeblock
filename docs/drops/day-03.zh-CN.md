[← 返回首页](../../README.zh-CN.md) · [English](day-03.md) · **简体中文** · [← 上一天：Day 2](day-02.zh-CN.md) · [下一天：Day 4 →](day-04.zh-CN.md)

---

# Day 3（`v0.2.0`）4 轴实时雨雪与光影工作台、`atmosphere-controller.js` 与可复用 AI Skill

对应分支：[`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) · 在线试玩（M1 里程碑）：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · **100% 原创 MIT 协议 · 无需任何 API Key**

<p align="center">
  <img src="../media/day3-cover-16x9.jpg" alt="FreeBlock Day 3 — WebGPU 实时雨雪天气、高饱和霓虹、晴阴白天与皎洁满月" width="100%" />
</p>

<p align="center">
  <img src="../media/day3-contact-sheet.jpg" alt="FreeBlock Day 3 — 2×5 十种实时光影与雨雪变换场景全景" width="100%" />
</p>

## Day 3 核心亮点

1. **开源可玩「实时天气与光影工作台」（默认打开即玩）**
   无需 API Key，本地启动即可在浏览器里随手拖滑试玩：
   - **4 组独立聚焦拖动轴**：点选 **雨雪 / 灯光 / 白天 / 夜晚** 任意一栏，直接在 3D 画面上左右拖动，每次滑动只精准改变一个清晰维度：
     1. **雨雪天气（干燥 → 潮湿反光 → 大雨涟漪 → 漫天大雪与积雪）**：路面从干沥青逐步变深反光，接着降下 3D 雨丝并激起积水涟漪；继续右滑平滑转为 920 片随风飘落的立体圆形雪花，路面（保留深色车辙泥雪）、人行道、树冠与遮阳棚实时堆出积雪，高架桥底与雨棚下自动避雪。
     2. **夜景灯光（点点微光 → 高饱和霓虹闪烁）**：从静谧暗夜里的零星闪烁灯火，逐层点亮街灯、室内暖光与青/洋红/紫/翡翠高饱和霓虹灯管；满格时招牌、点光源与湿路彩色倒影同步呈现真实的镇流器电感闪烁。
     3. **白天明暗（厚云阴天 → 晴朗正午）**：程序化 3 层 FBM 云层实时散开，天空转蓝，建筑与行道树投下清晰锐利的晴日斜影。
     4. **夜晚明暗（极暗深夜 → 皎洁满月）**：黑云散去露出繁星与清晰圆月，冷白月光与月影铺满整条街区。
   - **5 组一键预设 + 导入/导出配方 + 链接分享**：内置 **漫天大雪、霓虹闪烁、晴朗正午、皎洁明月、阴天昼景**，支持 **自动演示**、导出/导入 `lighting-recipe.json` 配方，以及一键复制带参数的分享链接（如 `?preset=winter_snow`）。
   - **联动 Day 2 乐高槽位与自由漫游**：可以先在「槽位」模式拖入你自己的 `.glb` 建筑，再切回「光影」模式亲眼看自己的建筑下大雪、淋大雨或亮起赛博霓虹，并按 `WASD` 直接走进去逛。

2. **5 行代码接入自己的 Three.js 项目（[`client/world/atmosphere-controller.js`](../../client/world/atmosphere-controller.js)）**
   零 DOM/UI 耦合，完整技术架构、TSL 渲染原理与配方规范见 [`docs/ATMOSPHERE.md`](../ATMOSPHERE.md#中文技术规范与接入说明)：

   ```js
   import { AtmosphereController } from './client/world/atmosphere-controller.js';

   const atmosphere = new AtmosphereController({ scene, renderer });
   atmosphere.attachStreet(streetRoot);
   atmosphere.setWeather(0.95); // 干燥 -> 潮湿 -> 大雨涟漪 -> 漫天大雪与积雪
   // 渲染循环中调用：atmosphere.update(dt, camera); atmosphere.renderReflection(camera); renderer.render(scene, camera);
   ```

3. **把整套天气与光影技术做成可复用 AI Skill：[`webgpu-atmosphere-weather`](../../skills/webgpu-atmosphere-weather/SKILL.md)**
   想让自己的 AI 编程助手（Claude Code、Codex、Antigravity、Cursor 等）直接给你的 Three.js 项目做出同款雨转雪、积雪避雨棚、高饱和霓虹与实时晴阴月光？直接复制 [`skills/webgpu-atmosphere-weather/`](../../skills/webgpu-atmosphere-weather/SKILL.md) 即可复用——内含完整 5 步搭建流程、可抄 TSL 代码片段，以及我们在真机 WebGPU 上踩实并解决的全部暗坑（`screenUV.flipX()` 反射翻转、AgX 霓虹泛白压缩、`PointLight.visible` 卡死、车辙破除雪面死白、粒子防穿镜头与无头 GPU 截帧预热）。

## 技术原理速览

- **单套模型零额外资产**：不需要分别导白天/黑夜/雪景多套 `.glb`，全靠 TSL 统一变量与双 HDR 环境贴图实时混合，拖动过程零显存新增、零着色器重编译。
- **半分辨率平面湿路倒影 + 雨滴涟漪**：仅对宏大轮廓（天空、外立面、招牌、高架桥）开启反射层，用 `screenUV.flipX()` 修正 WebGPU 镜面坐标，结合菲涅尔与同心雨滴法线涟漪，并在积雪增厚时自动压制水面镜面反光。
- **AgX 高饱和霓虹不漂白**：固定 10 盏常驻点光源只调亮度不切可见性，压低夜间环境补光，并对湿路彩色倒影做软高光压缩，在 `AgXToneMapping` 下依然保持浓郁宝石感色彩。

## 快速体验 Day 3 工作台

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端显示的本地地址（默认 `localhost:4173`）。常用参数：
- `?mode=lighting`（Day 3 默认光影雨雪工作台）· `?mode=slots`（Day 2 槽位）· `?mode=inspector`（Day 1 检视）
- `?preset=winter_snow` · `?preset=neon_blaze` · `?preset=full_moon` · `?preset=sunny_day` · `?preset=overcast_day`
- `?axis=weather&weather=0.95` · `?lang=zh`（中文界面）· `?backend=webgl2` · `?hud=0`
