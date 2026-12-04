<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4">
  <img src="docs/media/freeblock-hero-zh.jpg" alt="FreeBlock — 开源浏览器 3D 活世界街区" width="100%" />
</a>

# FreeBlock

**一个直接跑在浏览器里的开源模块化 3D 活世界街区。**

[English](README.md) · **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#快速运行)
[![当前进度](https://img.shields.io/badge/Release-Day%203%20%C2%B7%20M1%20%E9%87%8C%E7%A8%8B%E7%A2%91%E8%BE%BE%E6%88%90-brightgreen.svg)](#最新更新)
[![在线试玩 M1 工作台](https://img.shields.io/badge/%E2%9C%A8%20%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9%20M1%20%E5%B7%A5%E4%BD%9C%E5%8F%B0-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/freeblock/)
[![观看 20 秒预告片](https://img.shields.io/badge/%E2%96%B6%20%E8%A7%82%E7%9C%8B%2020%E7%A7%92%E9%A2%84%E5%91%8A%E7%89%87-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

</div>

---

## 快速运行

> 🌐 **免安装直接在线试玩（M1 里程碑静态展示台）**：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)**
> 打开浏览器就能直接拖滑雨转雪、高饱和霓虹、白天阴晴/满月、乐高槽位与 3D 资产检视（由 GitHub Pages 自动部署，默认英文，可随时一键切中文）。

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端里显示的本地地址即可体验（默认端口 `4173`）。
可选 URL 参数：`?mode=lighting`（Day 3 默认雨雪与光影工作台）、`?preset=winter_snow` / `neon_blaze` / `full_moon` / `sunny_day` / `overcast_day`、`?mode=slots`（Day 2 乐高槽位）、`?mode=inspector`（Day 1 资产检视）、`?backend=webgl2` 强制体验 WebGL2 回退、`?lang=zh` 切换中文界面、`?hud=0` 隐藏界面用于录屏。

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

### Day 3（`v0.2.0`）— 4 轴实时雨雪与光影工作台、`atmosphere-controller.js` & 可复用 AI Skill

对应分支：[`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) · 详情：[Day 3](docs/drops/day-03.zh-CN.md) · 技术规范：[`docs/ATMOSPHERE.md`](docs/ATMOSPHERE.md#中文技术规范与接入说明) · **100% 原创 MIT 协议 · 无需任何 API Key**

<p align="center">
  <img src="docs/media/day3-cover-16x9.jpg" alt="FreeBlock Day 3 — WebGPU 实时雨雪天气、高饱和霓虹、晴阴白天与皎洁满月" width="100%" />
</p>

1. **开源可玩「实时天气与光影工作台」（默认打开即玩）**
   - **4 组独立聚焦拖动轴**：点选 **雨雪**（干燥 → 潮湿反光 → 大雨涟漪 → 3D 漫天大雪与车辙积雪）、**灯光**（点点微光 → 高饱和霓虹闪烁 + 湿路同步彩光倒影）、**白天**（厚云阴天 → 晴朗正午锐利阴影）、**夜晚**（极暗深夜 → 星空皎洁满月），直接在 3D 画面上左右拖动即可 60 FPS 实时调节。
   - **5 套氛围预设 + 配方导入导出 + 分享链接**：内置漫天大雪、霓虹闪烁、晴朗正午、皎洁明月、阴天昼景；支持导入/导出 `lighting-recipe.json` 配方、一键复制分享链接；还能在 **槽位（Day 2）** 拖入你自己的 `.glb` 建筑，切回光影模式立刻看它淋雨、积雪、亮霓虹。
   - **单套模型零额外资产**：无需导白天/夜晚/雪景多套模型，零运行期着色器重编译，高架桥与遮阳棚下自动软边缘避雪避雨。

2. **5 行代码接入自己的 Three.js 项目（[`client/world/atmosphere-controller.js`](client/world/atmosphere-controller.js)）**
   零 DOM/UI 耦合，完整 TSL 渲染原理解析与 API 说明见 [`docs/ATMOSPHERE.md`](docs/ATMOSPHERE.md#中文技术规范与接入说明)：

   ```js
   import { AtmosphereController } from './client/world/atmosphere-controller.js';

   const atmosphere = new AtmosphereController({ scene, renderer });
   atmosphere.attachStreet(streetRoot);
   atmosphere.setWeather(0.95); // 干燥 -> 潮湿 -> 大雨涟漪 -> 漫天大雪与积雪
   ```

3. **可复用开源 AI Skill：[`webgpu-atmosphere-weather`](skills/webgpu-atmosphere-weather/SKILL.md)**
   把 [`skills/webgpu-atmosphere-weather/`](skills/webgpu-atmosphere-weather/SKILL.md) 放进 Claude Code、Codex、Antigravity 或 Cursor，让 AI 按我们的 5 步实战手册与避坑清单，直接给你的 Three.js 项目做出同款雨转雪、高饱和霓虹与实时光影系统。

> 想看往期每日内容（如 [Day 2](docs/drops/day-02.zh-CN.md) 乐高街区槽位工作台与 `slot-loader.js`，或 [Day 1](docs/drops/day-01.zh-CN.md) 4 套原创 `.glb` 资产与 `web-3d-world` Skill）？直接在下方 [30 天逐日开源路线图](#30-天逐日开源路线图) 里点开对应日期即可。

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
| **Day 4** | 🔜 即将开源 | 任意 3D 场景自动地板检测、房间扫描与 A* 行走网格生成 | — | — |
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

Day 1 – Day 3（`v0.2.0`）全部代码、文档、Skill 与 3D `.glb` 资产均采用 [MIT License](LICENSE) 开源。完整资产、槽位与氛围规范见 [ASSETS.md](ASSETS.md)、[docs/SLOTS.md](docs/SLOTS.md) 与 [docs/ATMOSPHERE.md](docs/ATMOSPHERE.md#中文技术规范与接入说明)。
