[← 返回首页](../../README.zh-CN.md) · [English](day-06.md) · **简体中文** · [← 上一天：Day 5](day-05.zh-CN.md) · [下一天：Day 7 →](day-07.zh-CN.md)

---

# Day 6（`v0.3.6` · M3 开启）— 声明式街区互动、14 处可互动设施与结构化事件回执

对应分支：[`day6`](https://github.com/ZeshenTian/freeblock/tree/day6) · 在线试玩：**[https://zeshentian.github.io/freeblock/](https://zeshentian.github.io/freeblock/)** · 技术规范：[`docs/INTERACTIONS.md`](../INTERACTIONS.md) · AI Skill：[`skills/interactive-world-fixtures`](../../skills/interactive-world-fixtures/SKILL.md) · **100% MIT 代码与街区 · 无需任何 API Key**

<p align="center">
  <img src="../media/day6-cover-16x9.jpg" alt="FreeBlock Day 6 — 街区 14 处可互动设施、余晖酒馆霓虹点唱机、银行红光警报与街角自定义报摊" width="100%" />
</p>

<p align="center">
  <img src="../media/day6-contact-sheet.jpg" alt="FreeBlock Day 6 — 10 格实机演示：银行警报频闪与复位、酒馆点唱机点亮、便利店现磨咖啡与街角自定义报摊" width="100%" />
</p>

## Day 6 核心亮点

1. **全街区 14 处靠近即按 `F` 互动（开启 M3 里程碑）**
   走近任意薄荷绿发光引导环（`2.2 米` 范围内）按 `F`、点击底部提示条、从侧栏下拉直达，或一键运行三站 **街区互动巡演**：
   - **第一储备银行（5 项）**：触发全厅频闪红光警报与提示音（`trigger_bank_alarm`）、一键复位（`reset_bank_alarm`）、柜台办理（`bank_service`）、抢劫银行（`rob_bank`）、操作触屏 ATM（`use_atm`）。
   - **余晖霓虹酒馆（3 项）**：点亮复古点唱机并伴随脉冲霓虹灯效与 Web Audio 爵士和弦（`toggle_jukebox`）、吧台点酒（`order_drink`）、天鹅绒卡座坐下（`sit_booth`）。
   - **24/7 便利店（3 项）**：买杯现磨咖啡（`buy_coffee`）、三门冷柜拿冷饮（`grab_drink`）、收银台结账（`use_checkout`）。
   - **Mercer 主街人行道（3 项）**：查看 USPS 蓝色邮筒（`inspect_mailbox`）、翻找街边垃圾桶（`search_trash`），以及运行时注册的 **`Mercer Daily` 街角报摊**（`check_newsstand`）。

2. **10 行代码注册自定义互动点、结构化回执与 AI Skill**
   通过 [`client/world/mercer/actions.js`](../../client/world/mercer/actions.js) 运行时声明新物件，搭配 [`client/director/room-interactions.js`](../../client/director/room-interactions.js) 订阅不重复的结构化事件回执，或直接把 [`skills/interactive-world-fixtures/SKILL.md`](../../skills/interactive-world-fixtures/SKILL.md) 交给你的 AI 编程助手：

   ```js
   import { registerWorldFixture, createActions } from './client/world/mercer/actions.js';

   registerWorldFixture(manifest, {
     node: 'paper_box', action: 'read_paper',
     label: '翻阅晨报', labelEn: 'Read Morning Paper',
     approachPoints: [{ x: 6.4, y: 0, z: -5.5 }],
     tone: [620, 0.14, 0.18, 'sine'],
   });
   const actions = createActions({ manifest, modules });
   const near = actions.nearest(playerPos, 2.2);
   if (near) actions.triggerAction(near.action);
   ```

## 技术原理速览

- **声明式物件注册表（`client/world/mercer/actions.js`）**：`registerWorldFixture(manifest, fixture)` 自动校验节点与动作唯一性，统一挂载世界坐标接近点、双语标签与自定义 Web Audio 音色，不改动内置清单。
- **发光接近环与自定义示例物件（`client/world/fixture-markers.js`）**：直接读取同一份清单生成地面呼吸环，并在启动时程序化构建 `Mercer Daily` 街角报摊作为零门槛接入范例。
- **不重复结构化事件回执（`client/director/room-interactions.js`）**：`observeRoomInteractions()` 包装房间交互入口，成功后补发 `{ type, position, sourceChannel }` 回执并支持 `AbortSignal` 干净退订。
- **无标记 3D 座椅与靠近锚点检测器（`client/world/affordance-detector.js` & `client/npc/actions/seat-solver.js`）**：纯几何数学求解器，可在无任何标注的 3D 场景中自动识别可坐平面、朝向、起身站位、无碰撞靠近锚点及可扩展的台面/倚靠规则（详见 [`docs/affordance-detector.md`](../affordance-detector.md)）。
- **完整街头动捕与面部表情（`client/npc/locomotion-mixer.js`）**：开放街头动捕动作库并叠加面部表情与自然眨眼，支撑真人感街区互动演示。

## 快速体验 Day 6 工作台

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端显示的本地地址（默认 `localhost:4173`）。常用参数：
- `?mode=walk`（Day 6 默认漫步与互动）· `?demo=interact_tour` · `?fixture=trigger_bank_alarm` / `toggle_jukebox` / `check_newsstand`
- `?ghost=1` · `?demo=curb_walk` / `ghost_fly`（Day 5）· `?mode=lighting`（Day 3）· `?mode=slots`（Day 2）· `?mode=inspector`（Day 1）
- `?lang=zh`（中文界面）· `?backend=webgl2` · `?hud=0`
