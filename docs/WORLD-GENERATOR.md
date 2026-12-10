# Day 9 · FreeBlock 世界工作台（v0.3.9）

选规模、皮肤和种子，就能生成一座可步行、可开车的街区。可以从四个主题场景或 Mercer 原版街区起步，再把自己的房间和整城布局加入预设。工作台使用本站的 GLB 资源，无需服务器 API 或 API Key。

## 快速开始

在仓库根目录运行以下命令。

```bash
npm ci
npm run dev
```

打开终端给出的地址，默认端口为 `4173`。下列查询参数可以接在本地地址或 Pages 的 `/freeblock/` 页面后。

| 入口 | 效果 |
| --- | --- |
| `?mode=studio&lang=zh` | 进入中文工作台 |
| `?mode=studio&preset=ny_overpass_dusk` | 纽约高架黄昏 |
| `?mode=studio&preset=shibuya_scramble_rain` | 涩谷全向雨夜 |
| `?mode=studio&preset=coastal_boardwalk_sun` | 阳光滨海栈桥 |
| `?mode=studio&preset=chinatown_arch_neon` | 赛博唐人街牌楼 |
| `?mode=studio&preset=mercer_flagship_classic` | Mercer 原版街区 |
| `?mode=studio&seed=73&scale=district_2x2&theme=tokyo_shibuya_rain&weather=night_rain` | 用自选参数生成 |

建造时拖动画布旋转视角，滚轮拉近或拉远。点 **游玩** 进入街面。点画布后用鼠标环顾、`WASD` 行走，靠近红车按 `E` 上下车，驾驶时用 `WASD` 控制、空格刹车、`L` 切换大灯、`H` 鸣笛。看到 `[F]` 提示可以坐长椅、拨动银行警报、播放酒吧爵士乐或按便利店门铃。按 `G` 进入或退出幽灵航拍，空格上升，左 Shift 下降。Esc 释放鼠标。

## 蓝图、路网与主题

`world.blueprint.v1` 是 JSON 数据。只给种子、规模和皮肤即可生成。也可直接编辑导出的完整网格和房间槽。

| 字段 | 用法 |
| --- | --- |
| `schema` | 固定为 `world.blueprint.v1` |
| `meta` | `seed` 为 0 至 4294967295 的整数，`name` 可选 |
| `baseLayout` | `generated` 生成街区，`mercer_flagship` 使用 Mercer 原版街景 |
| `scale` | `single_street`、`crossroads` 对应 3×3 瓦片，`district_2x2` 对应 5×5，`town_3x3` 对应 7×7 |
| `theme` | 选择下表中的四种皮肤之一 |
| `weatherPreset` | 六种工作台天气为 `day_clear`、`golden_afternoon`、`dusk_wet`、`night_rain`、`neon_blaze`、`snow_blizzard` |
| `archetype`、`presetId` | `archetype` 默认 `auto`。加载目录时绑定 `presetId`，用于找回工作台的鸟瞰机位 |
| `grid` | `width`、`height`、`tiles`，滨海布局可指定 `coastSide: "south"` 或 `"east"` |
| `roomSlots` | 元素为 `{ id, profile, url }`。生成街区的 `id` 对应店铺瓦片的 `slotId` |
| `props`、`zones` | 道具和旧版兼容的区块数据。道具和区块使用世界坐标，区块可携带 `actions` 供接入方读取 |
| `spawns` | `trafficCount` 控制车流数量，`player` 可指定玩家位置，`autonomousNpcs` 可存放最多三条 NPC 蓝图记录 |

每格 16 米。格子 `x`、`z` 从零开始，`+x` 是东、`+z` 是南，网格中心对应世界原点。瓦片类型为 `road_straight`、`road_cross`、`road_t`、`road_corner`、`plaza`、`lot_shop` 和 `lot_building`。店铺瓦片的 `rotation` 以 90° 为一档，`0 / 1 / 2 / 3` 对应北、东、南、西，门面朝向相邻道路。道路的形状与旋转由邻接关系重算，可用 `roadWidth` 指定 6 至 9.2 米的路宽。

`auto` 按种子、规模和皮肤选布局。手动指定原型时，同一组输入会生成同一张路网。

| `archetype` | 路网 |
| --- | --- |
| `boulevard` | 一条主干道，配支巷、小广场或 L/T 型错位街块 |
| `scramble_cross` | 加宽的中心交叉口，配街角广场或支路 |
| `loop_park` | 5×5 或 7×7 瓦片网格内的环路，围起一座 2×1 或 2×2 的连续公园 |
| `coastal_strip` | 一面留给海岸，沿岸主路与一条通向内陆的支路相接 |
| `archway_market` | 主轴街道通向街口牌楼，配侧街和沿街店面 |

| `theme` | 街景地标 |
| --- | --- |
| `ny_neon_dusk` | 钢铁高架桥跨越主路，桥底可避雨 |
| `tokyo_shibuya_rain` | 全向斑马线、转角 LED 巨幕和双层垂直霓虹招牌 |
| `sunlit_coastal` | 海滨木长廊、伸入海面的栈桥码头、棕榈和阳伞 |
| `neon_chinatown` | 红金双层牌楼、骑楼和跨街红灯笼 |

`validateAndRepairBlueprint(raw)` 返回 `{ blueprint, warnings }`。它会补齐缺失字段、依据选定规模修复网格、重接断开的道路并修复重复槽位 ID。写全 `grid.tiles` 才能锁住每块地的位置。只写部分瓦片时，其他格子从同种子布局补齐。重新抽种子或切换布局前，可先导出当前手工蓝图。

### 不开界面也能生成

在仓库根目录运行这段命令。它会输出短链接，以及道路数量、店铺槽位和可用于互动的街景数据。

```bash
node --input-type=module <<'JS'
import {
  validateAndRepairBlueprint,
  encodeBlueprintToHash,
  decodeBlueprintFromHash,
} from './client/world/world-blueprint.js';
import { generateTown } from './client/world/town-generator.js';
import { createRoadTrafficGraph } from './client/world/road-traffic-graph.js';

const { blueprint, warnings } = validateAndRepairBlueprint({
  meta: { seed: 73 },
  scale: 'district_2x2',
  theme: 'tokyo_shibuya_rain',
  archetype: 'scramble_cross',
});
const hash = encodeBlueprintToHash(blueprint);
const town = generateTown(decodeBlueprintFromHash(hash));
const traffic = createRoadTrafficGraph(town.roadGraph, { count: 6 });
try {
  town.root.add(traffic.root);
  traffic.step(1 / 30, null, []);
  console.log({
    urlSuffix: '?mode=studio#bp=' + hash,
    warnings,
    roadNodes: town.roadGraph.nodes.length,
    roomSlots: town.roomSlots.map(slot => slot.id),
    interactions: town.interactables.map(item => item.type),
  });
} finally {
  traffic.dispose();
  town.dispose();
}
JS
```

把输出的 `urlSuffix` 接到工作台地址即可重开蓝图。新版仍可读取用旧布局规则压缩的 `#bp=` 分享链接。若要在自己的 Three.js 渲染循环中使用，添加 `town.root` 到场景，每帧用秒调用 `traffic.step`。需要实际 GLB、Rapier 碰撞、步行查询和驾驶时，复用工作台的浏览器装配入口 `compileTown(blueprint, warn, options)`。 [街区生成源码](../client/world/town-generator.js) · [工作台装配源码](../src/studio-world.js)

## 接入你手动制作的场景与 `.glb` 房间

### 1. 导出可走入的房间

1. 在 Blender 里准备实际尺度的地面、墙、门洞和室内家具。让门面沿导出后 glTF 的本地 `+Z`，房间向 `-Z` 延伸。地面放在 `Y=0` 附近，门洞尽量靠门面中线，门口留出转身和穿行空间。
2. 从 Blender 或 image2room 导出自包含的二进制 `.glb`。把烘焙光照和纹理随模型放进文件，`baked_room` 总文件大小至多 4,000,000 字节。
3. 把文件放到 `public/worlds/assets/custom/corner-cafe.glb`。浏览器路径写作 `./worlds/assets/custom/corner-cafe.glb`，从站点页面解析即可支持 `/freeblock/` 子路径。

适配器按槽宽和深度缩放模型、对齐地面及门面、清理入口附近的墙片，并扫描实际地面、障碍与座椅。装入后从街面走进走出，检查门槛和店内通道。保留门洞、连续地面和可辨识的座位模型能让扫描结果更稳定。 [房间适配源码](../client/world/room-slot-adapter.js)

### 2. 新增房间库条目

在房间库 JSON 的数组末尾追加下面这一项。原有四项可继续使用。同一个 ID 若要修改，直接编辑已有对象。在同一个数组重复写入时，加载器保留最先读到的有效条目。 [房间库 JSON](../public/worlds/room-catalog.json)

```json
{
  "id": "corner_cafe",
  "label": { "en": "Corner Café", "zh": "转角咖啡店" },
  "profile": "baked_room",
  "url": "./worlds/assets/custom/corner-cafe.glb",
  "defaultSlot": "slot_convenience_store",
  "footprintHint": { "width": 6.5, "depth": 5.2 },
  "description": { "en": "A hand-built café with baked lighting and window seats.", "zh": "带烘焙光照和窗边座位的手工咖啡店。" }
}
```

`footprintHint` 用米记录资产尺寸，实际摆放按所选槽位和 GLB 边界计算。`defaultSlot` 可填建议槽位或 `null`，在工作台仍可另选槽位。`mercer_shop` 用于仓库内的 Mercer 真店，`baked_room` 用于自制 GLB，`procedural` 使用生成店铺，这时把目录的 `url` 填成 `null`。全部目录 ID 从字母或数字开头，后续可以用字母、数字、下划线和连字符，最长 90 字符。

| 内置房间 ID | 预设用途 |
| --- | --- |
| `mercer_convenience_store` | 真便利店，默认 `slot_convenience_store` |
| `mercer_bank_lobby` | 真银行，默认 `slot_bank_lobby` |
| `mercer_afterglow_bar` | 真酒吧，默认 `slot_afterglow_bar` |
| `procedural_shop` | 可替换任一槽位的程序化店铺 |

刷新工作台，选择目标槽位，再从 **房间库** 选择 **转角咖啡店**。在控制台复现同一操作可用 `await window.__freeblockDebug.attachCatalogRoom('slot_convenience_store', 'corner_cafe')`。把第二个参数换成 `'procedural_shop'` 切回程序化店铺。

### 3. 把整城存为场景预设

在整城场景目录的数组末尾追加下面这一项。它把道路放在中间一列，三家店放在西侧朝东，东侧留相邻广场。也可把工作台导出的整份 JSON 放进 `blueprint`。目录加载时会把条目的 `id` 写入蓝图的 `presetId`，然后按 `heroCamera` 设置建造视角。相机 `position` 和 `target` 都用世界坐标 `[x, y, z]`。 [整城预设 JSON](../public/worlds/scene-presets.json)

```json
{
  "id": "corner_cafe_evening",
  "label": { "en": "Corner Café at Dusk", "zh": "转角咖啡店的黄昏" },
  "blueprint": {
    "schema": "world.blueprint.v1",
    "meta": { "seed": 42, "name": "转角咖啡店的黄昏" },
    "baseLayout": "generated",
    "scale": "single_street",
    "theme": "ny_neon_dusk",
    "archetype": "boulevard",
    "weatherPreset": "dusk_wet",
    "grid": {
      "width": 3,
      "height": 3,
      "tiles": [
        { "x": 0, "z": 0, "type": "lot_shop", "rotation": 1, "slotId": "slot_bank_lobby" },
        { "x": 1, "z": 0, "type": "road_straight", "roadWidth": 8.6 },
        { "x": 2, "z": 0, "type": "lot_building" },
        { "x": 0, "z": 1, "type": "lot_shop", "rotation": 1, "slotId": "slot_convenience_store" },
        { "x": 1, "z": 1, "type": "road_straight", "roadWidth": 8.6 },
        { "x": 2, "z": 1, "type": "plaza" },
        { "x": 0, "z": 2, "type": "lot_shop", "rotation": 1, "slotId": "slot_afterglow_bar" },
        { "x": 1, "z": 2, "type": "road_straight", "roadWidth": 8.6 },
        { "x": 2, "z": 2, "type": "plaza" }
      ]
    },
    "roomSlots": [
      {
        "id": "slot_convenience_store",
        "profile": "baked_room",
        "url": "./worlds/assets/custom/corner-cafe.glb"
      }
    ],
    "spawns": { "trafficCount": 6 }
  },
  "heroCamera": { "position": [14, 8, 20], "target": [-6, 2.5, 0] }
}
```

房间槽绑定读取的是 `id`、`profile` 和 `url`。上例只覆盖便利店槽，银行和酒吧继续使用各自的默认真店。一座城可以用同一个房间库条目多次，但每个 `lot_shop` 的 `slotId` 应唯一。

保存后刷新，打开 `?mode=studio&preset=corner_cafe_evening&lang=zh`。也可先运行 `await window.__freeblockDebug.applyScenePreset('corner_cafe_evening')`，再用 `window.__freeblockDebug.getStudioState().loadedRooms` 检查槽位和门口坐标。

### 4. 导出与验证分享

**上传 .glb** 适合当场试装。它创建的 `blob:` URL 生命周期跟当前页面绑定，替换房间或关闭页面时回收。**导出** 会保存 `world.blueprint.json`，其中记录的是房间 URL。跨设备分享时，把原 GLB 放进静态资源目录，给槽位写入可访问的相对 URL，再导出或重新编码分享链接。

要从导出的 JSON 恢复同一座城，把文件放到仓库根目录，再运行下面这段命令生成分享片段。

```bash
node --input-type=module <<'JS'
import { readFile } from 'node:fs/promises';
import { encodeBlueprintToHash } from './client/world/world-blueprint.js';

const saved = JSON.parse(await readFile('world.blueprint.json', 'utf8'));
console.log('?mode=studio#bp=' + encodeBlueprintToHash(saved));
JS
```

在仓库根目录执行以下命令来构建和自测。

```bash
npm run build
npm run build:pages
node --test scripts/test-town-*.mjs
```

将 `dist-pages/` 挂载在与部署一致的 `/freeblock/` 子路径，打开 `/freeblock/?mode=studio&lang=zh`。在浏览器 Network 面板查看 `/freeblock/worlds/room-catalog.json`、`/freeblock/worlds/scene-presets.json` 及相应 GLB 均返回 200。用自制资产时，再走一次新房间的进出路径，并重开分享链接确认模型可加载。目录接口 `loadWorldCatalog()` 同时支持 Node 读取本地 JSON 和浏览器获取站点文件。加载器缓存校验后的目录，读取失败时回退到随构建打包的条目。 [目录加载源码](../client/world/world-catalog.js)
