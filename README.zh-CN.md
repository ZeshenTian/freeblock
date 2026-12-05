<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4">
  <img src="docs/media/freeblock-hero-zh.jpg" alt="FreeBlock — 开源浏览器 3D 活世界街区" width="100%" />
</a>

# FreeBlock

**一个直接跑在浏览器里的开源模块化 3D 活世界街区。**

[English](README.md) · **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#快速运行)
[![当前进度](https://img.shields.io/badge/Release-Day%204%20%C2%B7%20v0.3--auto--nav-brightgreen.svg)](#最新更新)
[![在线试玩工作台](https://img.shields.io/badge/%E2%9C%A8%20%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9%E5%B7%A5%E4%BD%9C%E5%8F%B0-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/freeblock/)
[![观看 20 秒预告片](https://img.shields.io/badge/%E2%96%B6%20%E8%A7%82%E7%9C%8B%2020%E7%A7%92%E9%A2%84%E5%91%8A%E7%89%87-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

</div>

---

## 快速运行

> 🌐 **免安装直接在线试玩工作台**：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)**
> 打开浏览器就能直接体验 Day 4 自动寻路扫描与点击实时 A* 绕障、Day 3 雨转雪与高饱和霓虹、Day 2 乐高槽位与 Day 1 3D 资产检视（由 GitHub Pages 自动部署，默认英文，可随时一键切中文）。

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端里显示的本地地址即可体验（默认端口 `4173`）。
可选 URL 参数：`?mode=autonav`（Day 4 默认自动寻路工作台）、`?route=cross_street` / `store_to_bank` / `overpass_run`、`?mode=lighting`（Day 3 雨雪光影）、`?preset=winter_snow` / `neon_blaze` / `full_moon` / `sunny_day` / `overcast_day`、`?mode=slots`（Day 2 乐高槽位）、`?mode=inspector`（Day 1 资产检视）、`?backend=webgl2` 强制体验 WebGL2 回退、`?lang=zh` 切换中文界面、`?hud=0` 隐藏界面用于录屏。

---

## FreeBlock 是什么？

**FreeBlock** 是一座直接在浏览器里就能自由逛、进店、开车、跟 AI 市民整活的 3D 活街区沙盒。我们会把整座世界按天逐块开源，每天都能直接跑起来，任何人都能自由游玩、魔改或拿去复用。

### 实机预览

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/street-dusk.jpg" alt="黄昏湿街霓虹倒影实机截图" width="100%" />
      <p align="center"><em>主街全景 — WebGPU 黄昏湿路与霓虹倒影</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-convenience-store.jpg" alt="可走入 24/7 便利店室内" width="100%" />
      <p align="center"><em>24/7 便利店 — 可走入室内货架与收银台</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/scene-bank-lobby.jpg" alt="可走入 First Reserve 银行大堂" width="100%" />
      <p align="center"><em>First Reserve 银行大堂 — 新古典柱廊与柜台</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-afterglow-bar.jpg" alt="可走入 Afterglow 霓虹酒吧" width="100%" />
      <p align="center"><em>Afterglow 霓虹酒吧 — 吧台、卡座与调酒师</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/gameplay-rumor.jpg" alt="在街头向 AI 市民散布谣言实机截图" width="100%" />
      <p align="center"><em>街头散播谣言 — 向路边 AI 市民放风，看传闻一路扩散进酒吧</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/gameplay-driving.jpg" alt="霓虹湿街第三人称开车实机截图" width="100%" />
      <p align="center"><em>夜街开车 — 开着亮灯的跑车穿行在霓虹湿路、车流与市民之间</em></p>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%">
      <a href="https://zeshentian.github.io/freeblock/">
        <img src="docs/media/lighting-workbench.jpg" alt="FreeBlock M1 开源光影雨雪与街区槽位工作台" width="100%" />
      </a>
      <p align="center"><em><a href="https://zeshentian.github.io/freeblock/">M1 街区光影与雨雪工作台（在线试玩）</a> — 浏览器内实时拖滑雨转雪、艳丽霓虹闪烁、阴晴满月与乐高槽位热插拔。</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/character-studio.jpg" alt="FreeBlock 角色工作台 — 多套 3D 穿搭与实时换装界面" width="100%" />
      <p align="center"><em>角色工作台（第二章开源） — 实时调节形体五官、自由搭配发型穿搭与染色、配置性格与记忆卡片并直接应用到街区。</em></p>
    </td>
  </tr>
</table>

> 🎬 **观看 20 秒完整实机预告片**：[FreeBlock 中文预告片（1080p MP4）](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

---

## 最新更新

### Day 4（`v0.3-auto-nav`）— 任意 3D 场景自动扫描、A* 寻路网格与 X-Ray 透视工作台

对应分支：[`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) · 详情：[Day 4](docs/drops/day-04.zh-CN.md) · 技术规范：[`docs/AUTO-NAV.md`](docs/AUTO-NAV.md#中文技术规范与接入说明) · **100% 原创 MIT 协议 · 无需任何 API Key**

<p align="center">
  <img src="docs/media/day4-cover-16x9.jpg" alt="FreeBlock Day 4 — 自动 3D 地面检测、区域扫描与实时 A* 寻路网格" width="100%" />
</p>

1. **开源可玩「X-Ray 自动寻路工作台」（默认入口）**
   - **零烘焙 `< 200 ms` 全场景自动扫描**：无需在 Blender 里手工画导航网格，自动识别 75+ 地面网格、9 个街区与店铺区域、70+ 障碍物以及 6,300+ 可行走网格点（覆盖人行道、马路与三家敞开店门的室内空间）。
   - **高对比 3D X-Ray 透视叠层**：一键开关 **寻路网格**（发光格层 + 雷达扫描波）、**区域与障碍**（分色房间边界 + 珊瑚红障碍线框）、**A* 路径**（发光 3D 路径丝带 + 实时穿行光球）与 **透视压暗**。
   - **3 条一键路线 + 点击地面实时寻路 + 换装重扫**：内置 **跨街寻路**、**便利店→银行**（从便利店室内穿过店门绕障直入银行大堂）、**北行高架桥**；在 3D 地面任意点一下即可实时生成 A* 路线，还能在「槽位」换入自己的 `.glb` 后一键重扫。

2. **5 行代码复用零耦合 L2 自动寻路 4 件套（[`client/world/`](client/world/)）**
   `world-scanner.js`、`floor-detector.js`、`walk-grid.js`、`geometry.js` 零 UI/NPC 耦合，可直接接入任意 Three.js 场景（完整说明见 [`docs/AUTO-NAV.md`](docs/AUTO-NAV.md#中文技术规范与接入说明)）：

   ```js
   import { scanWorld } from './client/world/world-scanner.js';
   import { createWalkGrid } from './client/world/walk-grid.js';

   const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
   const grid = createWalkGrid(snapshot.ground, queries, {
     gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.7,
     walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
   });
   const { points } = grid.route(grid.project(start), grid.project(goal)); // 平滑 A* 路点
   ```

> 想看往期每日内容（[Day 3](docs/drops/day-03.zh-CN.md) 4 轴实时雨雪光影与 `atmosphere-controller.js`、[Day 2](docs/drops/day-02.zh-CN.md) 乐高街区槽位与 `slot-loader.js`，或 [Day 1](docs/drops/day-01.zh-CN.md) 4 套原创 `.glb` 资产与 `web-3d-world` Skill）？直接在下方 [30 天逐日开源路线图](#30-天逐日开源路线图) 里点开对应日期即可。

---

## 30 天逐日开源路线图

每天的开源内容都会落在独立分支（`day1`、`day2`、…），配有专属详情页，并同步合入 `main`。

| 篇章 | 天数 | 核心里程碑 |
| --- | --- | --- |
| **第一章 · 造出世界** | Day 1 – 10 | 原创 MIT 3D 街区与 WebGPU 氛围管线（`M1`）· 自动寻路与物理移动（`M2`）· 交互物件、可驾驶车流与首个自主 NPC（`M3`） |
| **第二章 · 活的市民** | Day 11 – 21 | 角色外貌与灵魂工作台（`M4`）· 街头动捕、流式语音与 `<0.1s` 街头反射（`M5`）· 社区关系网、社会规则与 14 人同屏 60 FPS（`M6`） |
| **第三章 · 涌现剧情与世界导演** *（预告 🔮）* | Day 22 – 30 | **敬请期待：** 动态世界导演、传闻扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场，以及可分享的随机种子世界 |

> 💬 **欢迎提出意见与脑洞！**
> 这是一场持续 30 天的公开开源计划。你最期待哪一天的模块？对 **第三章（Chapter 3）** 的剧情/玩法有什么想法？或者运行遇到任何问题？欢迎直接提 [GitHub Issue](https://github.com/ZeshenTian/freeblock/issues)，大家的建议会直接影响后续几天的打磨与第三章的设计！

### 第一章 · 造出世界（`Day 1 – 10`）

| 天数 | 状态 | 当日开源内容 | 更新详情 | 分支 |
| --- | --- | --- | --- | --- |
| **Day 1** | ✅ 已开源 | 原创 MIT 3D 世界资产（4 套 `.glb` 模块）、免 Key 3D 查看器与 `web-3d-world` AI Skill | [Day 1](docs/drops/day-01.zh-CN.md) | [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) |
| **Day 2** | ✅ 已开源 | 乐高式街区店铺槽位工作台、独立 `slot-loader.js`、程序化彩蛋与自定义 `.glb` 自动贴合 | [Day 2](docs/drops/day-02.zh-CN.md) | [`day2`](https://github.com/ZeshenTian/freeblock/tree/day2) |
| **Day 3** | ✅ 已开源 | 4 轴实时雨雪与光影工作台、独立 `atmosphere-controller.js`、JSON 配方与 `webgpu-atmosphere-weather` AI Skill | [Day 3](docs/drops/day-03.zh-CN.md) | [`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) |
| **Day 4** | ✅ 已开源 | 任意 3D 场景自动地板检测、区域障碍扫描、A* 行走网格与 X-Ray 透视工作台 | [Day 4](docs/drops/day-04.zh-CN.md) | [`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) |
| **Day 5** | 🔜 即将开源 | 越马路牙子物理步行系统与一键 Ghost Mode 自由飞行镜头 | — | — |
| **Day 6** | 🔜 即将开源 | 无标记 3D 交互点检测器（自动识别座椅与 8 方向靠近锚点） | — | — |
| **Day 7** | 🔜 即将开源 | 10 分钟接入自定义交互物件注册表 + 14 个街区内置互动范例 | — | — |
| **Day 8** | 🔜 即将开源 | 可驾驶玩家车辆、多车道车流 AI、车灯与鸣笛反馈 | — | — |
| **Day 9** | 🔜 即将开源 | 敬请期待 *（社区弹性槽位）* | — | — |
| **Day 10** | 🔜 即将开源 | 完整步行/飞行/驾驶/交互世界底座 + 首个自主寻路互动 NPC | — | — |

<details>
<summary><strong>第二章 · 活的市民（Day 11 – 21）</strong> — 点击展开</summary>

| 天数 | 状态 | 当日开源内容 | 更新详情 | 分支 |
| --- | --- | --- | --- | --- |
| **Day 11** | 🔜 即将开源 | 角色灵魂工作台：可迁移角色卡、性格特质与自主使用场景物件 | — | — |
| **Day 12** | 🔜 即将开源 | 模块化 3D 外貌工作台（体型五官滑条、模块化穿搭与染色） | — | — |
| **Day 13** | 🔜 即将开源 | 完整 Character Studio（`v0.5`）：外貌 + 灵魂 + 趣味预设与随机生成 | — | — |
| **Day 14** | 🔜 即将开源 | 街区内实时 3D 换装特写镜头与街头变装体验 | — | — |
| **Day 15** | 🔜 即将开源 | 28 套街头行走/手势动作库、分层融合与视线追踪 | — | — |
| **Day 16** | 🔜 即将开源 | 流式逐句语音、随时打断机制与 52 混合形状口型同步 | — | — |
| **Day 17** | 🔜 即将开源 | `<0.1s` 街头条件反射、防重叠 3D 气泡与完整全身互动演示 | — | — |
| **Day 18** | 🔜 即将开源 | 5 档社区关系图谱与防 OOC 人设守卫 | — | — |
| **Day 19** | 🔜 即将开源 | 社会属性与规则插件契约 *（可扩展槽位）* | — | — |
| **Day 20** | 🔜 即将开源 | 社会规则涌现剧场与回放 *（可扩展槽位）* | — | — |
| **Day 21** | 🔜 即将开源 | 14 位市民 60 FPS 活社区（`v0.7`）与完整双语界面 | — | — |

</details>

<details>
<summary><strong>第三章 · 涌现剧情与世界导演（Day 22 – 30）</strong> — 敬请期待 🔮</summary>

| 天数 | 状态 | 当日开源内容 | 更新详情 | 分支 |
| --- | --- | --- | --- | --- |
| **Day 22 – 30** | 🔜 即将开源 | 动态世界导演、传闻在市民间扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场与可分享世界种子（`Share Seed #42`） | — | — |

</details>

---

## 开源协议

Day 1 – Day 4（`v0.3.0`）全部代码、文档、Skill 与 3D `.glb` 资产均采用 [MIT License](LICENSE) 开源。完整资产、槽位、氛围与自动寻路规范见 [ASSETS.md](ASSETS.md)、[docs/SLOTS.md](docs/SLOTS.md)、[docs/ATMOSPHERE.md](docs/ATMOSPHERE.md#中文技术规范与接入说明) 与 [docs/AUTO-NAV.md](docs/AUTO-NAV.md#中文技术规范与接入说明)。
