[← 返回首页](../../README.zh-CN.md) · [English](day-09.md) · **简体中文** · [← 上一天 Day 8](day-08.zh-CN.md)

---

# Day 9（`v0.3.9` · M3）— 一键造城，进店逛逛，开车上街

[Day 9 分支](https://github.com/ZeshenTian/freeblock/tree/day9) · [造城与手工资产接入指南](../WORLD-GENERATOR.md) · [AI Skill](../../skills/vibe-world-generator/SKILL.md) · [MIT 开源许可](../../LICENSE)

<p align="center">
  <img src="../media/day9-cover-16x9.jpg" alt="FreeBlock Day 9 的 World Studio 生成街区实机画面" width="100%" />
</p>

<p align="center">
  <img src="../media/day9-contact-sheet.jpg" alt="FreeBlock Day 9 实机组图，包含四套街景、不同种子的路网、店铺室内与驾驶" width="100%" />
</p>

## Day 9 核心亮点

1. **换个种子，城就换个走法。** 有主街带支巷，有斜穿大路口，也有几块地连成一座公园、外面绕一圈车道。市中心楼更高，往外逐渐降下来。同一份蓝图可以生成同一座城。
2. **四套皮肤各有一处值得去的地方。** 纽约能躲进钢铁高架桥下避雨，涩谷能沿斜向斑马线走到路口巨幕前。滨海长廊有棕榈树和伸进海里的木栈桥。唐人街有双层牌楼、跨街红灯笼和骑楼。六套光影能在同一个街区切换晴日、金色午后、湿路黄昏、雨夜、霓虹和暴雪。
3. **默认就有三家能走进去的真店。** 街边自动装上 Mercer 的便利店、银行大厅和余晖酒吧。可以从房间库换一家，也可以拖进不超过 4 MB 的自包含烘焙 GLB。适配器会裁切进门通道并扫描座位。模型加载失败时，店内仍有玻璃橱窗、吊灯、货架、柜台和卡座。
4. **上红跑车，把刚造的城开一遍。** Day 7 的转向、刹车、大灯和双音鸣笛进了 Studio。街车在路口让行，附近行人会回应喇叭。下车走到长椅、店门、银行或酒吧旁，按 `F` 就能坐下、按门铃、触发警报或播放爵士乐。

## 脱离 Studio 单独生成一座城

在仓库根目录执行 `npm ci` 后运行下面的示例。它会校验蓝图分享链接能否往返还原，并打印地标、道路节点数和房间槽位。将 `town.root` 加入 Three.js 场景即可渲染程序化街区。Studio 在此基础上加载真店、车流、光影和操控。

```bash
node --input-type=module <<'NODE'
import assert from 'node:assert/strict';
import { generateTown } from './client/world/town-generator.js';
import {
  decodeBlueprintFromHash,
  encodeBlueprintToHash,
  validateAndRepairBlueprint,
} from './client/world/world-blueprint.js';

const { blueprint } = validateAndRepairBlueprint({
  meta: { seed: 42 },
  scale: 'district_2x2',
  theme: 'tokyo_shibuya_rain',
  archetype: 'scramble_cross',
});
const town = generateTown(blueprint);
try {
  assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(blueprint)), blueprint);
  console.log({
    landmark: town.landmarks[0].id,
    roads: town.roadGraph.nodes.length,
    rooms: town.roomSlots.map(({ id }) => id),
  });
} finally {
  town.dispose();
}
NODE
```

## 技术原理速览

- **蓝图记录可复现的城市。** `world.blueprint.v1` 记录种子、布局和槽位，能修复导入数据，也能读旧版分享链接。生成器输出合批后的场景、车流路网、行走面、遮雨范围和交互点。
- **手工房间与手工整城各有一个目录。** 想复用自己做的店铺，把 GLB 注册到房间目录，再选个槽位放进去。想把一整座精调过的城交给其他人体验，把蓝图和首屏镜头加进场景预设即可。[房间目录](../../public/worlds/room-catalog.json) · [场景预设](../../public/worlds/scene-presets.json) · [接入指南](../WORLD-GENERATOR.md)
- **渲染和玩法都在浏览器里跑。** Studio 使用 AgX、实时软阴影和程序化天空反射。在 Apple M4 Metal 的 3×3 鸟瞰测试中，纽约、涩谷、滨海、唐人街分别为 116、116、123、117 次绘制调用。烘焙房间使用合成 GLB 样本验收。静态包自带仓库素材，无需后端或 API Key。

## 快速体验 Day 9

[FreeBlock 公开试玩](https://zeshentian.github.io/freeblock/?mode=play) 由 `main` 部署。新版 World Studio 在 `day9` 分支，使用 Node.js 22.13 或以上版本本地运行。

```bash
git clone --branch day9 https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

[打开本地 World Studio](http://localhost:4173/?mode=studio&lang=zh)，也可使用终端显示的地址。

| 想试什么 | 地址参数或操作 |
| --- | --- |
| 切五套精选场景 | `?mode=studio&preset=shibuya_scramble_rain`。另有 `ny_overpass_dusk`、`coastal_boardwalk_sun`、`chinatown_arch_neon` 和 `mercer_flagship_classic`。 |
| 自己造个街区 | `?mode=studio&seed=42&scale=district_2x2&theme=tokyo_shibuya_rain&weather=night_rain`。拖动画布旋转视角，滚轮缩放。 |
| 四种规模 | `single_street` 单街、`crossroads` 路口、`district_2x2` 街区、`town_3x3` 小镇 |
| 六套天气 | `day_clear`、`golden_afternoon`、`dusk_wet`、`night_rain`、`neon_blaze`、`snow_blizzard` |
| 步行与互动 | 点 **游玩**，再点击画布后用鼠标环顾。按 `WASD` 步行、`F` 和附近物件互动、`Esc` 释放鼠标。 |
| 驾驶或航拍 | `E` 上下车，`WASD` 开车，`Space` 刹车，`L` 开关大灯，`H` 鸣笛。步行时按 `G` 进入或退出航拍，空格上升，左 `Shift` 下降。 |
| 导出与分享 | **导出** 保存蓝图 JSON。将 `#bp=<编码后的蓝图>` 加到地址末尾即可分享。用 `&lang=zh` 切中文，`&hud=0` 隐藏工具条。 |
| 体验之前的工作台 | `?mode=play`、`?mode=walk`、`?mode=autonav`、`?mode=lighting`、`?mode=slots` 或 `?mode=inspector` |

静态部署时运行 `npm run build:pages`，将生成的 `dist-pages/` 作为网站目录发布。
