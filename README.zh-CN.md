<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4">
  <img src="docs/media/freeblock-hero-zh.jpg" alt="FreeBlock — 开源浏览器 3D 活世界街区" width="100%" />
</a>

# FreeBlock

**一个直接跑在浏览器里的开源模块化 3D 活世界街区。**

[English](README.md) · **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#快速运行)
[![当前进度](https://img.shields.io/badge/Release-Day%202%20%C2%B7%20v0.1.5-brightgreen.svg)](#day-2v015今日开源内容)
[![观看 20 秒预告片](https://img.shields.io/badge/%E2%96%B6%20%E8%A7%82%E7%9C%8B%2020%E7%A7%92%E9%A2%84%E5%91%8A%E7%89%87-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

</div>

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

<p align="center">
  <img src="docs/media/character-studio.jpg" alt="FreeBlock 角色工作台 — 多套 3D 穿搭与实时换装界面" width="100%" />
</p>
<p align="center">
  <em>内置 3D 角色工作台 — 实时调节形体五官、自由搭配发型与多套穿搭染色、配置性格与记忆卡片，直接应用到街区。</em>
</p>

> 🎬 **观看 20 秒完整实机预告片**：[FreeBlock 中文预告片（1080p MP4）](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

### 30 天逐日开源路线图

| 篇章 | 天数 | 核心里程碑 |
| --- | --- | --- |
| **第一章 · 造出世界** | Day 1 – 10 | 原创 MIT 3D 街区与 WebGPU 氛围管线（`M1`）· 自动寻路与物理移动（`M2`）· 交互物件、可驾驶车流与首个自主 NPC（`M3`） |
| **第二章 · 活的市民** | Day 11 – 21 | 角色外貌与灵魂工作台（`M4`）· 街头动捕、流式语音与 `<0.1s` 街头反射（`M5`）· 社区关系网、社会规则与 14 人同屏 60 FPS（`M6`） |
| **第三章 · 涌现剧情与世界导演** *（预告 🔮）* | Day 22 – 30 | **敬请期待：** 动态世界导演、传闻扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场，以及可分享的随机种子世界 |

> 💬 **欢迎提出意见与脑洞！**
> 这是一场持续 30 天的公开开源计划。你最期待哪一天的模块？对 **第三章（Chapter 3）** 的剧情/玩法有什么想法？或者运行 Day 1 时遇到任何问题？欢迎直接提 [GitHub Issue](https://github.com/ZeshenTian/freeblock/issues)，大家的建议会直接影响后续几天的打磨与第三章的设计！

### 逐日开源进度表

每天的开源内容都会落在独立分支（`day1`、`day2`、…），并同步合入 `main`。

#### 第一章 · 造出世界（`Day 1 – 10`）

| 天数 | 状态 | 当日开源内容 | 分支 |
| --- | --- | --- | --- |
| **Day 1** | ✅ 已开源 | 原创 MIT 3D 世界资产（4 套 `.glb` 模块）、免 Key 3D 查看器与 `web-3d-world` AI Skill | [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) |
| **Day 2** | ✅ 已开源 | 乐高式街区店铺槽位工作台、独立 `slot-loader.js`、程序化彩蛋与自定义 `.glb` 自动贴合 | [`day2`](https://github.com/ZeshenTian/freeblock/tree/day2) |
| **Day 3** | 🔜 即将开源 | 一键 WebGPU 渲染与氛围管线、5 套天气预设与实时调参工作台 | — |
| **Day 4** | 🔜 即将开源 | 任意 3D 场景自动地板检测、房间扫描与 A* 行走网格生成 | — |
| **Day 5** | 🔜 即将开源 | 越马路牙子物理步行系统与一键 Ghost Mode 自由飞行镜头 | — |
| **Day 6** | 🔜 即将开源 | 无标记 3D 交互点检测器（自动识别座椅与 8 方向靠近锚点） | — |
| **Day 7** | 🔜 即将开源 | 10 分钟接入自定义交互物件注册表 + 14 个街区内置互动范例 | — |
| **Day 8** | 🔜 即将开源 | 可驾驶玩家车辆、多车道车流 AI、车灯与鸣笛反馈 | — |
| **Day 9** | 🔜 即将开源 | 敬请期待 *（社区弹性槽位）* | — |
| **Day 10** | 🔜 即将开源 | 完整步行/飞行/驾驶/交互世界底座 + 首个自主寻路互动 NPC | — |

<details>
<summary><strong>第二章 · 活的市民（Day 11 – 21）</strong> — 点击展开</summary>

| 天数 | 状态 | 当日开源内容 | 分支 |
| --- | --- | --- | --- |
| **Day 11** | 🔜 即将开源 | 角色灵魂工作台：可迁移角色卡、性格特质与自主使用场景物件 | — |
| **Day 12** | 🔜 即将开源 | 模块化 3D 外貌工作台（体型五官滑条、模块化穿搭与染色） | — |
| **Day 13** | 🔜 即将开源 | 完整 Character Studio（`v0.5`）：外貌 + 灵魂 + 趣味预设与随机生成 | — |
| **Day 14** | 🔜 即将开源 | 街区内实时 3D 换装特写镜头与街头变装体验 | — |
| **Day 15** | 🔜 即将开源 | 28 套街头行走/手势动作库、分层融合与视线追踪 | — |
| **Day 16** | 🔜 即将开源 | 流式逐句语音、随时打断机制与 52 混合形状口型同步 | — |
| **Day 17** | 🔜 即将开源 | `<0.1s` 街头条件反射、防重叠 3D 气泡与完整全身互动演示 | — |
| **Day 18** | 🔜 即将开源 | 5 档社区关系图谱与防 OOC 人设守卫 | — |
| **Day 19** | 🔜 即将开源 | 社会属性与规则插件契约 *（可扩展槽位）* | — |
| **Day 20** | 🔜 即将开源 | 社会规则涌现剧场与回放 *（可扩展槽位）* | — |
| **Day 21** | 🔜 即将开源 | 14 位市民 60 FPS 活社区（`v0.7`）与完整双语界面 | — |

</details>

<details>
<summary><strong>第三章 · 涌现剧情与世界导演（Day 22 – 30）</strong> — 敬请期待 🔮</summary>

| 天数 | 状态 | 当日开源内容 | 分支 |
| --- | --- | --- | --- |
| **Day 22 – 30** | 🔜 即将开源 | 动态世界导演、传闻在市民间扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场与可分享世界种子（`Share Seed #42`） | — |

</details>

---

## Day 2（`v0.1.5`）今日开源内容

**乐高街区槽位工作台 & 独立复用模块 `slot-loader.js` · 100% 原创 MIT 协议 · 无需任何 API Key**

### Day 2 核心亮点

1. **零代码「乐高槽位工作台」（默认打开即玩）**
   - **全息空槽位视觉**：一键清空全部店铺，3 个发光青色全息线框槽位、角落支架与实时尺寸标牌（如 `8.0 × 7.0 × 3.4m`）清晰呈现。
   - **旋转落位 + 咔哒回弹动效**：点按热切换店铺时，旧模块旋转升空并安全释放显存，新模块从空中旋转落位带弹簧回弹与青色落地光波。
   - **跨槽位互换 + 2 个 0 KB 纯代码彩蛋**：3 家店铺支持跨槽位任意互换并自动等比缩放，还内置 **发光赛博魔方馆** 与 **霓虹自动贩卖机小站** 两个纯 Three.js 程序化反差彩蛋（零外部体积）。
   - **拖入自定义 `.glb` 自动贴合**：把电脑里任意 `.glb` 文件直接拖进画面或槽位卡片，即可自动计算包围盒、贴地居中（`minY = 0`）并严丝合缝缩放进槽位；支持角度/位置/缩放微调并一键导出 `street-slots.json`。
   - **无缝保留 Day 1 能力**：顶部胶囊随时切回 **资产检视（Day 1）**，也可一键开启 **自由漫游（`WASD`）** 直接推门走进刚拼好的店铺。

2. **5 行代码接入自己的 Three.js 项目（[`client/world/slot-loader.js`](client/world/slot-loader.js)）**
   零 DOM/UI 耦合，完整槽位坐标与原点规范见 [`docs/SLOTS.md`](docs/SLOTS.md)：

   ```js
   import { StreetSlotLoader } from './client/world/slot-loader.js';

   const slotLoader = new StreetSlotLoader();
   scene.add(await slotLoader.loadBaseStreet());
   await slotLoader.mountModule('slot_convenience_store', '/worlds/assets/mercer/mod_convenience_store.glb');
   ```

---

## Day 1（`v0.1`）基础资产与查看器

对应分支：[`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) · 版本标签：[`v0.1`](https://github.com/ZeshenTian/freeblock/releases/tag/v0.1) · **100% 原创 MIT 协议 · 无需任何 API Key**

<p align="center">
  <a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/day1-walkthrough-16x9.mp4">
    <img src="docs/media/day1-street.jpg" alt="Day 1 — FreeBlock 主街与可走入店铺" width="100%" />
  </a>
</p>

<p align="center">
  <img src="docs/media/day1-contact-sheet.jpg" alt="Day 1 多视角实机抽帧总览" width="100%" />
</p>

<p align="center">
  🎬 <a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/day1-walkthrough-16x9.mp4"><strong>点击观看 Day 1 实机演示视频（1080p MP4）</strong></a>
</p>

### 本日包含

1. **4 套原创 MIT 3D `.glb` 资产（共 `16.63 MB`，Meshopt + WebP 压缩）**
   - `mod_base_street.glb`（`7.83 MB`）— 45 米主街走廊、高架桥与预留店铺槽位
   - `mod_convenience_store.glb`（`3.31 MB`）— 可走入 24 小时便利店室内
   - `mod_bank_lobby.glb`（`2.11 MB`）— 可走入新古典风格银行大堂
   - `mod_afterglow_bar.glb`（`3.38 MB`）— 可走入霓虹酒吧室内与露天座位
2. **免 Key 浏览器 3D 查看器与整街简易漫游**
   - 单模型 360° 检视（贴图 / 白模 / 线框切换 + 自动旋转）
   - 整街拼装视图 + **自由漫游**（`WASD` 移动 + 鼠标拖拽转向）
3. **所有人都能直接复用的 3D 世界制作 Skill：[`web-3d-world`](skills/web-3d-world/SKILL.md)**
   - 把 [`skills/web-3d-world/`](skills/web-3d-world/SKILL.md) 放进你的 AI 编程工具（Claude Code / Codex / Antigravity / Cursor 等），即可按这套经过真机验证的流程搭出模块化 Blender + Three.js WebGPU 世界，避开倒角 UV 坍塌、灯光定格、雾效串门等常见坑。

### 快速运行

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端里显示的本地地址即可体验（默认端口 `4173`）。
可选 URL 参数：`?mode=slots`（Day 2 默认乐高工作台）、`?mode=inspector`（Day 1 资产检视）、`?backend=webgl2` 强制体验 WebGL2 回退、`?lang=zh` 切换中文界面、`?hud=0` 隐藏界面用于录屏。

---

## 开源协议

Day 1 – Day 2（`v0.1.5`）全部代码、文档、Skill 与 3D `.glb` 资产均采用 [MIT License](LICENSE) 开源。完整资产与槽位说明见 [ASSETS.md](ASSETS.md) 与 [docs/SLOTS.md](docs/SLOTS.md)。
