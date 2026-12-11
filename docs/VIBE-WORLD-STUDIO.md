# World Studio 编辑指南

运行 `npm ci` 和 `npm run dev`，在终端给出的本地地址后加上 `/?mode=studio&lang=zh`。选择 3×3 可同时挂载九间真店。加载期间可先看路网和街景。房间按钮可替换选中的槽位。

| 想做什么 | 操作 |
| --- | --- |
| 生成六店街区 | 输入「生成一个 2×2 的涩谷雨夜街区，种子 42」 |
| 改造街角 | 在「编辑」里选「改地块」，点击地面轮换用途。选路灯或长椅，移动指针看落点，按 R 旋转，再单击放置 |
| 删除道具 | 在编辑模式对准道具按 Delete 或右键。撤销和重做按一次操作组恢复 |
| 给银行设警报 | 在有银行的街区输入「把银行门口设成警戒区，进去就拉警报」，切到游玩走进边线 |
| 改天气并保留手工修改 | 输入「把天气改成暴雪」。时间、天气可单独调整 |
| 找店和试听 | 切游玩，用 WASD 移动、F 交互、H 鸣笛。打开雷达下方的声音开关，走进店门试听。点击雷达或按 Esc 返回建造 |
| 导出 | 侧栏「导出」保存 JSON。开发者可用 `window.__freeblockDebug.toShareUrl()` 获取蓝图链接。浏览器临时上传的本地 GLB 只在本次页面会话可用 |

## 在本地程序里改城

开发服务器在回环地址提供接口。先获取当前修订号，再在同一批次提交操作；版本冲突返回 HTTP 409 和最新快照。下例根据实际服务地址调整端口。

```sh
curl -s http://127.0.0.1:4173/api/world-blueprint
curl -s http://127.0.0.1:4173/api/world-patch \
  -H 'Content-Type: application/json' \
  -d '{"ops":[{"op":"set_time","value":"dusk"},{"op":"set_weather","value":"snow"}]}'
curl -N http://127.0.0.1:4173/api/world-events
```

多个编辑者同时工作时，在请求中附上最近读取的 `expectedRevision`。一次 POST 只产生一个修订。也可把完整蓝图保存到 `public/worlds/live-blueprint.json`，已打开的 Studio 将通过 SSE 收到变更。静态 Pages 使用浏览器本地编辑。

内置解析器识别中英城市名、店名、规模、时间、天气、道具和警戒区。需要替换解析器时调用 `window.__freeblockDebug.setCustomParser(async (text, context) => ({ops, warnings}))`，传入 `null` 恢复本地规则。可用操作包括 `set_seed`、`set_scale`、`set_theme`、`set_time`、`set_weather`、`set_base_layout`、`set_tile`、`attach_room`、`place_prop`、`remove_prop`、`add_zone`、`remove_zone`、`spawn_npc`、`remove_npc` 和 `set_traffic_count`。道具用世界坐标，地块用格子坐标。
