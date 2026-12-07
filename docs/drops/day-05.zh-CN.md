[← 返回首页](../../README.zh-CN.md) · [English](day-05.md) · **简体中文** · [← 上一天：Day 4](day-04.zh-CN.md) · [下一天：Day 6 →](day-06.zh-CN.md)

---

# Day 5（`v0.3.5` · M2 收官）— 越马路牙子 Rapier3D 物理行走、BVH 碰撞代理与一键幽灵自由飞

对应分支：[`day5`](https://github.com/ZeshenTian/freeblock/tree/day5) · 在线试玩：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · AI Skill：[`skills/physics-walk-ghost-mode`](../../skills/physics-walk-ghost-mode/SKILL.md) · **100% MIT 代码与街区 · 无需任何 API Key**

<p align="center">
  <img src="../media/day5-cover-16x9.jpg" alt="FreeBlock Day 5 — 一键幽灵自由飞与越马路牙子 Rapier3D 物理行走" width="100%" />
</p>

<p align="center">
  <img src="../media/day5-contact-sheet.jpg" alt="FreeBlock Day 5 — 10 格幽灵穿墙升空、16cm 马路牙子丝滑上下与撞墙六边形能量盾实机预览" width="100%" />
</p>

## Day 5 核心亮点

1. **开源可玩「漫步与幽灵（Walk & Ghost）」物理工作台（默认入口 · 完成 M2 里程碑）**
   无需任何 API Key，打开浏览器即可在实时 WebGPU 街区里亲脚漫步或穿墙飞跃：
   - **一键幽灵模式（`G` 键）**：按 `G`（或点工具栏按钮）瞬间触发 3D 蓝紫相位冲击波，直接穿墙、穿屋顶自由飞行；支持 `WASD`、`E / 空格` 上升、`Q / C` 下降、`[ / ]` 切换 3 档速度（`慢速 3.5` / `巡航 8.5` / `高速 18.0 m/s`）与体积速度流光，退出幽灵模式时自动安全落回最近可行走地面。
   - **越 `16 cm` 马路牙子零卡脚**：采用 Rapier3D 双世界胶囊体碰撞（`groundWorld` + `obstacleWorld`，`21 cm` 抬脚净空 + 眼高阻尼平滑过渡），在 `-0.16 m` 柏油马路与 `0.00 m` 人行道之间反复上下丝滑无卡顿，跨越时触发青绿色地面涟漪。
   - **实墙六边形能量盾 + 丝滑贴墙滑行**：墙体、石柱、柜台与街头设施稳稳拦截不穿墙，接触瞬间亮起橙红六边形全息能量盾，并自动分轴贴墙滑行不卡墙角。
   - **一键自动巡演 + 融合 Day 4 向导寻路**：一键播放 **跨牙子进店** 或 **幽灵穿墙升空**，也能直接点击街头向导 **江远（Alex）** 或地面任意位置，在同一套极简工作台里无缝体验 A* 自动寻路。

2. **10 行代码复用零耦合双世界物理行走 + 幽灵飞行模块与 AI Skill**
   直接将 [`client/world/mercer/walking.js`](../../client/world/mercer/walking.js)、[`client/world/collider-bvh.js`](../../client/world/collider-bvh.js) 与 [`client/world/ghost-mode.js`](../../client/world/ghost-mode.js) 接入任意 Three.js 场景，或将 [`skills/physics-walk-ghost-mode/SKILL.md`](../../skills/physics-walk-ghost-mode/SKILL.md) 交给你的 AI 编程助手（完整文档见 [`docs/MOVEMENT.md`](../MOVEMENT.md#中文技术规范与接入说明)）：

   ```js
   import { createWalking } from './client/world/mercer/walking.js';
   import { createGhostModeController } from './client/world/ghost-mode.js';

   const walking = await createWalking({ root: worldRoot, modules });
   const ghost = createGhostModeController({ camera, canvas, toggleCode: 'KeyG' });

   // 渲染循环中：丝滑跨越 16cm 马路牙子 + 实墙碰撞拦截
   const floorY = walking.floorAt(x, z);
   const blocked = walking.blocks({ x, y: floorY, z }, 0.28, 1.68);
   ghost.step(dt); // 随时按 G 键一键穿墙穿屋顶自由飞
   ```

## 技术原理速览

- **双世界 Rapier3D 抬脚净空（`client/world/mercer/walking.js`）**：把马路/人行道地面三角网格与墙体/障碍物分离建世界；实墙用全身高度胶囊体严格拦截，路面用抬高 `21 cm` 的步阶胶囊体检测，彻底消除 `16 cm` 马路牙子卡脚问题。
- **非侵入式 BVH 碰撞代理（`client/world/collider-bvh.js`）**：基于 `three-mesh-bvh` 缓存三角面加速树，不改动宿主网格材质与场景树结构。
- **零耦合幽灵飞行控制器（`client/world/ghost-mode.js`）**：独立监听 `G` 键与 `isActiveGuard` 作用域门控，3 档速 + `Shift` 加速；搭配 `@dimforge/rapier3d-compat` 内联 WASM，静态部署 GitHub Pages 子路径零 404。

## 快速体验 Day 5 工作台

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端显示的本地地址（默认 `localhost:4173`）。常用参数：
- `?mode=walk`（Day 5 默认漫步与幽灵）· `?ghost=1` · `?demo=curb_walk` / `ghost_fly`
- `?mode=lighting`（Day 3）· `?mode=slots`（Day 2）· `?mode=inspector`（Day 1）
- `?lang=zh`（中文界面）· `?backend=webgl2` · `?hud=0`
