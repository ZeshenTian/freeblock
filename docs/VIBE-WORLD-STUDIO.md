# Vibe World Studio

运行 `npm run dev`，进入 `/?mode=studio&lang=zh`。顶部切换建造和游玩，底部输入自然语言。三个快捷词可以直接试用。

| 试试这句 | 街区会发生什么 |
| --- | --- |
| 生成一个 2x2 的东京雨夜街区，种子 42 | 生成东京雨街和双向车流 |
| 把银行门口设成警戒区，进去就拉警报，再加一个爱逛便利店的市民 | 银行门口有警戒触发区，市民沿街寻找便利店 |
| 把天气改成暴雪 | 保留手动编辑，只改天气。撤销可恢复原天气 |

## 用鼠标编辑

选择「编辑格子」，单击地块循环切换道路、广场、楼宇和店铺。拖动画面调整视角。选择路灯、长椅、售货机、车辆或市民后，鼠标会在可用地面上显示预览。R 旋转 45°，点击放置，右键或 Delete 删除最近的道具。把自包含的 GLB 拖到店铺上可替换房间，也可以先选店铺再点「装入房间」。

点击「游玩」后，WASD 行走，E 上下车，H 鸣笛，G 切换飞行。左下雷达显示街道、店铺、车辆、区域和市民。点击声音开关启用本机合成音效。进店后室外声会减弱，出门后恢复。

## 蓝图和分享

导出按钮保存 `world.blueprint.json`，导入按钮可以恢复文件。复制链接将种子与修改写进 URL 的 `#bp=` 片段。导入本机 GLB 时，文件会随蓝图保存。较大的房间建议分享导出的 JSON 文件，或把模型随站点托管以缩短链接。

## 本地 AI 热同步

在开发服务器运行时读取 `GET /api/world-blueprint`。向本机端口提交 JSON 操作列表后，已打开的工作台通过 `GET /api/world-events` 接收变化。例如：

```sh
curl -sS http://127.0.0.1:4173/api/world-patch \
  -H 'Content-Type: application/json' \
  -d '{"ops":[{"op":"set_theme","value":"tokyo_shibuya_rain"},{"op":"set_seed","value":42}]}'
```

也可以更新 `public/worlds/live-blueprint.json`。静态部署运行浏览器内置的双语解析器。需要接入自己的模型时，用 `setCustomParser(asyncFn)` 返回操作列表及告警，凭证由调用方管理。

支持的操作包括 `set_seed`、`set_scale`、`set_theme`、`set_weather`、`set_base_layout`、`set_tile`、`attach_room`、`place_prop`、`remove_prop`、`add_zone`、`remove_zone`、`spawn_npc`、`set_traffic_count`。同一批操作占用一步撤销记录。使用 `window.__freeblockDebug.exportBlueprint()` 检查最终蓝图。
