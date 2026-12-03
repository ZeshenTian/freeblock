[← 返回首页](../../README.zh-CN.md) · [English](day-01.md) · **简体中文** · [下一天：Day 2 →](day-02.zh-CN.md)

---

# Day 1（`v0.1`）基础资产与查看器

对应分支：[`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) · 版本标签：[`v0.1`](https://github.com/ZeshenTian/freeblock/releases/tag/v0.1) · **100% 原创 MIT 协议 · 无需任何 API Key**

<p align="center">
  <a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/day1-walkthrough-16x9.mp4">
    <img src="../media/day1-street.jpg" alt="Day 1 — FreeBlock 主街与可走入店铺" width="100%" />
  </a>
</p>

<p align="center">
  <img src="../media/day1-contact-sheet.jpg" alt="Day 1 多视角实机抽帧总览" width="100%" />
</p>

<p align="center">
  🎬 <a href="https://github.com/ZeshenTian/freeblock/releases/download/v0.1/day1-walkthrough-16x9.mp4"><strong>点击观看 Day 1 实机演示视频（1080p MP4）</strong></a>
</p>

## 本日包含

1. **4 套原创 MIT 3D `.glb` 资产（共 `16.63 MB`，Meshopt + WebP 压缩）**
   - `mod_base_street.glb`（`7.83 MB`）— 45 米主街走廊、高架桥与预留店铺槽位
   - `mod_convenience_store.glb`（`3.31 MB`）— 可走入 24 小时便利店室内
   - `mod_bank_lobby.glb`（`2.11 MB`）— 可走入新古典风格银行大堂
   - `mod_afterglow_bar.glb`（`3.38 MB`）— 可走入霓虹酒吧室内与露天座位
2. **免 Key 浏览器 3D 查看器与整街简易漫游**
   - 单模型 360° 检视（贴图 / 白模 / 线框切换 + 自动旋转）
   - 整街拼装视图 + **自由漫游**（`WASD` 移动 + 鼠标拖拽转向）
3. **所有人都能直接复用的 3D 世界制作 Skill：[`web-3d-world`](../../skills/web-3d-world/SKILL.md)**
   - 把 [`skills/web-3d-world/`](../../skills/web-3d-world/SKILL.md) 放进你的 AI 编程工具（Claude Code / Codex / Antigravity / Cursor 等），即可按这套经过真机验证的流程搭出模块化 Blender + Three.js WebGPU 世界，避开倒角 UV 坍塌、灯光定格、雾效串门等常见坑。

## 快速体验 Day 1

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端里显示的本地地址（默认 `localhost:4173`）。在 `main` 分支上可通过 `?mode=inspector` 直接进入 Day 1 资产检视模式，或切换到 [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) 分支查看当日完整快照。

完整资产清单见 [ASSETS.md](../../ASSETS.md)。
