---
name: vibe-world-generator
description: 使用 FreeBlock v0.3.9 从种子或蓝图生成可步行、可驾驶的街区，接入自制 GLB 房间或整城预设，并验证导出与分享。
---

# FreeBlock 世界工作台

## 生成街区

1. 运行 `npm run dev`，打开 `?mode=studio&lang=zh`。从五套精选场景起步，或选规模、皮肤、天气和种子。复现时保存完整 `world.blueprint.v1`。用 `preset` 入口时一并记下预设 ID。
2. 要从代码调用时，先用 `client/world/world-blueprint.js` 的 `validateAndRepairBlueprint(raw)` 补齐数据，检查 `warnings`，再用 `client/world/town-generator.js` 的 `generateTown(blueprint)` 取得 Three.js 根节点、路网、店铺槽位和互动点。需要保存短链接时，用 `encodeBlueprintToHash` 生成 `?mode=studio#bp=<编码>`，并用 `decodeBlueprintFromHash` 做往返核对。
3. 用键盘验证街区。走进并退出每个本次变动的房间，靠近车辆按 `E` 上车驶过路口，用 `L`、`H` 检查大灯和鸣笛。涉及街边互动时，用 `F` 验证长椅与店门反馈。

## 接入资产

- 试装用 **上传 .glb**。自制房间用自包含的 `baked_room`，最大 4,000,000 字节。以米为单位，导出后本地 `+Z` 朝街面，连续地面和门洞留有步行净空。
- 要持久保存，在 `public/worlds/assets/` 下放模型文件，向 `public/worlds/room-catalog.json` 的数组追加独立 ID 的条目。浏览器资源 URL 使用 `./worlds/...`。已有 ID 要改时编辑原条目。需要切回程序化店面时，从房间库选 `procedural_shop`。
- 手工布局可用 **导出** 获取完整蓝图，编辑瓦片和槽位后向 `public/worlds/scene-presets.json` 的数组追加完整条目。整城条目包含双语名称、蓝图和 `heroCamera`，房间绑定写在蓝图的 `roomSlots`。已上传模型的 `blob:` URL 随页面回收，跨设备分享使用静态资源 URL。

完整字段、目录条目和可运行示例见 [世界工作台指南](../../docs/WORLD-GENERATOR.md)。

## 验证

执行 `npm run build && npm run build:pages && node --test scripts/test-town-*.mjs`。在 `/freeblock/` 子路径预览 `dist-pages/`，确认新增目录条目可选、JSON 和 GLB 返回 200、房间能实际走入。重新打开导出的蓝图或分享链接，核对场景与房间绑定能复现。
