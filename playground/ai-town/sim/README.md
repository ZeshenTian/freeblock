# playground/ai-town/sim · 十人自主模拟与经济引擎（P0–P6）

FreeBlock 2.0 的纯逻辑、步行、干预追因、六维评分与双式账本经济模块，不依赖浏览器、Three.js 或全局变量，可在浏览器 ESM 与纯 Node 环境中直接运行。

## 导出接口

### `playground/ai-town/sim/index.js`

```js
import { createSimulation, english } from './index.js';

const town = createSimulation({ seed: 23, capacity: 2 }); // 或传入 { save } 恢复完整在途存档
town.advance(1 / 60);        // 按模拟秒推进（内部固定 30Hz 步长，不自动跨天）
const frame = town.snapshot(); // 返回深拷贝只读快照
town.finishDay();            // 以相同固定步长推进至当天收盘（22:00）
const json = town.save();    // 导出 JSON 安全、版本化完整存档（含在途路线、计时与账本状态）
town.nextDay();              // 仅在 ended === true 时开新日（返回 true/false）
town.intervene({ kind, value, id, target, shop, traits }); // 执行干预或重大选择（返回 true/false）
```

### `playground/ai-town/sim/english.js`

```js
import { english } from './english.js';

const enFrame = english(frame); // 纯函数，返回完整英文版 frame（不修改原对象）
```

### `intervene` 参数说明

- `wage`: `{ kind: 'wage', shop: 'bakery'|'books'|'dock', value: 1..40 }` — 改薪下轮招聘生效，不追溯已接班；外部订单报价固定为初始日薪 + 2。
- `capacity`: `{ kind: 'capacity', value: 1|2 }` — 调整全镇每店岗位数，下轮招聘生效。
- `grant`: `{ kind: 'grant', id, value: 1..50 }` — 从镇库 `treasury` 拨款给居民（仅未收盘且资金充足时生效）。
- `social`: `{ kind: 'social', id, value: 1..5 }` — 调整社交倾向并同步 `traits.extraversion`，下次决策读取。
- `profile`: `{ kind: 'profile', id, traits: { extraversion, ambition, risk, altruism, thrift, duty } }` — 更新六维性格（1..5 整数）并同步 `social`。
- `trust`: `{ kind: 'trust', id, target, value: -5..5 }` — 调整 `id` 对 `target` 的单向信任。
- `price`: `{ kind: 'price', value: 2..10 }` — 调整早餐价格。
- `tax`: `{ kind: 'tax', value: 0..50 }` — 调整工资税率（%），由镇库征收。
- `subsidy`: `{ kind: 'subsidy', value: 0..5 }` — 调整每日每人补贴（由镇库实付，不足即停发，不印钱）。
- `quit`: `{ kind: 'quit', id, shop? }` — 辞去当前岗位/班次并重规划。
- `start`: `{ kind: 'start', id, shop? }` — 创业（需未退休、未创业、资金 ≥ 15 元，扣 15 元给镇外并记录私有记忆）。
- `move`: `{ kind: 'move', id, target?, shop? }` — 搬家（需资金 ≥ 5 元，扣 5 元给镇外并更新住处）。
- `bond`: `{ kind: 'bond', id, target }` — 结为亲密伙伴（需双方未结伴且互信 ≥ 0，否则拒绝；成功后双方互信 +2，次日起可触发家用互助）。

### `frame` 结构

- 顶层：`{ day, time, ended, capacity, shops, treasury, price, tax, subsidy, people, events }`
  - `shops`：按 `bakery` / `books` / `dock` 索引，各 `{ cash, name, wage, stock, orders }`
  - `people`：10 位居民数组，每项 `{ id, name, age, cash, energy, x, z, yaw, moving, action, why, goal, place, social, trust, memories, traits, job }`
  - `events`：全量事件流，保留 `id, day, kind, who, text, cause, time` 以及可选 `amount, before, after, policyCause`

## 模块组成

- `data.js`：十位居民档案、六维初始性格、经济默认值、地点与三店班次定义。
- `map.js`：河岸边界、花桥通道与 A* 寻路（由 `scene` 维护）。
- `mover.js`：真实位置步行、转向平滑、避让绕行与在途状态序列化/恢复。
- `decision.js`：严格隔离的个人视角构建与六维性格 + 私有记忆 + 信任决策评分。
- `engine.js`：自主模拟、干预与重大选择执行、双式账本（居民/店铺/家用/镇库/镇外客商）与跨日推进。
- `experiments.js`：全账本守恒审计与工资、物价、税补三类单变量对照实验及反例记录。
- `english.js`：纯函数英文化转换（覆盖全部事件、私有记忆、12 个新店室内点位与花桥赴约文本）。
- `index.js`：固定 30Hz 步长封装、版本化存档校验与对外接口。
- `sim.test.mjs`：纯 Node 自动化测试套件。

## 验证命令

```bash
node --test playground/ai-town/sim/sim.test.mjs
```
