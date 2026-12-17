# Day 16 · Character Studio

[在线捏人](https://zeshentian.github.io/freeblock/character.html) · [独立仓](https://github.com/ZeshenTian/character-studio) · [中文指南](https://github.com/ZeshenTian/character-studio/blob/main/README.zh-CN.md)

主街顶部打开捏人工作台。支持四个预设、50 个滑杆、穿搭染色、手写角色设定、PNG 和 V3 JSON 往返。公开版不包含小镇地图、模型生成服务或自动替换主街角色。导入旧卡时请保留原件，导出仅保留工作台支持的字段。

# Day 11 · 角色灵魂工作台 v0.4.5

[试玩](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=zh) · [操作指南](drops/day-11.zh-CN.md) · [创建角色](../skills/soul-studio/SKILL.md)

复用 Foundry 摄影棚与编辑面板。四位市民可独立保存，支持私备与分享。网页可检查最终上下文，本地服务可试聊。进街后可挥手、跟拍和重放。

# World Studio · 四城近景和跨店任务

2026-12-12 · [试玩九店城镇](https://zeshentian.github.io/freeblock/?mode=studio&view=play&lang=zh&theme=tokyo_shibuya_rain&scale=town_3x3&seed=42) · [编辑指南](VIBE-WORLD-STUDIO.md) · [本机运行和验收](../RUNBOOK.md)

- **从街上走进店**　门头按真实店铺保留原英文招牌，去掉楼上误导人的第二家店名。纽约用深色细框和黄铜，涩谷用窄灯带与金属线条，滨海用浅色百叶，唐人街用木格和灯笼。九店沿用原模型、碰撞和可坐位置。银行和酒吧保留原门廊，差异比样板咖啡馆小。
- **让下一家店发生变化**　洗衣房给街机厅的挑战币，古董店能找到酒吧的新唱片。按 F 互动，市民尝试到出发店会合，雷达金圈指向目的地。走错、鸣笛或节拍挑战没打中仍能接着玩。移走目标店时不会指向空门。刷新后局内道具清空。
- **让下一次制作更容易**　九店共用四套构件和九组门位数据。保护材质、门位与体积检查可独立运行。新故事可以复用已支持的动作和双语内容，运行时只用本地资源。
- **开发自测**　固定 48 个布局，门外摆位后键盘穿过 36 扇门，逐店按 F、退出，并在四城坐下再起身。四城各完成两条任务。另从涩谷单街出生点走完整条游戏币路线。12 组天气时段检查覆盖雨雪恢复与道具保留。独立 AI 盲测咖啡馆和拉面馆的门外与室内共 16 张图，城市均识别正确。未包含玩家听感和移动真机测试。

| 同机对照 | 九店就绪秒 | p95 帧间隔毫秒 | 整帧峰值绘制 |
| --- | --- | --- | --- |
| 纽约 | 6.44 → 5.81 | 16.7 → 16.8 | 136 → 137 |
| 涩谷 | 6.05 → 5.84 | 16.8 → 16.7 | 133 → 133 |
| 滨海 | 6.48 → 5.91 | 16.8 → 16.7 | 138 → 136 |
| 唐人街 | 6.71 → 4.27 | 16.7 → 16.7 | 133 → 133 |

Apple M4、Chrome 159、Metal、WebGL2、1280×720，种子 42，在晴天从咖啡馆门外往返。每城预热 5 秒、采样 20 秒，共 3 轮，取中位数。基线为升级前的街景，复测使用 be63986。之后只调整了滨海酒吧招牌的底色。加载时间随设备和缓存变化。此处与历史黄昏全景的视角不同。

---

# Day 10 (`v0.4.0`) · World Studio 第一章收官

2026-12-12，FreeBlock v0.4.0 已合入 `day10` 与 `main` 并推送 GitHub（含四城统一英文招牌与移除 AI 提示栏收尾更新），独立项目 World Studio 1.0.0 同步更新并重新部署 GitHub Pages。[在线试玩](https://zeshentian.github.io/world-studio/) · [独立仓](https://github.com/ZeshenTian/world-studio) · [FreeBlock Pages](https://zeshentian.github.io/freeblock/?mode=studio)。

| 模块 | 当前效果 | 开发自测 |
| --- | --- | --- |
| 四城与九店 | 滨海加入栈道小摊、遮阳伞、救生亭，唐人街加入灯笼、骑楼和双面招牌，四城招牌统一为纯英文建筑视觉。路网先出现，房间逐间加载 | 1280×720、相同黄昏晴天、九店全载，纽约、涩谷、滨海、唐人街整帧绘制调用依次为 158、165、170、160，包含阴影通道 |
| 编辑与同步 | 侧栏参数与画布可改地块、放道具、设警戒区，整步撤销重做（已移除多余 AI 提示栏）。本地 HTTP 接口和文件保存都能热更新已打开的编辑器 | 覆盖旧蓝图、无效输入、撤销深相等、纯英文招牌校验、修订号冲突及 SSE 同步 |
| 游玩 | 一位市民自主进店、找座位或浏览商品。左下雷达标注九店，声音开关统一控制街声和店内互动 | 真实 GLB 与后台浏览器实测九店进出、F 互动、银行进区和鸣笛；进店低通降至约 750 Hz，出店升回约 16 kHz |
| 仓库整理 | 核查七个旧工作区，清理一个干净工作区和四个已合并的空闲分支 | 六个旧工作区仍含未跟踪文件，已保留 |

[编辑与本地接口指南](VIBE-WORLD-STUDIO.md) · [四城与九店实机图](drops/day-10.zh-CN.md)

# Day 9 (`v0.3.9`) · World Studio v2 与 9 间可走入 MIT 精品真店上线

2026-12-10，分支 `feat/six-walkin-shops` 已合入 `day9` 与 `main` 并推送 GitHub（触发 GitHub Pages 自动部署）。

| 模块 | 已交付效果 | 实测验收 |
| --- | --- | --- |
| 6 间全新可走入 MIT 真店（共 9 间） | 新增 Blender 建模管线 `tools/shop-craft/` 与 6 间 `<2.7 MB` Meshopt+WebP PBR 真店：`Corner Cafe`、`Ramen Shop`、`Retro Arcade`、`24h Laundromat`、`Barber Shop`、`Antique Shop`，连同 3 间原版 Mercer 店铺组成 9 店矩阵；支持 4 城主题自动配对与 `[F]` 专属声光互动。 | 6 间真店全部通过 `audit_glb.py` 与真实 Apple M4 Metal 浏览器实拍验收，零穿模/零堵门，中英 `README` 与 `ASSETS.md` 同步开源。 |
| 纽约 vs 涩谷强拉差 | 纽约采用暖红砖褐石、浅米石檐口、黑色外挂防火梯、屋顶木水塔、深绿铆接高架桥、黄色出租车；涩谷采用冷银铝板与蓝青玻璃幕墙、109 圆筒角楼与转角双翼巨屏、3–5 层错落彩色竖排霓虹刀旗、对角全向斑马线。 | 同规模、同时间、同天气同机位实拍一眼可辨。 |
| 4 档规模与 2×2 零滚动侧栏 | 切城市仅换皮肤并保留规模/时间/天气/种子/店铺；`1×·3`、`Cross·4`、`2×2·6`、`3×3·9` 精确承载 `3 / 4 / 6 / 9` 间可走入店铺；侧栏 2×2 按钮在 720p 视口零滚动完整展示。 | `3×3` 全镇绘制调用估算 `112–124`，历史 v1/v2 `#bp=` 分享链接无损兼容。 |
| 时间×天气正交 & 2D/3D 点选 | 时间（白天/黄昏/夜晚）× 天气（晴/阴雾/雨/雪）12 种正交组合；2D 街区位图 + 建造态 3D 店面边框/悬浮牌双向联动，支持点击/拖放 `≤4MB .glb` 替换店面。 | 37 项单测全绿，`npm run build && npm run build:pages` 打包通过，旧 `?mode=play` 全模式零回归。 |

本地启动与一键验收命令：

```sh
npm run build && npm run build:pages && node --test scripts/test-town-*.mjs > artifacts/last.log 2>&1; tail -n 30 artifacts/last.log
```

[Day 9 双语发布页](drops/day-09.zh-CN.md) · [资产与许可清单](../ASSETS.md) · [手工接入指南](WORLD-GENERATOR.md)
