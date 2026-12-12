# World Studio 编辑指南

运行 `npm ci` 和 `npm run dev`，在终端给出的本地地址后加上 `/?mode=studio&lang=zh`。选择 3×3 可同时挂载九间真店。加载期间可先看路网和街景。房间按钮可替换选中的槽位。

| 想做什么 | 操作 |
| --- | --- |
| 切换城市与规模 | 在右侧面板直接点选纽约/涩谷/滨海/唐人街、单街到 3×3 规模与随机种子 |
| 改造街角 | 在「编辑」里选「改地块」，点击地面轮换用途。选路灯、长椅或警戒区，移动指针看落点，按 R 旋转，再单击放置 |
| 删除与撤销 | 在编辑模式对准道具按 Delete 或右键。点击编辑抽屉里的撤销/重做或按 Ctrl/Cmd+Z 整步恢复 |
| 改天气并保留手工修改 | 直接切换右侧时间（白天/黄昏/夜晚）和天气（晴/阴雾/雨/雪），所有手工改动自动保留 |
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

可用操作包括 `set_seed`、`set_scale`、`set_theme`、`set_time`、`set_weather`、`set_base_layout`、`set_tile`、`attach_room`、`place_prop`、`remove_prop`、`add_zone`、`remove_zone`、`spawn_npc`、`remove_npc` 和 `set_traffic_count`。道具用世界坐标，地块用格子坐标。

## 制作四城店面

同一间店只保留一份原始 GLB。先在房间目录核实资产路径，再在 `client/world/shop-style.js` 的 shopProfiles 里给出入口左右门框离中心的距离 jamb、偏置 offset、窗台 sill、上沿 top 和受保护材质 protect，单位为米。银行与酒吧选 portal 只加工侧边，便利店入口左移 1.3 米。没有匹配目录或材质会跳过装饰，原店仍可加载。门框最内侧与真实门洞不相交，吊饰不得挡住视线和座位。

执行 `node tools/shop-craft/check-shop-style.mjs`，用生成的 `artifacts/street/shop-index.json` 对照节点、纹理材质名、保护区和四城预览索引。在含 `scripts/verify-street.mjs` 的主仓执行 `node scripts/verify-street.mjs --phase 2` 检查门外与店内实拍。独立版使用 `npm test` 和下文的手测路线。静态检查无法证明能穿门，必须实际走进每家店、按 F 再退出。换城市、修改天气和撤销后确认商店身份与位置不变。

## 从一间店走到下一间

打开 `/?mode=studio&lang=zh&view=play&theme=tokyo_shibuya_rain&scale=town_3x3&seed=42`，点一下声音开关。在门槛内按 F。门外仍能触发部分原本的反馈，领物和交付需要进店。

- 在洗衣房启动滚筒，约 4 秒后拿到游戏币。市民会尝试到门口会合。雷达金圈标出实际街机厅，可以自己先去。进店按 F 开局，在接下来的三次闪灯中再按中两次就赢。按住不算连击。失败或中途走出可以带原币重试。
- 在古董店让座钟报时，约 1.8 秒后拿到黑胶。进酒吧按 F 打开点唱机，听《末班电车》。点唱机已开时，先关再开。关机停止播放，移到街上变轻，静音仍有文字和灯光。
- 一次只跟一件事。做完才能在另一家店开始下一件。没有目标店或走不到目标时，原互动仍然可用。换天气、改时间保留进度，重新生成、换城、换店或刷新会重新开始。分享链接只保存蓝图。

### 用现有动作写一段联动

在 `client/director/shop-stories.js` 的数组中试写下面这条。仓库已有 `record`，试验时替换这条，保留另一条 `token`。每条剧情的 id 和起点各自唯一。示例沿用现有触发、旋律和动作，便于直接跑回归。

```js
{
  id: 'record',
  from: 'antique_clock',
  to: 'bar_music',
  delay: 1.8,
  action: 'track',
  notes: [220, 329.63, 392, 493.88, 440, 329.63, 293.66, 246.94],
  pending: {zh: '钟后有东西……', en: 'Something behind the clock…'},
  found: {zh: '带唱片去酒吧', en: 'Take the vinyl to the bar'},
  lead: {zh: '跟我来', en: 'Follow me'},
  use: {zh: '按 F 打开点唱机', en: 'Press F to start the jukebox'},
  done: {zh: '正在播放短曲', en: 'Playing the short cut'}
}
```

1. 起点支持 `antique_clock` 或 `laundromat_drum`。延时以仿真秒计，取 0 到 20。终点为 `bar_music` 时用 `track`，需 1 到 32 个 55 到 1760 Hz 的音。终点为 `arcade_coin` 时用 `rhythm`。五条中英文提示都要填。新动作要先改执行逻辑和相应测试。
2. 运行 `node --test scripts/test-shop-events.mjs` 和 `npm run dev`，按上面的路线试听短曲。把酒吧换成别的店，重复座钟互动，应只报时。撤销再试，金圈应落在恢复的门位。
3. 测试用 `window.__freeblockDebug.getStoryState()` 查看进度。应从 waiting 变成 carrying，在目标店完成后回到 idle，completed 只含一次 record。改回正式音序。改了剧情 ID、节奏或路线时同步更新对应脚本。玩法只用包内资源，开发用的编辑服务可以关闭。
