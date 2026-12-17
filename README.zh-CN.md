# FreeBlock

[English](README.md) · **[去 Mercer 主街](https://zeshentian.github.io/freeblock/?lang=zh)** · [自己搭街区](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=zh) · [捏人工作台](https://zeshentian.github.io/freeblock/character.html) · [角色灵魂工作台](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=zh) · [20 秒实机预告片](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

FreeBlock 是一个在浏览器里就能玩、也能自己改建的开源 3D 街区。你可以让整条街的人追着一杯咖啡跑，走进自己搭的店铺，或者只改一改居民的性格，看看她下一步会做什么。

[![暮色中，黄色轿车驶过 Mercer 主街](docs/media/street-dusk.jpg)](https://zeshentian.github.io/freeblock/?lang=zh)

**30 天开源挑战 · [Day 16 捏人工作台](docs/drops/day-16.zh-CN.md)**　用 50 个滑杆调整外观，导出角色卡，下次再导入接着改。

## 先去街上逛逛

**[Mercer 主街](https://zeshentian.github.io/freeblock/?lang=zh)** · 一杯咖啡能转手几次？按 **V** 切换视角，用 **1**、**2**、**3** 选招，再点一位居民。看看这场追逐能不能逼停路过的车，最后翻翻街头小报，看谁上了头条。[主街玩法](docs/COFFEE-HEIST.md)

**[涩谷九店 · 种子 42](https://zeshentian.github.io/freeblock/?mode=studio&lang=zh&view=play&scale=town_3x3&seed=42&theme=tokyo_shibuya_rain)** · 点街面后用 **WASD** 走路，按 **F** 互动。先去洗衣房拿游戏币，跟着金圈去街机厅。灯闪三次，按 **F** 命中两次就赢。想安静一点，也可以去古董店找张黑胶，带到酒吧用点唱机播放。

## 搭一条自己的街

[![从街角咖啡馆到复古街机厅，九家店都能走进去](docs/media/day10-nine-shops.jpg)](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=zh)

[打开 World Studio](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=zh)，或在涩谷按 **Esc** 回到建造模式。从纽约、涩谷、滨海和唐人街里选一种街景，换一家店，在门口放张长椅，再切到游玩模式走过去试坐。布局可以存成蓝图，临时上传的模型需要单独保存。

[编辑指南](docs/VIBE-WORLD-STUDIO.md) · [加入自制房间](docs/WORLD-GENERATOR.md) · [独立版试玩](https://zeshentian.github.io/world-studio/?lang=zh) · [独立仓](https://github.com/ZeshenTian/world-studio)

## 认识阿音

| [Character Studio · 捏人](https://zeshentian.github.io/freeblock/character.html) | [Soul Studio · 观察居民行为](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=zh) |
| --- | --- |
| ![在捏人工作台调整五官](docs/media/character-editor.jpg) | ![阿音走到点唱机前](docs/media/day11-street.jpg) |
| **设计她的样子。** 从四位预设里选一位，或导入[阿音的 V3 角色卡](docs/drops/day16.json)。调五官、给衣服染色，再写下她的目标。可以保存 PNG 肖像，也可以导出能继续编辑的 JSON 角色卡。 | **做个性格实验。** 选阿音，用种子 42 进入街区，按 **Q** 向她挥手。看她做完第一件事，只把好奇心从 96 调到 0，用相同种子重玩一次，看看有什么不同。 |
| [捏人教程](docs/drops/day-16.zh-CN.md) · [独立开源仓](https://github.com/ZeshenTian/character-studio) | [重玩与本地试聊指南](docs/drops/day-11.zh-CN.md) · [示例卡](docs/drops/day11.json) |

两个工作台独立运行。捏人工作台在本地编辑角色卡，修改不会自动替换主街居民。Soul Studio 的街头行为由本地规则驱动。在线版试聊可以预览提示词，要获得回复，需要在本地开发服配置模型。

## 本地运行

使用 Node.js 22.13 或更新版本。运行以下命令后，打开终端打印的地址。

```sh
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

| 本地入口 | 路径 |
| --- | --- |
| Mercer 主街 | `/?lang=zh` |
| World Studio | `/?mode=studio&view=build&lang=zh` |
| Character Studio | `/character.html` |
| Soul Studio | `/?mode=studio&soul=1&lang=zh` |

用 `node --test scripts/test-*.mjs` 跑逻辑测试。用 `npm run build:pages` 生成静态站点，输出到 `dist-pages/`。[运行手册](RUNBOOK.md)

## 从哪里开始改

- **主街系统** · [行走](docs/MOVEMENT.md) · [寻路](docs/AUTO-NAV.md) · [驾驶](docs/DRIVING.md) · [互动](docs/INTERACTIONS.md) · [天气与光影](docs/ATMOSPHERE.md)
- **世界与角色工具** · [街道槽位](docs/SLOTS.md) · [世界生成器](client/world/) · [捏人源码](src/character/) · [可复用技能](skills/)
- **发布记录** · [Day 16 捏人工作台](docs/drops/day-16.zh-CN.md) · [Day 11 角色灵魂工作台](docs/drops/day-11.zh-CN.md) · [Day 10 世界编辑器](docs/drops/day-10.zh-CN.md) · [全部记录](docs/drops/)

原创代码与建筑模型采用 [MIT 许可](LICENSE)。第三方模型、动作及各自的授权见[资产清单](ASSETS.md)。
