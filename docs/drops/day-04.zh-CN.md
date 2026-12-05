[← 返回首页](../../README.zh-CN.md) · [English](day-04.md) · **简体中文** · [← 上一天：Day 3](day-03.zh-CN.md)

---

# Day 4（`v0.3-auto-nav`）任意 3D 场景自动扫描、A* 寻路网格与 X-Ray 透视工作台

对应分支：[`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) · 在线试玩：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · **100% 原创 MIT 协议 · 无需任何 API Key**

<p align="center">
  <img src="../media/day4-cover-16x9.jpg" alt="FreeBlock Day 4 — 自动 3D 地面检测、区域扫描与实时 A* 寻路网格" width="100%" />
</p>

<p align="center">
  <img src="../media/day4-contact-sheet.jpg" alt="FreeBlock Day 4 — 10 格自动扫描波、区域障碍线框与 A* 绕障寻路实机预览" width="100%" />
</p>

## Day 4 核心亮点

1. **开源可玩「X-Ray 自动寻路工作台」（默认打开即体验）**
   无需在 Blender 里手工烘焙 NavMesh，也不需要任何 API Key，打开即在 `< 200 ms` 内自动扫描整条街区与三家敞开店门的室内空间：
   - **4 组可独立开关的 3D 透视叠层**：
     1. **寻路网格（Walk Grid）**：6,300+ 发光实例化网格格层覆盖人行道、低洼马路与三家室内空间，按高程与室内外自动分色、零 Z-fighting 闪烁，并支持从南向北的扫描波特效。
     2. **区域与障碍（Zones & Obstacles）**：为每家店铺槽位与街道自动绘制分色边界框，并用单次绘制的亮珊瑚红线框标出所有自动识别出的障碍物（邮箱、垃圾桶、货架、灯柱等）。
     3. **A* 路径（A* Path）**：高对比发光 3D 路径丝带、起终点信标、拐点标记，以及沿平滑路径实时穿行的发光引导球。
     4. **透视压暗（X-Ray Dim）**：一键将街区压暗为低饱和蓝图暮色，让扫描网格与发光 A* 路线呈现高反差科幻透视感。
   - **3 条一键演示路线 + 点击任意地面实时寻路**：
     - **跨街寻路（Cross Street）**：从西侧人行道横穿马路、翻过马路牙子直入东侧余晖酒馆门洞；
     - **便利店→银行（Store → Bank）**：从 24/7 便利店**室内**出发，穿过敞开店门走上人行道、绕开街边设施，再从双开铜门直接步入银行大堂；
     - **北行高架桥（Overpass Run）**：长距离斜穿整条 Mercer 大街直抵北方高架桥下；
     - **点击地面实时寻路（Click-to-Route）**：在 3D 画面上任意可行走位置点一下，立刻算出一道新的平滑 A* 绕障路径。
   - **联动 Day 2 乐高槽位 + 一键重扫**：在「槽位」模式换上赛博魔方或你自己的 `.glb` 建筑后，切回「自动寻路」点击 **一键重新扫描**，系统立刻重新识别新建筑的墙体、障碍与可行走区域。

2. **5 行代码复用零耦合 L2 自动寻路 4 件套（[`client/world/`](../../client/world/)）**
   `world-scanner.js`、`floor-detector.js`、`walk-grid.js`、`geometry.js` 对 NPC、导演和后端均零依赖，可直接扔进任意 Three.js 场景复用（完整架构与参数见 [`docs/AUTO-NAV.md`](../AUTO-NAV.md#中文技术规范与接入说明)）：

   ```js
   import { scanWorld } from './client/world/world-scanner.js';
   import { createWalkGrid } from './client/world/walk-grid.js';

   const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
   const grid = createWalkGrid(snapshot.ground, queries, {
     gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.7,
     walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
   });
   const { points } = grid.route(grid.project(start), grid.project(goal));
   ```

## 技术原理速览

- **自动地面聚类与局部探测（`floor-detector.js`）**：按世界法线筛选水平/缓坡三角面，自动跳过天空盒与骨骼角色；在大场景中用 3×3 局部探测锁定脚下地面高度，并能区分连续斜坡/台阶与普通桌面。
- **零标注区域与障碍扫描（`world-scanner.js`）**：既支持显式绑定槽位区域，也能对无标注 `.glb` 依据连续内墙自动切分房间、提取障碍包围盒并生成 SHA-256 场景指纹。
- **分块 / 稀疏 A* + 视线拉直平滑（`walk-grid.js`）**：结合空间哈希地面与墙体三角面检测（`~30 ms` 烘焙 7,840 格，精准挡住实墙同时放行敞开店门与 `0.16 m` 马路牙子），8 方向防穿角 A* 搭配多跨度视线拉直输出丝滑路点。

## 快速体验 Day 4 工作台

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端显示的本地地址（默认 `localhost:4173`）。常用参数：
- `?mode=autonav`（Day 4 默认自动寻路）· `?mode=lighting`（Day 3 光影雨雪）· `?mode=slots`（Day 2 槽位）· `?mode=inspector`（Day 1 检视）
- `?route=cross_street` · `?route=store_to_bank` · `?route=overpass_run`
- `?lang=zh`（中文界面）· `?backend=webgl2` · `?hud=0`
