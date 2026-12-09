[← 返回首页](../../README.zh-CN.md) · [English](day-07.md) · **简体中文** · [← 上一天：Day 6](day-06.zh-CN.md) · [下一天：Day 8 →](day-08.zh-CN.md)

---

# Day 7（`v0.3.7` · M3）— 可驾驶跑车、双向实时让行车流 AI、动态车灯与双音鸣笛

对应分支：[`day7`](https://github.com/ZeshenTian/freeblock/tree/day7) · 在线试玩：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · 技术规范：[`docs/DRIVING.md`](../DRIVING.md) · AI Skill：[`skills/drivable-street-traffic`](../../skills/drivable-street-traffic/SKILL.md) · **100% MIT 代码与街区 · 无需任何 API Key**

<p align="center">
  <img src="../media/day7-cover-16x9.jpg" alt="FreeBlock Day 7 — 驾驶深红跑车在霓虹湿街与双向实时让行车流并行" width="100%" />
</p>

<p align="center">
  <img src="../media/day7-contact-sheet.jpg" alt="FreeBlock Day 7 — 10 格实机演示：发光上车环、白天巡航、高架下掉头开大灯、霓虹湿街穿梭、车流急刹点头礼让与路边泊车" width="100%" />
</p>

## Day 7 核心亮点

1. **Mercer 主街直接开车上路（`E` 上下车 · `WASD` 驾驶 · `Space` 刹车 · `L` 车灯 · `H` 鸣笛）**
   - **发光引导环与安全防卡墙下车**：24/7 便利店门口停着带菱形信标与地面引导框的深红跑车。走近 `3.75 米` 内按 `E`（或点侧栏 **上车驾驶 (E)** / 加 `?drive=1`）立刻切入第三人称追尾视角驾驶。
   - **防卡死安全门禁**：车速高于 `1.6 m/s` 时禁止直接跳车（会提示先踩刹车）；停车下车自动按 12 个车门周边候选位检测地面与障碍，绝不会把人卡进墙体或车流。
   - **实时 `SpotLight` 车灯与程序化双音喇叭**：按 `L` 点亮真实聚光大灯照亮霓虹湿路（配合 Day 3 **霓虹闪烁** 预设效果拉满）；按 `H` 触发纯 Web Audio 合成的 `318 Hz + 405 Hz` 双音喇叭，零外部音频依赖。

2. **6 车双向实时让行车流 AI（`client/world/street-traffic.js`）**
   - 黄色出租车、深色轿车与深红跑车沿 Mercer 大道双向双车道循环行驶，实时读取街区红绿灯发光材质周期（`18 秒` 一轮）自动红灯刹停、绿灯起步。
   - **活体礼让与急刹点头物理**：无论是你开车横切车道、路边挡道，还是步行/向导 NPC 走上斑马线，车流都会实时计算朝向投影距离并紧急制动——伴随肉眼可见的车身前倾点头（`rotation.x`）与高亮刹车尾灯，并向外抛出 `car_brake` / `traffic_horn` 事件。

3. **零 UI 耦合独立模块与 AI Skill**
   直接把 [`client/world/mercer-vehicle.js`](../../client/world/mercer-vehicle.js)、[`client/world/player-vehicle.js`](../../client/world/player-vehicle.js) 与 [`client/world/street-traffic.js`](../../client/world/street-traffic.js) 接进任意 Three.js 场景，或把 [`skills/drivable-street-traffic/SKILL.md`](../../skills/drivable-street-traffic/SKILL.md) 交给你的 AI 编程助手：

   ```js
   import { mercerVehicle } from './client/world/mercer-vehicle.js';
   import { createPlayerVehicle } from './client/world/player-vehicle.js';
   import { createStreetTraffic } from './client/world/street-traffic.js';

   const traffic = createStreetTraffic(street, { onEvent: e => console.log(e.type) });
   scene.add(traffic.root);
   const car = createPlayerVehicle({
     scene, model: mercerVehicle(street), start: { x: -3.6, y: -0.16, z: -1, yaw: Math.PI },
     floorAt: (x, z) => walking.floorAt(x, z),
     blocked: (p, r) => walking.blocks(p, r, 1.3) || traffic.isBlocked(p.x, p.z, r),
   });
   ```

## 技术原理速览

- **共享缓冲克隆器（`client/world/mercer-vehicle.js`）**：直接从 `mod_base_street.glb` 的 `veh_templates` 克隆车辆模型，自动矫正车头朝向 `+Z`，仅按车实例克隆前后灯自发光材质（避免全街尾灯同亮），并内置纯代码降级车模。
- **玩家驾驶控制器（`client/world/player-vehicle.js`）**：子步三点 OBB 碰撞检测（车头/车中/车尾）、随速度缩放转向角、`SpotLight` 大灯、Web Audio 双音喇叭及 12 方向安全下车搜索。
- **双向车流控制器（`client/world/street-traffic.js`）**：6 车双向车道循环，与主街红绿灯周期联动，支持动态旋转车辆与行人让行、急刹点头俯仰动画与上游拥堵传导。
- **完整保留 Day 1–6 全能力**：Day 6 14 处街区互动与无标记 Affordance 座椅检测器、Day 5 物理行走与幽灵自由飞、Day 4 自动寻路与向导 NPC、Day 3 4 轴雨雪光影、Day 2 乐高街区槽位与 Day 1 3D 资产检视全部原生共存。

## 快速体验 Day 7 工作台

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端显示的本地地址（默认 `localhost:4173`）。常用参数：
- `?mode=walk`（Day 7 默认步行、驾驶与互动）· `?drive=1`（直接坐进驾驶座开局）· `?drive=1&preset=neon_blaze&headlights=1`（霓虹夜景开大灯驾驶）
- `?demo=interact_tour` / `curb_walk` / `ghost_fly` · `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand` · `?ghost=1`
- `?mode=lighting`（Day 3）· `?mode=slots`（Day 2）· `?mode=inspector`（Day 1）· `?lang=zh`（中文界面）· `?backend=webgl2` · `?hud=0`
