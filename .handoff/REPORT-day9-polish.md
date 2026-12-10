# Day 9 整改交付

✅ 三阶段已交付到 `feat/day9-polish`。基线为 `9fe89b0`，最终产品提交为 `7faa8d6`。

## 玩家能看到的变化

- 右侧面板首项可换种子。四个可玩世界与五个预留位排成九宫格，切换规模、天气或种子后仍显示当前世界。折叠后，重开按钮会显示当前语言的世界名和种子。房间上传收进抽屉，导出放在面板底部。
- 驾驶时，鼠标环顾与键盘转向可以同时使用。Studio 支持指针锁定及左键拖动。行驶中停止环顾超过 2.2 秒后镜头缓慢回正，靠墙时缩短跟随距离。车辆转向与松手回正有过渡，擦边时沿通行方向减速滑动。
- 三家店在两种语言下均显示英文名。旧街区内的街牌、地铁牌和小报采用新名称。原始 GLB 与基线逐文件无差异。旧预设书签、房间标识和资产路径继续兼容。

## 验收

| 项目 | 实测结果 |
| --- | --- |
| 用户指定的真实场景 | 中文、英文 Studio 和旧 Play 均用本仓库真实资产加载。三间房间分别重新挂载，旧 Play 运行时检测到 10 名居民与 6 辆车。 |
| 🤖 独立对抗验收 | 一名独立验收员使用默认服务档的 gpt-6.2-sol、medium 和后台 Chrome，10 项黑名单全部通过。在 7 个视口执行折叠、换语言和游玩切换，审校 70 个状态。 |
| 🤖 主开发自测 | 双构建成功，33 项单测通过。另查 390、640、768、1280、1440px 五档宽度，栅格违规与横向溢出均为 0。临时追加到第 11 项配置，实点切换、换种子后选中状态正确。旧版 Walk、Auto-Nav、Lighting、Slots、Inspector 和 Play 逐个切换成功。 |
| 人工验收边界 | 已使用 Apple M4 的后台 GPU 浏览器。尚无用户本人驾驶手感确认或手机真机测试。第五与第十一项是测试配置。无头注入 Esc 没有触发 Chrome 的默认解锁，验收脚本在分组测试之间显式释放了指针锁。 |

[独立判定](../artifacts/day9-polish/independent/verdict.json) · [完整交互记录](../artifacts/day9-polish/independent/final-evidence.json) · [边界复测记录](../artifacts/day9-polish/independent/final-adversarial.json) · [构建与单测日志](../artifacts/last.log)

[桌面房间抽屉](../artifacts/day9-polish/independent/final-1280x720-en-rooms.jpg) · [568×320 横屏](../artifacts/day9-polish/independent/final-short-568x320-rooms.jpg) · [驾驶视角](../artifacts/day9-polish/independent/final-studio-driving-look.jpg) · [实景街牌](../artifacts/day9-polish/independent/final-legacy-zh-sign_mercer_ave.jpg)

## 两轮自审与整改闭环

1. 逻辑与边界复核覆盖旧书签、相同主题的新增预设、切换期间的选中状态、擦碰候选位置、镜头回正与碰撞。独立验收发现矮屏抽屉裁切、旧槽位译名与烘焙招牌残留。修复后重新实点操作、读回槽位菜单，并从 3D 相机查看两块招牌。旧 Play 的驾驶拖动复用了同一套跟车镜头。
2. 范围与回归复核对照基线确认原始模型目录无差异，复查两套构建、全量单测、双语入口、驾驶与旧模式切换。独立验收的最终两组记录均确认测试期间服务版本稳定。工作期间主目录切换到另一个任务分支，最终构建、验收服务和推送使用项目内的独立工作树。

阶段存档依次为 `8d51b5a`、`f92fc95`、`278d135`。启动仍用 `npm run dev`。自测命令如下。

```sh
npm run build && npm run build:pages && node --test scripts/test-town-*.mjs
```

## 复盘

适用于含烘焙文字的旧场景和固定停靠栏。验收时从相机查看实际招牌，并在抽屉展开后测试最下方按钮的命中区域。证据见上方街牌与横屏截图。本次只追加项目经验到演进日志，无全局规则变更。
