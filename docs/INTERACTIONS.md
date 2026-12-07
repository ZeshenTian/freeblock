# Street interactions · 街区互动

## Ten-minute fixture · 十分钟接入

Approach points use world coordinates in meters. Register before creating the controllers. Use an empty modules array for a scene without the Mercer lights.

接近点使用世界坐标，单位为米。先注册，再创建控制器。普通 Three.js 场景可传空模块数组。

```js
import { registerWorldFixture, createActions } from '../client/world/mercer/actions.js';
const manifest = { landmarks: [], interactions: [] };
registerWorldFixture(manifest, {
  node: 'paper_box', action: 'read_paper',
  label: '翻阅晨报', labelEn: 'Read Morning Paper',
  approachPoints: [{ x: 6.4, y: 0, z: -5.5 }],
  tone: [620, 0.14, 0.18, 'sine'],
});
const actions = createActions({ manifest, modules: [] });
const item = actions.nearest([6.4, 0, -5.5], 2.2);
if (item) actions.triggerAction(item.action);
```

Call the trigger in a user gesture to enable sound, update(seconds) each frame for pulses and music, and dispose() on teardown. 在点击或按键时触发以启用声音，每帧用秒数驱动 update，退出时调用 dispose。

| Action | English | 中文 |
|---|---|---|
| inspect_mailbox | Inspect Mailbox | 查看邮筒 |
| search_trash | Search Trash | 翻找垃圾桶 |
| use_checkout | Use Checkout | 使用收银台 |
| buy_coffee | Buy Coffee | 买杯热咖啡 |
| grab_drink | Grab Cold Drink | 拿取冷饮 |
| bank_service | Teller Service | 柜台办理 |
| rob_bank | Rob Bank | 抢劫银行 |
| use_atm | Use ATM | 操作 ATM |
| trigger_bank_alarm | Trigger Bank Alarm | 触发银行警报 |
| reset_bank_alarm | Reset Bank Alarm | 重置银行警报 |
| toggle_jukebox | Toggle Jukebox | 切换点唱机 |
| order_drink | Order Drink | 吧台点酒 |
| sit_booth | Sit in Booth | 卡座坐下 |
| check_newsstand | Corner Newsstand (Custom) | 街角报摊（自定义） |

13 built-in actions and one registered at startup. Teller actions share a counter, and alarm actions share a pedestal. 13 个内置动作加 1 个运行时示例，柜台与警报柱各自共用接近点。

## Receipts · 事件回执

`observeRoomInteractions({ rooms, world, submit, signal })` watches synchronous room actions. A successful interaction without its own event publishes e.g. `{ type: 'buy_coffee', position: { x, y, z }, sourceChannel: 'action' }`. Abort the signal to unsubscribe.

观察器包住 rooms.interact，成功后补发回执。若动作已经发布同类事件，会跳过重复发布。调用 abort 即可恢复原方法。

## Markerless Seat & Affordance Detection · 无标记座椅与交互点检测

For unlabeled scenes without hand-authored approach points, use [`client/world/affordance-detector.js`](../client/world/affordance-detector.js) (`createAffordanceDetector`, `solveSeatAnchor`, `solveApproachPoints`) and [`client/npc/actions/seat-solver.js`](../client/npc/actions/seat-solver.js). Full guide: [`docs/affordance-detector.md`](affordance-detector.md).

对于没有手动标注接近点的通用 3D 场景，可直接使用 [`client/world/affordance-detector.js`](../client/world/affordance-detector.js) 与 [`client/npc/actions/seat-solver.js`](../client/npc/actions/seat-solver.js) 自动求解座椅平面、朝向与靠近锚点，详见 [`docs/affordance-detector.md`](affordance-detector.md)。
