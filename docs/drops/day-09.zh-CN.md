[← 返回首页](../../README.zh-CN.md) · [English](day-09.md) · **简体中文** · [← 上一天 Day 8](day-08.zh-CN.md)

---

# Day 9（`v0.3.9` · M3）— World Studio v2、四城强拉差造城器与 9 间可走入 MIT 精品真店

[在线打开 World Studio](https://zeshentian.github.io/freeblock/?mode=studio&lang=zh) · [Day 9 分支](https://github.com/ZeshenTian/freeblock/tree/day9) · [造城与手工资产接入指南](../WORLD-GENERATOR.md) · [资产与许可清单](../../ASSETS.md) · [AI Skill](../../skills/vibe-world-generator/SKILL.md) · [MIT 开源许可](../../LICENSE)

<p align="center">
  <img src="../media/day9-studio-v2.jpg" alt="FreeBlock Day 9 — World Studio v2 2x2 零滚动侧栏、2D 街区槽位图与纽约黄昏实机" width="100%" />
</p>

<p align="center">
  <img src="../media/day9-shops-contact-sheet.jpg" alt="FreeBlock Day 9 — 全新 6 间 Blender 原创 MIT 可走入真店：Corner Cafe、Ramen Shop、Retro Arcade、24h Laundromat、Barber Shop、Antique Shop" width="100%" />
</p>

## Day 9 核心亮点

1. **World Studio v2：四城强视觉拉差、4 档路网规模、时间×天气正交解耦。**
   - **四套一眼可辨的城市主题**：**纽约**（暖红砖褐石、外挂黑色防火梯、屋顶木水塔、深绿高架桥与黄色出租车）、**涩谷**（冷银铝板与玻璃幕墙、109 角楼双翼巨屏、多层彩色竖排霓虹刀旗与斜向全向斑马线）、**滨海**（棕榈步道与伸海木栈桥）与**唐人街**（双层牌楼、跨街红灯笼与骑楼）。切换城市仅换皮肤，完整保留当前种子、规模、时间、天气与店铺配置。
   - **4 档路网规模**：`单街·3`、`十字·4`、`2×2·6`（环道中心公园）与 `3×3·9`（多街区城镇），精确承载 `3 / 4 / 6 / 9` 间可走入店铺并自动拉高鸟瞰视角。
   - **时间 × 天气正交 12 种组合**：`白天 / 黄昏 / 夜晚` 与 `晴 / 阴雾 / 雨 / 雪` 两排独立切换（含动态积雪泛白与切晴无损复原）。
2. **9 间可走入 MIT 精品真店（新增 6 间 Blender 博物馆级手工店 + 3 间经典店）。**
   - 四大城市自带主题化店铺默认配对，且可在建造态通过 **2D 街区位图** 与 **3D 店面边框/悬浮牌** 双向点选一键换店，或直接拖入 `≤4 MB` 自制 `.glb`：
     - **Corner Cafe 街角咖啡馆**（`mod_corner_cafe.glb`，2.31 MB）— 浓缩咖啡机、糕点柜、人字拼木地板，`[F]` 触发蒸汽萃取音效与动画
     - **Ramen Shop 深夜拉面馆**（`mod_ramen_shop.glb`，1.88 MB）— 开放式煮面吧台、木格卡座、纸灯笼，`[F]` 触发门铃与汤锅沸腾效果
     - **Retro Arcade 复古游戏厅**（`mod_retro_arcade.glb`，2.31 MB）— 满排 CRT 街机柜、中央对坐岛台、墙面霓虹，`[F]` 触发 8-bit 投币音效
     - **24h Laundromat 通宵洗衣房**（`mod_laundromat.glb`，1.98 MB）— 双层滚筒洗衣机墙、叠衣台、洗涤剂贩卖机，`[F]` 触发滚筒旋转
     - **Barber Shop 复古理发店**（`mod_barber_shop.glb`，1.92 MB）— 镀铬理发椅、拱形大镜、护发品木柜，`[F]` 触发理发转灯与推剪声
     - **Antique Shop 红木古董店**（`mod_antique_shop.glb`，2.67 MB）— 黄铜留声机、红木多宝阁、落地座钟，`[F]` 触发报时钟声与留声机
     - 外加 3 间 Mercer 经典店（**24/7 Store**、**Bank Lobby**、**Afterglow Bar**）与兜底 **Procedural Shop**。
   - 全部 6 间店的 Blender 建模脚本（`tools/shop-craft/`）、GLB 质检工具（`audit_glb.py`）与参考图集（`refs/`）一并按 MIT 协议开源。
3. **造完即玩：进店逛逛、按 `[F]` 互动、开跑车穿街、一键航拍。**
   - 点击 **游玩** 立刻落地街区：`WASD` 直接走进任意一间开放门洞的店铺，按 `F` 触发每家店专属声光互动或坐上长椅；按 `E` 驾驶深红跑车穿行在双向让行车流中（`Space` 刹车、`L` 大灯、`H` 双音鸣笛）；步行时按 `G` 开启自由航拍。

<p align="center">
  <img src="../media/day9-contact-sheet.jpg" alt="FreeBlock Day 9 实机组图，包含四套街景、不同种子的路网、店铺室内与驾驶" width="100%" />
</p>

## 脱离 Studio 单独生成一座城

在仓库根目录执行 `npm ci` 后运行下面的示例。它会校验蓝图分享链接能否往返还原，并打印地标、道路节点数和房间槽位。将 `town.root` 加入 Three.js 场景即可渲染程序化街区。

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

- **蓝图作为唯一真源。** `world.blueprint.v1` / `v2` 记录种子、规模、城市主题、正交 `timeOfDay` + `weatherKind` 与各店铺槽位绑定，支持导入自动修复与旧版 `#bp=` 分享链接无损兼容。
- **双目录 + 开源 Blender 造店管线。** 把自制 `.glb` 注册进 [public/worlds/room-catalog.json](../../public/worlds/room-catalog.json) 即可在任意槽位复用，把精调整城写进 [public/worlds/scene-presets.json](../../public/worlds/scene-presets.json) 即可一键切换；6 间精品店的完整建模源码在 [`tools/shop-craft/`](../../tools/shop-craft/)。[接入指南](../WORLD-GENERATOR.md) · [资产清单](../../ASSETS.md)
- **纯浏览器本地运行，零 API Key。** Studio 使用 AgX 色调映射、实时软阴影与程序化天空反射（Apple M4 Metal 实测 3×3 全镇绘制调用 `112–124`），运行 `npm run build:pages` 即可打包成纯静态站点部署至 GitHub Pages。

## 快速体验 Day 9

免安装直接在线试玩：**[https://zeshentian.github.io/freeblock/?mode=studio&lang=zh](https://zeshentian.github.io/freeblock/?mode=studio&lang=zh)**

或使用 Node.js 22.13+ 本地启动：

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

打开 [http://localhost:4173/?mode=studio&lang=zh](http://localhost:4173/?mode=studio&lang=zh)（或终端显示的本地地址）。

| 想试什么 | 地址参数或操作 |
| --- | --- |
| World Studio v2 | `?mode=studio&lang=zh`（加 `&hud=0` 隐藏界面便于录屏） |
| 自定义街区 | `?mode=studio&seed=42&scale=district_2x2&theme=tokyo_shibuya_rain&time=night&weather=rain` |
| 四档规模 | `single_street`（3 店）、`crossroads`（4 店）、`district_2x2`（6 店）、`town_3x3`（9 店） |
| 正交时间 × 天气 | `time`：`day` / `dusk` / `night` × `weather`：`clear` / `cloudy` / `rain` / `snow` |
| 步行与进店 `[F]` 互动 | 点 **游玩** 后点击画布环顾，`WASD` 走进任意店铺，`F` 触发店铺专属声光效果或坐下，`Esc` 释放鼠标。 |
| 驾驶或航拍 | `E` 上下车（`WASD`、`Space` 刹车、`L` 大灯、`H` 鸣笛）；步行时 `G` 切自由航拍（`Space` 上升、`Shift` 下降）。 |
| 换店与分享 | 在侧栏展开 **房间**，点击 2D 位图或 3D 店面边框，在 9 间 MIT 真店间秒切或上传 `≤4 MB .glb`；点 **导出** 保存蓝图 JSON 与 `#bp=` 链接。 |
| 体验往期工作台 | `?mode=play`、`?mode=walk`、`?mode=autonav`、`?mode=lighting`、`?mode=slots` 或 `?mode=inspector` |

静态部署时运行 `npm run build:pages`，将生成的 `dist-pages/` 目录直接发布即可。
