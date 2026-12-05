[← 返回首页](../../README.zh-CN.md) · [English](day-04.md) · **简体中文** · [← 上一天：Day 3](day-03.zh-CN.md) · [下一天：Day 5 →](day-05.zh-CN.md)

---

# Day 4（`v0.3-auto-nav`）零烘焙 3D 自动扫描、A* 寻路网格、自然写实带路 NPC 与可复用 AI Skill

对应分支：[`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) · 在线试玩：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · AI Skill：[`skills/auto-nav-npc-pathfinding`](../../skills/auto-nav-npc-pathfinding/SKILL.md) · **代码与街区 MIT + 开源许可向导 NPC（见 [`ASSETS.md`](../../ASSETS.md)）· 无需任何 API Key**

<p align="center">
  <img src="../media/day4-cover-16x9.jpg" alt="FreeBlock Day 4 — 自然写实向导 NPC、零烘焙 3D 场景扫描与实时 A* 寻路" width="100%" />
</p>

<p align="center">
  <img src="../media/day4-contact-sheet.jpg" alt="FreeBlock Day 4 — 10 格街头向导对话、穿门带路进银行与全景网格扫描实机预览" width="100%" />
</p>

## Day 4 核心亮点

1. **开源可玩「自然向导 NPC + 任意地点实时寻路工作台」（默认打开即体验）**
   无需在 Blender 里手工烘焙 NavMesh，也不需要任何 API Key，打开在线试玩链接即可在 `< 200 ms` 内自动扫描整条街区与三家敞开店门的室内空间：
   - **晴天自然街头带路体验**：进入即在阳光街边遇见写实向导 **江远（Alex）**，他会主动招手问你：「*要去第一储备银行吗？我带你过去。*」点击 **好的，带我去**，他会自然点头转身，绕开路边邮箱和垃圾桶，穿过敞开的青铜大门一路把你带进银行大堂（跟拍镜头沿 A* 轨迹穿门不穿墙）。
   - **点哪走哪，覆盖整座街区任意角落**：到达后点击 **点选任意地点（全景）**（或随时切全景/点地面），无论点击 24/7 便利店室内、银行大堂、余晖酒馆室内、两侧人行道、跨过 `0.16 m` 马路牙子的柏油马路还是高架桥下，向导都会从当前位置实时算出平滑 A* 路径并走过去。
   - **4 组可选空间可视化叠层**：
     1. **寻路网格（Walk Grid）**：6,300+ 发光实例化网格覆盖人行道、马路与三家室内空间，带从南向北雷达扫描波特效。
     2. **区域与障碍（Zones & Obstacles）**：为每家店铺槽位与街道绘制分色边界框，并用单次绘制珊瑚红线框标出自动识别的障碍物（邮箱、垃圾桶、货架、灯柱等）。
     3. **A* 路径（A* Path）**：自然日景下呈现清爽天蓝色导向带，打开寻路网格或透视压暗时自动切换高对比琥珀/金色丝带。
     4. **透视压暗（X-Ray Dim）**：可选一键切为蓝图暮色高反差检查视角。
   - **联动 Day 2 乐高槽位 + 一键重扫**：在「槽位」模式换上赛博魔方或你自己的 `.glb` 建筑后，切回「自动寻路」点击 **一键重新扫描**，系统立刻重新识别新建筑的墙体、障碍与可行走区域。

2. **10 行代码复用零耦合 L2 寻路 + NPC 导航模块与 AI Skill**
   [`client/world/`](../../client/world/)（`world-scanner.js`、`floor-detector.js`、`walk-grid.js`、`geometry.js`）与 [`client/npc/npc-navigator.js`](../../client/npc/npc-navigator.js) 零 UI 耦合，可直接接入任意 Three.js 场景；同时配套可复用 AI Skill [`skills/auto-nav-npc-pathfinding/SKILL.md`](../../skills/auto-nav-npc-pathfinding/SKILL.md)（完整参数见 [`docs/AUTO-NAV.md`](../AUTO-NAV.md#中文技术规范与接入说明)）：

   ```js
   import { scanWorld } from './client/world/world-scanner.js';
   import { createWalkGrid } from './client/world/walk-grid.js';
   import { createNpcNavigator } from './client/npc/npc-navigator.js';

   const snapshot = scanWorld(scene, { discoveryStart: { x: -6.5, y: 1.6, z: -6.0 } });
   const grid = createWalkGrid(snapshot.ground, queries, {
     gridCellSize: 0.45, npcRadius: 0.35, npcHeight: 1.82,
     walkBounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 10 },
   });
   const guide = createNpcNavigator({
     grid, parent: scene,
     modelUrl: './worlds/assets/mercer/npc/office.glb',
     mocapUrl: './worlds/assets/mercer/npc/street-mocap.glb',
   });
   await guide.load();
   guide.place({ x: -6.6, y: 0, z: -2.0 }, 0);
   guide.moveTo({ x: -11.6, y: 0, z: -12.0 }); // 每帧调用 guide.update(dt)
   ```

## 技术原理速览

- **自动地面聚类与局部探测（`floor-detector.js`）**：按世界法线筛选水平/缓坡三角面，自动跳过天空盒与骨骼角色；在大场景中用 3×3 局部探测锁定脚下地面高度，并能区分连续斜坡/台阶与普通桌面。
- **零标注区域与障碍扫描（`world-scanner.js`）**：既支持显式绑定槽位区域，也能对无标注 `.glb` 依据连续内墙自动切分房间、提取障碍包围盒并生成 SHA-256 场景指纹。
- **分块 / 稀疏 A* + 视线拉直平滑（`walk-grid.js`）**：结合空间哈希地面与墙体三角面检测（`~30 ms` 烘焙 7,840 格，精准挡住实墙同时放行敞开店门与 `0.16 m` 马路牙子），8 方向防穿角 A* 搭配多跨度视线拉直输出丝滑路点。
- **WebGPU 动捕骨骼刷新护栏（`npc-navigator.js` & `locomotion-mixer.js`）**：集成 CMU 街头动捕重定向与双足地面 IK，并在每帧显式调用 `skeleton.update()`，彻底规避 Three.js r180+ `WebGPURenderer` 骨骼矩阵缓存停滞问题。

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
