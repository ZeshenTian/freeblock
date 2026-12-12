---
name: vibe-gaming-world-studio
description: 用画布工具或本地 HTTP/SSE 接口编辑 FreeBlock 城镇并验证游玩效果。
---

1. 运行本地开发服务，打开 World Studio。读取当前蓝图，区分地块坐标与世界坐标。通过已挂载模型识别店铺，按实际入口放警戒区。
2. 将一次意图组合成一组操作，通过画布工具或本地 `POST /api/world-patch` 接口提交。并发修改带上当前修订号，遇到 409 冲突重新读取快照。
3. 检查回执中的 applied、warnings 和实际蓝图。撤销应精确回到操作前的快照，重做应恢复该组修改。
4. 切到游玩，实际穿过目标店门或警戒区，核对雷达位置、隔音和市民反应。回到建造，导出蓝图。

协议样例、坐标和接口见 [World Studio 编辑指南](../../docs/VIBE-WORLD-STUDIO.md)。

更换店铺时核对目录 URL、已挂载的 moduleId 与真正的门位。运行 `node tools/shop-craft/check-shop-style.mjs` 检查保护材质与入口锚点，再用 `node scripts/verify-street.mjs --phase 2` 比较四城同店近景。不要用槽位序号推断业态，也不要把用户临时文件当作内置店。

联动故事按已挂载门店选择起点、终点与动作。参照[指南](../../docs/VIBE-WORLD-STUDIO.md)替换配置，运行 `node scripts/verify-street.mjs --phase 3`。再换走目标店验证原互动和雷达，静音重试，刷新分享链接确认没有继承道具。交付前跑 `--phase 4`，核对两包的起始音序、静音、离店和开关。
