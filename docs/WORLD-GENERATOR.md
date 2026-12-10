# 一键造城

启动 `npm run dev` 后打开 `/?mode=studio&seed=42&scale=district_2x2&theme=tokyo_shibuya_rain`。拖动画布旋转鸟瞰视角，滚轮调整距离。在顶栏选择规模、城市皮肤与街区布局，或点种子按钮探索其他布局。选择 Mercer 原街可使用仓库内的原生建筑。

点击 Play 切换到街面。点击画布后移动鼠标环顾，WASD 行走，在车辆旁按 E 上下车，驾驶中 A/D 转向。按 G 进入航拍，空格上升，左 Shift 下降。Esc 释放鼠标。

## 蓝图

```json
{
  "schema": "world.blueprint.v1",
  "meta": { "seed": 42 },
  "scale": "district_2x2",
  "theme": "tokyo_shibuya_rain",
  "baseLayout": "generated"
}
```

`validateAndRepairBlueprint` 补齐瓦片、房间槽、道具、区域和出生点，返回修复后的蓝图和告警。生成器用米表示世界坐标，格子坐标从零开始。相同版本的生成器可以从同一蓝图复现布局。通过 Export 保存完整 JSON。选择槽位后可以装入自包含 GLB，烘焙房间上限为 4 MB。本地 GLB 会嵌入导出的蓝图。也可使用站点模型路径来缩短分享链接。
