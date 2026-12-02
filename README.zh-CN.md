<div align="center">

<a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4">
  <img src="docs/media/freeblock-hero-zh.jpg" alt="FreeBlock — 开源浏览器 3D 活世界街区" width="100%" />
</a>

# FreeBlock

**一个直接跑在浏览器里的开源模块化 3D 活世界街区（Three.js + WebGPU / WebGL2）。**

[English](README.md) · **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#快速运行)
[![当前进度](https://img.shields.io/badge/Release-Day%201%20%C2%B7%20v0.1-brightgreen.svg)](#day-1v01今日开源内容)
[![观看 20 秒预告片](https://img.shields.io/badge/%E2%96%B6%20%E8%A7%82%E7%9C%8B%2020%E7%A7%92%E9%A2%84%E5%91%8A%E7%89%87-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

</div>

---

## FreeBlock 是什么？

大多数网页 3D 项目要么只是粗糙的方盒子原型，要么闭源看不了实现。**FreeBlock** 把一整套可走入、有湿路霓虹倒影、自动寻路、可交互物件、可驾驶车流与自主 AI 市民的 3D 街区，**按天拆解成每天都能独立跑起来、直接拿去复用的开源模块**。

每次发布都会保留独立的 `day1`、`day2`、…、`dayX` 分支，并同步更新到 `main`。你可以只拿自己需要的那一层，也可以跟着从 0 搭起整座街区。

### 实机画面预览

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/street-dusk.jpg" alt="黄昏湿街霓虹倒影实机截图" width="100%" />
      <p align="center"><em>主街全景 — WebGPU 黄昏湿路与霓虹倒影</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-convenience-store.jpg" alt="可走入 24/7 便利店室内" width="100%" />
      <p align="center"><em>24/7 便利店 — 可走入室内货架与咖啡吧台</em></p>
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
</table>

### 居民换装与角色工作台预览 *（第二章开源）*

<p align="center">
  <img src="docs/media/character-studio.jpg" alt="FreeBlock 居民换装台 — 3D 形体五官、穿搭与人设工作台" width="100%" />
</p>
<p align="center">
  <em>内置 3D 角色工作室 — 实时调节形体五官、更换发型穿搭、配置性格与记忆卡片，一键应用到街区。</em>
</p>

> 🎬 **观看 20 秒完整实机预告片**：[FreeBlock 中文预告片（1080p MP4）](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

### 30 天逐日开源路线图（`day1` → `day30`）

| 篇章 | 天数 | 每天解锁的可复用能力 | 对应分支 |
| --- | --- | --- | --- |
| **第一章 · 造出世界** | Day 1 – 10 | 原创 MIT 3D 资产与查看器、乐高槽位热插拔、实时氛围调参、自动扫地与 A* 寻路、物理步行与 Ghost Mode 飞行、无标记 3D 互动点检测、14 种交互物件、可驾驶车辆与车流 AI、第 1 个自主 NPC | `day1` ✅ → `day10` |
| **第二章 · 活的市民** | Day 11 – 21 | 角色外貌与灵魂工作台、28 套真人街头动作、可打断流式语音与口型、`<0.1s` 街头条件反射、5 档社区关系网与社会规则、14 人同屏 60 FPS 优化 | `day11` → `day21` |
| **第三章 · 涌现剧情与世界导演** *（预告 🔮）* | Day 22 – 30 | **敬请期待：** 让整座街区自己长出剧情与玩法——动态世界导演、传闻在市民间扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场，以及可分享的随机种子世界（`Share Seed #42 · Meet the same citizens`） | `day22` → `day30` |

> 💬 **欢迎提出意见与脑洞！**
> 这是一场持续 30 天的公开开源计划。你最期待哪一天的模块？对 **第三章（Chapter 3）** 的剧情/玩法有什么想法？或者运行 Day 1 时遇到任何问题？欢迎直接提 [GitHub Issue](https://github.com/ZeshenTian/freeblock/issues)，大家的建议会直接影响后续几天的打磨与第三章的设计！

---

## Day 1（`v0.1`）今日开源内容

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
可选 URL 参数：`?backend=webgl2` 强制体验 WebGL2 回退，`?lang=zh` 切换中文界面。

---

## 开源协议

Day 1（`v0.1`）全部代码、文档、Skill 与 3D `.glb` 资产均采用 [MIT License](LICENSE) 开源。完整资产说明见 [ASSETS.md](ASSETS.md)。
