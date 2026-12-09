[← 返回首页](../../README.zh-CN.md) · [English](day-08.md) · **简体中文** · [← 上一天：Day 7](day-07.zh-CN.md)

---

# Day 8（`v0.3.8` · M3）— 抢咖啡街头大乱斗、45° 上帝视角、头条小报结算与零素材 Web Audio 音效

对应分支：[`day8`](https://github.com/ZeshenTian/freeblock/tree/day8) · 在线试玩：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · 技术规范：[`docs/COFFEE-HEIST.md`](../COFFEE-HEIST.md) · AI Skill：[`skills/street-chaos-director`](../../skills/street-chaos-director/SKILL.md) · **100% MIT 代码与街区 · 无需任何 API Key**

<p align="center">
  <img src="../media/day8-cover-16x9.jpg" alt="FreeBlock Day 8 — Mercer 街头抢咖啡接力追逐、出租车急刹与市民实时吐槽气泡" width="100%" />
</p>

<p align="center">
  <img src="../media/day8-contact-sheet.jpg" alt="FreeBlock Day 8 — 10 格实机演示：当街截胡热拿铁、狂奔追逐、逼停街车急刹、45° 上帝视角全街抱头鼠窜与街头头条小报结算" width="100%" />
</p>

## Day 8 核心亮点

1. **逗猫棒式三招点选搞事（`1 抢/截胡` · `2 推搡拱火` · `3 惊吓乱窜` · `V` 上帝视角）**
   - **直接点市民引发连锁大乱斗**：无需复杂菜单或 API Key，选好招式直接点击街上任意一位市民——`1 抢/截胡` 立刻触发 10 位市民连环抢夺热燕麦拿铁的街头追逐，被围堵还会把咖啡打翻洒地并自动补杯；`2 推搡拱火` 让市民互相碰撞吵架；`3 惊吓乱窜` 瞬间吓散人群冲上斑马线，逼停双向街车急刹点头与疯狂鸣笛。
   - **一键 45° 上帝视角（`V`）与无缝上车（`E`）**：按 `V`（或点顶部 **上帝视角**）拉高至 45° 俯瞰整条 Mercer 街（`WASD` 平移镜头），随时围观满屏防重叠中文吐槽气泡，也能随时切回地面按 `E` 上车亲手加入混乱。
   - **30 秒冲榜与街头头条小报结算**：开启 **30 秒冲榜** 或随时点 **头条小报**，自动生成中英双语《Mercer 街区头条画报》统计截胡次数、逼停街车数与卷入市民数；全程配纯代码 Web Audio 音效（`client/audio/town-sfx.js`）。

2. **零 UI 耦合独立街头导演模块与 AI Skill**
   直接把 [`client/director/god-director.js`](../../client/director/god-director.js)、[`client/director/town-cast.js`](../../client/director/town-cast.js)、[`client/world/coffee-props.js`](../../client/world/coffee-props.js) 与 [`client/audio/town-sfx.js`](../../client/audio/town-sfx.js) 接进任意 Three.js 场景，或把 [`skills/street-chaos-director/SKILL.md`](../../skills/street-chaos-director/SKILL.md) 交给 AI 编程助手：

   ```js
   import { createTownCast } from './client/director/town-cast.js';
   import { createGodDirector } from './client/director/god-director.js';
   import { createTownSfx } from './client/audio/town-sfx.js';

   const sfx = createTownSfx();
   const cast = await createTownCast({ scene, grid, floorAt, isBlocked });
   const director = createGodDirector(cast.citizens, {
     onSpeech: (c, text) => cast.say(c.id, text),
     onSfx: type => sfx.play(type),
     onCoffeeChange: (holderId, spillPos) => cast.syncCoffee(holderId, spillPos),
   });
   director.issueSkill(pickedCitizenId, 'snatch_coffee');
   ```

## 技术原理速览

- **纯状态机街头导演（`client/director/god-director.js`）**：统一调度抢咖啡接力、推搡击退、人群惊吓、车流急刹鸣笛响应、3 项实时挑战与双语小报结算，通过纯回调解耦渲染，可在 Node 下 25ms 内跑完完整单元测试（`scripts/test-town-director.mjs`）。
- **10 人市民群演与防重叠气泡（`client/director/town-cast.js`）**：驱动 10 位 Mercer 市民沿 A* 网格奔跑追逐与做动作反馈，并将 3D 气泡投影到屏幕空间自动竖向避让，全街暴走也能清晰阅读。
- **纯代码 3D 咖啡道具与离线音效（`coffee-props.js` & `town-sfx.js`）**：冒热气的手持咖啡杯、地面洒溅水渍与街头音效全部零外部素材合成，静态 Pages 子路径零 404。
- **完整保留 Day 1–7 全能力**：默认启动即进 `Play Town`（`?mode=play`），点顶部 **工作台** 可一键切回 Day 7 步行/驾驶与 6 车车流、Day 6 14 处街区互动与无标记座椅检测器、Day 5 物理行走与幽灵自由飞、Day 4 自动寻路、Day 3 雨雪光影、Day 2 乐高槽位与 Day 1 资产检视。

## 快速体验 Day 8 工作台

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端显示的本地地址（默认 `localhost:4173`）。常用参数：
- `?mode=play`（Day 8 默认抢咖啡大乱斗与上帝视角）
- `?mode=walk`（Day 7 步行、驾驶与互动）· `?drive=1` · `?drive=1&preset=neon_blaze&headlights=1`
- `?demo=interact_tour` / `curb_walk` / `ghost_fly` · `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand` · `?ghost=1`
- `?mode=lighting`（Day 3）· `?mode=slots`（Day 2）· `?mode=inspector`（Day 1）· `?lang=zh`（中文界面）· `?backend=webgl2` · `?hud=0`
