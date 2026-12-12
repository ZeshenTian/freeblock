---
name: world-studio
description: Create and edit a seeded World Studio blueprint using canvas tools or the local live API.
---

1. 从仓库根目录运行 `npm ci && npm run dev`，打开终端显示的地址。读取 `GET /api/world-blueprint`，记下 revision、主题、规模和已挂载店铺。
2. 将一次意图编成一组操作。在画布上改地块用格子坐标，放路灯或划警戒区用世界坐标。按门口实际位置设区。
3. 通过画布工具或 `POST /api/world-patch` 提交。API 请求携带 expectedRevision；遇到 409 时重新读取蓝图后再决定是否重试。订阅 `GET /api/world-events` 可看到同一修订，也可替换 `public/worlds/live-blueprint.json` 触发文件热同步。
4. 核对 warnings、修订号和蓝图。撤销后比较前一份快照，再重做。切换游玩，实走进店，检查 F 互动、雷达与市民。导出 JSON 或用 `worldStudio.toShareUrl()` 留下可复现的布局。

[编辑协议与样例](../../docs/VIBE-WORLD-STUDIO.md) · [种子和槽位](../../docs/WORLD-GENERATOR.md)

店面样式使用 `node tools/shop-craft/check-shop-style.mjs` 检查真实 GLB 的保护材质与尺寸。联动只接受已挂载的内置门店。按指南在 3×3 规模进店试玩洗衣房到街机厅、古董店到酒吧两条路线。静音时看灯和字幕，换走目标店后确认不会出现无效指引。
