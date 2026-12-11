<div align="center">

<a href="docs/VIBE-WORLD-STUDIO.md">
  <img src="docs/media/day10-cover.jpg" alt="World Studio · New York, Shibuya, Coast, Chinatown" width="100%" />
</a>

# FreeBlock

**一个直接跑在浏览器里的开源模块化 3D 活世界街区。**

[English](README.md) · **简体中文**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Three.js WebGPU](https://img.shields.io/badge/Three.js-WebGPU%20%2F%20WebGL2-black.svg)](#快速运行)
[![当前进度](https://img.shields.io/badge/Release-Day%2010%20%C2%B7%20v0.4.0--world--studio-brightgreen.svg)](#最新更新)
[![在线试玩 World Studio](https://img.shields.io/badge/%E2%9C%A8%20%E5%9C%A8%E7%BA%BF%E8%AF%95%E7%8E%A9%20World%20Studio-GitHub%20Pages-0071e3.svg)](https://zeshentian.github.io/world-studio/?lang=zh)
[![观看 20 秒预告片](https://img.shields.io/badge/%E2%96%B6%20%E8%A7%82%E7%9C%8B%2020%E7%A7%92%E9%A2%84%E5%91%8A%E7%89%87-MP4-ff2e63.svg)](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

</div>

---

## 快速运行

> 🌐 **免安装直接在线试玩 World Studio v2 与 9 间可走入真店**：**[https://zeshentian.github.io/world-studio/?lang=zh](https://zeshentian.github.io/world-studio/?lang=zh)** *（也可打开 [Mercer 街头大乱斗工作台](https://zeshentian.github.io/freeblock/)）*
> 打开浏览器就能体验四大强拉差城市主题（纽约、涩谷、滨海、唐人街）、4 档路网规模（`3 / 4 / 6 / 9` 店）、正交时间×天气、**9 间可走入 MIT 精品真店**（街角咖啡馆、深夜拉面馆、复古游戏厅、通宵洗衣房、复古理发店、红木古董店 + 原版 3 店）与专属 `[F]` 声光互动、可驾驶跑车（`E`）与实时让行车流，以及 Day 1 – Day 8 全部工作台（由 `main` 自动部署至 GitHub Pages）。

```bash
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

启动后打开终端里显示的本地地址即可体验（默认端口 `4173`，加 `?mode=studio&lang=zh` 直达 World Studio v2）。
可选 URL 参数：`?mode=studio&lang=zh`（Day 9 World Studio v2 与 9 间真店）、`?mode=studio&seed=42&scale=district_2x2&theme=tokyo_shibuya_rain&time=night&weather=rain`、`?mode=play`（Day 8 抢咖啡大乱斗与 45° 上帝视角）、`?mode=walk`（Day 7 步行、驾驶与互动）、`?drive=1`（直接坐进驾驶座）、`?ghost=1`（幽灵自由飞）、`?mode=lighting`（Day 3 雨雪光影）、`?mode=slots`（Day 2 乐高槽位）、`?mode=inspector`（Day 1 资产检视）、`?backend=webgl2` 体验 WebGL2 回退、`?lang=zh` 切中文界面、`?hud=0` 隐藏界面录屏。

---

## FreeBlock 是什么？

**FreeBlock** 是一座直接在浏览器里就能自由逛、进店、开车、跟 AI 市民整活的 3D 活街区沙盒。我们会把整座世界按天逐块开源，每天都能直接跑起来，任何人都能自由游玩、魔改或拿去复用。

### 实机预览

<table>
  <tr>
    <td width="50%">
      <img src="docs/media/street-dusk.jpg" alt="黄昏湿街霓虹倒影实机截图" width="100%" />
      <p align="center"><em>主街全景 — WebGPU 黄昏湿路与霓虹倒影</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-convenience-store.jpg" alt="可走入 24/7 便利店室内" width="100%" />
      <p align="center"><em>24/7 便利店 — 可走入室内货架与收银台</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/scene-bank-lobby.jpg" alt="可走入 First Reserve 银行大堂" width="100%" />
      <p align="center"><em>First Reserve 银行大堂 — 新古典柱廊与柜台</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/scene-afterglow-bar.jpg" alt="可走入 Afterglow 霓虹酒吧" width="100%" />
      <p align="center"><em>Afterglow 霓虹酒吧 — 吧台、卡座与调酒师</em></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/media/gameplay-rumor.jpg" alt="在街头向 AI 市民散布谣言实机截图" width="100%" />
      <p align="center"><em>街头散播谣言 — 向路边 AI 市民放风，看传闻一路扩散进酒吧</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/gameplay-driving.jpg" alt="霓虹湿街第三人称开车实机截图" width="100%" />
      <p align="center"><em>夜街开车 — 开着亮灯的跑车穿行在霓虹湿路、车流与市民之间</em></p>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%">
      <a href="https://zeshentian.github.io/freeblock/">
        <img src="docs/media/lighting-workbench.jpg" alt="FreeBlock M1 开源光影雨雪与街区槽位工作台" width="100%" />
      </a>
      <p align="center"><em><a href="https://zeshentian.github.io/freeblock/">M1 街区光影与雨雪工作台（在线试玩）</a> — 浏览器内实时拖滑雨转雪、艳丽霓虹闪烁、阴晴满月与乐高槽位热插拔。</em></p>
    </td>
    <td width="50%">
      <img src="docs/media/character-studio.jpg" alt="FreeBlock 角色工作台 — 多套 3D 穿搭与实时换装界面" width="100%" />
      <p align="center"><em>角色工作台（第二章开源） — 实时调节形体五官、自由搭配发型穿搭与染色、配置性格与记忆卡片并直接应用到街区。</em></p>
    </td>
  </tr>
</table>

> 🎬 **观看 20 秒完整实机预告片**：[FreeBlock 中文预告片（1080p MP4）](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

---

## 最新更新

### Day 10 · 第一章收官 · v0.4.0

输入「生成一个 2×2 的涩谷雨夜街区，种子 42」搭出六店街区。打开「编辑」，把路口改成广场，按 **R** 转好路灯再落位。接着输入「改成暴雪」，点撤销即可回到刚才的天气，广场和路灯都在。切到游玩，跟着市民进店，或看小雷达找银行。打开声音，走过门槛就能听到街声变闷。

[Day 10 更新说明](docs/drops/day-10.zh-CN.md) · [编辑器与本地接口指南](docs/VIBE-WORLD-STUDIO.md) · [独立开源仓](https://github.com/ZeshenTian/world-studio)

![九间店铺的浏览器实机内景](docs/media/day10-nine-shops.jpg)

### Day 9（`v0.3.9` · M3）— World Studio v2、四城强拉差造城器与 9 间可走入 MIT 精品真店

对应分支：[`day9`](https://github.com/ZeshenTian/freeblock/tree/day9)（已合入 `main` 并上线 [GitHub Pages](https://zeshentian.github.io/freeblock/?mode=studio&lang=zh)）· 详情：[Day 9](docs/drops/day-09.zh-CN.md) · 接入指南：[`docs/WORLD-GENERATOR.md`](docs/WORLD-GENERATOR.md) · 资产清单：[`ASSETS.md`](ASSETS.md) · AI Skill：[`skills/vibe-world-generator`](skills/vibe-world-generator/SKILL.md) · **100% MIT 代码、9 间可走入真店与 Blender 建模脚本**

<p align="center">
  <img src="docs/media/day9-studio-v2.jpg" alt="FreeBlock Day 9 — World Studio v2 2x2 零滚动侧栏、2D 街区槽位图与纽约黄昏实机" width="100%" />
</p>

<p align="center">
  <img src="docs/media/day9-shops-contact-sheet.jpg" alt="FreeBlock Day 9 — 全新 6 间 Blender 原创 MIT 可走入真店：Corner Cafe、Ramen Shop、Retro Arcade、24h Laundromat、Barber Shop、Antique Shop" width="100%" />
</p>

1. **World Studio v2（`?mode=studio`）**：四大强视觉拉差城市主题（**纽约**、**涩谷**、**滨海**、**唐人街**）无缝切换，保留当前种子、4 档路网规模（`单街·3` / `十字·4` / `2×2·6` / `3×3·9`）、正交 **时间 × 天气**（`白天/黄昏/夜晚` × `晴/阴雾/雨/雪`）与店铺配置。
2. **9 间可走入 MIT 精品真店 + 开源 Blender 造店管线**：全新上线 **6 间博物馆级可走入 `.glb` 真店**（**Corner Cafe**、**Ramen Shop**、**Retro Arcade**、**24h Laundromat**、**Barber Shop**、**Antique Shop**，均 `<2.7 MB` Meshopt + WebP PBR，配 `[F]` 专属声光互动）与 3 间经典 Mercer 店铺，同步开源全套 Blender 建模脚本（[`tools/shop-craft/`](tools/shop-craft/)）。支持 **2D 街区位图** 与 **3D 店面边框/悬浮牌** 双向点选秒换，或直接拖入 `≤4 MB` 自制 `.glb`。
3. **造完即玩、开车穿街、一键分享**：点击 **游玩** 即可 `WASD` 直接走进任意开放门洞的店铺、按 `F` 触发店内互动、按 `E` 驾驶深红跑车穿行在双向让行车流中、按 `G` 自由航拍，或导出 `#bp=` 蓝图链接分享给他人。


### Day 8（`v0.3.8` · M3）— 抢咖啡街头大乱斗、45° 上帝视角、头条小报结算与 AI Skill

对应分支：[`day8`](https://github.com/ZeshenTian/freeblock/tree/day8) · 详情：[Day 8](docs/drops/day-08.zh-CN.md) · 技术规范：[`docs/COFFEE-HEIST.md`](docs/COFFEE-HEIST.md) · AI Skill：[`skills/street-chaos-director`](skills/street-chaos-director/SKILL.md) · **100% MIT 代码与街区 · 无需任何 API Key**

<p align="center">
  <img src="docs/media/day8-cover-16x9.jpg" alt="FreeBlock Day 8 — Mercer 街头抢咖啡接力追逐、出租车急刹与市民实时吐槽气泡" width="100%" />
</p>

1. **逗猫棒式三招点选搞事 + 45° 上帝视角与街头头条小报**
   - **直接点市民引发连锁大乱斗（`1 抢/截胡` · `2 推搡拱火` · `3 惊吓乱窜`）**：选招直接点击街上任意一位市民，瞬间触发 10 位市民连环抢夺热拿铁的街头追逐、推搡吵架或抱头鼠窜，冲上斑马线逼停双向出租车急刹点头，全程配纯代码 Web Audio 音效。
   - **一键 45° 上帝视角（`V`）与双语头条小报**：按 `V` 拉高至 45° 上帝视角俯瞰整条街（`WASD` 平移），随时可切回地面按 `E` 上车参与混乱，或开启 **30 秒冲榜** 生成中英双语《Mercer 街区头条画报》。

2. **零 UI 耦合独立街头导演模块 + AI Skill**
   直接复用 [`client/director/god-director.js`](client/director/god-director.js)、[`client/director/town-cast.js`](client/director/town-cast.js)、[`client/world/coffee-props.js`](client/world/coffee-props.js) 与 [`client/audio/town-sfx.js`](client/audio/town-sfx.js)，或直接把 [`skills/street-chaos-director/SKILL.md`](skills/street-chaos-director/SKILL.md) 交给 AI 编程助手：

   ```js
   import { createTownCast } from './client/director/town-cast.js';
   import { createGodDirector } from './client/director/god-director.js';
   import { createTownSfx } from './client/audio/town-sfx.js';

   const sfx = createTownSfx();
   const cast = await createTownCast({ scene, grid, floorAt, isBlocked });
   const director = createGodDirector(cast.citizens, {
     onSpeech: (c, text) => cast.say(c.id, text),
     onSfx: type => sfx.play(type),
     onCoffeeChange: (holderId, spillPos) => cast.syncCoffee(holderId, spillPos),
   });
   ```

> 想看往期每日内容（[Day 7](docs/drops/day-07.zh-CN.md) 可驾驶跑车与双向让行车流、[Day 6](docs/drops/day-06.zh-CN.md) 街区互动与无标记座椅检测器、[Day 5](docs/drops/day-05.zh-CN.md) 物理行走与幽灵自由飞、[Day 4](docs/drops/day-04.zh-CN.md) 零烘焙自动寻路与向导 NPC、[Day 3](docs/drops/day-03.zh-CN.md) 4 轴实时雨雪光影、[Day 2](docs/drops/day-02.zh-CN.md) 乐高街区槽位，或 [Day 1](docs/drops/day-01.zh-CN.md) 4 套原创 `.glb` 资产）？直接在下方 [30 天逐日开源路线图](#30-天逐日开源路线图) 里点开对应日期即可。

---

## 30 天逐日开源路线图

每天的开源内容都会落在独立分支（`day1`、`day2`、…），配有专属详情页，并同步合入 `main`。

| 篇章 | 天数 | 核心里程碑 |
| --- | --- | --- |
| **第一章 · 造出世界** | Day 1 – 10 | 原创 MIT 3D 街区与 WebGPU 氛围管线（`M1`）· 自动寻路与物理移动（`M2`）· 交互物件、可驾驶车流与首个自主 NPC（`M3`） |
| **第二章 · 活的市民** | Day 11 – 21 | 角色外貌与灵魂工作台（`M4`）· 街头动捕、流式语音与 `<0.1s` 街头反射（`M5`）· 社区关系网、社会规则与 14 人同屏 60 FPS（`M6`） |
| **第三章 · 涌现剧情与世界导演** *（预告 🔮）* | Day 22 – 30 | **敬请期待：** 动态世界导演、传闻扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场，以及可分享的随机种子世界 |

> 💬 **欢迎提出意见与脑洞！**
> 这是一场持续 30 天的公开开源计划。你最期待哪一天的模块？对 **第三章（Chapter 3）** 的剧情/玩法有什么想法？或者运行遇到任何问题？欢迎直接提 [GitHub Issue](https://github.com/ZeshenTian/freeblock/issues)，大家的建议会直接影响后续几天的打磨与第三章的设计！

### 第一章 · 造出世界（`Day 1 – 10`）

| 天数 | 状态 | 当日开源内容 | 更新详情 | 分支 |
| --- | --- | --- | --- | --- |
| **Day 1** | ✅ 已开源 | 原创 MIT 3D 世界资产（4 套 `.glb` 模块）、免 Key 3D 查看器与 `web-3d-world` AI Skill | [Day 1](docs/drops/day-01.zh-CN.md) | [`day1`](https://github.com/ZeshenTian/freeblock/tree/day1) |
| **Day 2** | ✅ 已开源 | 乐高式街区店铺槽位工作台、独立 `slot-loader.js`、程序化彩蛋与自定义 `.glb` 自动贴合 | [Day 2](docs/drops/day-02.zh-CN.md) | [`day2`](https://github.com/ZeshenTian/freeblock/tree/day2) |
| **Day 3** | ✅ 已开源 | 4 轴实时雨雪与光影工作台、独立 `atmosphere-controller.js`、JSON 配方与 `webgpu-atmosphere-weather` AI Skill | [Day 3](docs/drops/day-03.zh-CN.md) | [`day3`](https://github.com/ZeshenTian/freeblock/tree/day3) |
| **Day 4** | ✅ 已开源 | 零烘焙 3D 地板/障碍扫描、A* 行走网格、自然写实带路 NPC（`npc-navigator.js`）、任意地点寻路工作台与 `auto-nav-npc-pathfinding` AI Skill | [Day 4](docs/drops/day-04.zh-CN.md) | [`day4`](https://github.com/ZeshenTian/freeblock/tree/day4) |
| **Day 5** | ✅ 已开源 | 越马路牙子 Rapier3D 物理步行（`walking.js`）、`three-mesh-bvh` 碰撞代理、一键幽灵自由飞（`ghost-mode.js`）与 `physics-walk-ghost-mode` AI Skill | [Day 5](docs/drops/day-05.zh-CN.md) | [`day5`](https://github.com/ZeshenTian/freeblock/tree/day5) |
| **Day 6** | ✅ 已开源 | 角色与世界互动注册表（`actions.js`、`room-interactions.js`）、无标记 3D 座椅与靠近锚点检测器（`affordance-detector.js`、`seat-solver.js`）及 `interactive-world-fixtures` AI Skill | [Day 6](docs/drops/day-06.zh-CN.md) | [`day6`](https://github.com/ZeshenTian/freeblock/tree/day6) |
| **Day 7** | ✅ 已开源 | 可驾驶玩家跑车（`player-vehicle.js`、`mercer-vehicle.js`）、6 车双向实时让行车流 AI（`street-traffic.js`）、大灯与双音鸣笛及 `drivable-street-traffic` AI Skill | [Day 7](docs/drops/day-07.zh-CN.md) | [`day7`](https://github.com/ZeshenTian/freeblock/tree/day7) |
| **Day 8** | ✅ 已开源 | 抢咖啡街头大乱斗导演（`god-director.js`）、10 人市民群演（`town-cast.js`）、3D 咖啡道具（`coffee-props.js`）、45° 上帝视角、头条小报、零素材音效（`town-sfx.js`）及 `street-chaos-director` AI Skill | [Day 8](docs/drops/day-08.zh-CN.md) | [`day8`](https://github.com/ZeshenTian/freeblock/tree/day8) |
| **Day 9** | ✅ 已开源 | World Studio v2（四城强拉差、4 档规模、正交时间×天气、2D/3D 店面点选）、**6 间全新可走入 MIT 精品真店**（共 9 间 + `[F]` 互动）、Blender `tools/shop-craft/` 造店管线与 `vibe-world-generator` AI Skill | [Day 9](docs/drops/day-09.zh-CN.md) | [`day9`](https://github.com/ZeshenTian/freeblock/tree/day9) |
| **Day 10** | ✅ 已发布 | 双语改城、画布编辑、热同步、单市民逛店、小雷达与进店隔音 | [Day 10](docs/drops/day-10.zh-CN.md) | v0.4.0 |

<details>
<summary><strong>第二章 · 活的市民（Day 11 – 21）</strong> — 点击展开</summary>

| 天数 | 状态 | 当日开源内容 | 更新详情 | 分支 |
| --- | --- | --- | --- | --- |
| **Day 11** | 🔜 即将开源 | 角色灵魂工作台：可迁移角色卡、性格特质与自主使用场景物件 | — | — |
| **Day 12** | 🔜 即将开源 | 模块化 3D 外貌工作台（体型五官滑条、模块化穿搭与染色） | — | — |
| **Day 13** | 🔜 即将开源 | 完整 Character Studio（`v0.5`）：外貌 + 灵魂 + 趣味预设与随机生成 | — | — |
| **Day 14** | 🔜 即将开源 | 街区内实时 3D 换装特写镜头与街头变装体验 | — | — |
| **Day 15** | 🔜 即将开源 | 28 套街头行走/手势动作库、分层融合与视线追踪 | — | — |
| **Day 16** | 🔜 即将开源 | 流式逐句语音、随时打断机制与 52 混合形状口型同步 | — | — |
| **Day 17** | 🔜 即将开源 | `<0.1s` 街头条件反射、防重叠 3D 气泡与完整全身互动演示 | — | — |
| **Day 18** | 🔜 即将开源 | 5 档社区关系图谱与防 OOC 人设守卫 | — | — |
| **Day 19** | 🔜 即将开源 | 社会属性与规则插件契约 *（可扩展槽位）* | — | — |
| **Day 20** | 🔜 即将开源 | 社会规则涌现剧场与回放 *（可扩展槽位）* | — | — |
| **Day 21** | 🔜 即将开源 | 14 位市民 60 FPS 活社区（`v0.7`）与完整双语界面 | — | — |

</details>

<details>
<summary><strong>第三章 · 涌现剧情与世界导演（Day 22 – 30）</strong> — 敬请期待 🔮</summary>

| 天数 | 状态 | 当日开源内容 | 更新详情 | 分支 |
| --- | --- | --- | --- | --- |
| **Day 22 – 30** | 🔜 即将开源 | 动态世界导演、传闻在市民间扩散与添油加醋、跨角色记忆连锁反应、可玩街区剧场与可分享世界种子（`Share Seed #42`） | — | — |

</details>

---

## 开源协议

Day 1 – Day 9（`v0.3.9`）全部原创代码、文档、Skill、Blender 造店脚本（`tools/shop-craft/`）与街区/9 间真店 `.glb` 资产均采用 [MIT License](LICENSE) 开源；开源许可向导 NPC 与动捕动作库（CC0 / CC BY / CMU）完整署名见 [ASSETS.md](ASSETS.md)。槽位、氛围、自动寻路、物理行走、街区互动、无标记交互点检测、驾驶车流、抢咖啡大乱斗与造城器规范见 [docs/SLOTS.md](docs/SLOTS.md)、[docs/ATMOSPHERE.md](docs/ATMOSPHERE.md#中文技术规范与接入说明)、[docs/AUTO-NAV.md](docs/AUTO-NAV.md#中文技术规范与接入说明)、[docs/MOVEMENT.md](docs/MOVEMENT.md#中文技术规范与接入说明)、[docs/INTERACTIONS.md](docs/INTERACTIONS.md)、[docs/affordance-detector.md](docs/affordance-detector.md)、[docs/DRIVING.md](docs/DRIVING.md)、[docs/COFFEE-HEIST.md](docs/COFFEE-HEIST.md) 与 [docs/WORLD-GENERATOR.md](docs/WORLD-GENERATOR.md)。
