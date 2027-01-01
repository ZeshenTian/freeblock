# FreeBlock

[![CI](https://github.com/ZeshenTian/freeblock/actions/workflows/ci.yml/badge.svg)](https://github.com/ZeshenTian/freeblock/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

[English](README.md) · [更新日志](CHANGELOG.md) · [20 秒实机预告片](https://github.com/ZeshenTian/freeblock/releases/download/v0.1/freeblock-teaser-zh.mp4)

## FreeBlock 2.0 · 浏览器 3D AI 小镇

[在线试玩 2.0](https://zeshentian.github.io/freeblock/?lang=zh)

点一个居民看她今天为什么出门。跟着阿达穿过 Mercer 主街，试试让面包店少招一个人，看看她会去哪里，又会遇见谁。

在 Node.js 22.13+ 运行 `npm ci && npm run dev`，打开终端里的本机地址。默认英文，用 `?lang=zh` 切中文。构建后单独打开 `dist/ai-town.html` 即可离线玩。居民决策与对话默认使用本地规则，无需密钥。进度只保存在当前浏览器。[操作与存档说明](playground/ai-town/README.md)

本地旧入口仍可用，Mercer 主街 `?mode=play`，世界编辑器 `?mode=studio`，灵魂工作台 `?mode=studio&soul=1`。下表为既有线上版本。

### 旧版在线体验

| 工作台 / 场景 | 在线入口 | 核心体验 |
| --- | --- | --- |
| **1. Mercer 3D 主街** | **[进入 Mercer 主街](https://zeshentian.github.io/freeblock/?mode=play&lang=zh)** | 触发全街咖啡追逐、车流避让、自动寻路与实时街头小报 |
| **2. World Studio 造城** | **[打开 World Studio](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=zh)** | 切换纽约/涩谷/滨海/唐人街四城风格，摆放 9 家可进入商铺并即刻试玩 |
| **3. Character Studio 捏人** | **[打开捏人工作台](https://zeshentian.github.io/freeblock/character.html)** | 50 个滑杆精调五官身材与服装配色，导出可复用的 PNG 与 JSON 角色卡 |
| **4. Behavior Studio 行为因果** | **[打开行为工作台](https://zeshentian.github.io/freeblock/behavior.html?lang=zh)** | 调节 21 项经济/社交/个人参数，观察 6 位居民行为分叉并一键回溯因果链 |
| **5. Multi-Generation 60 年模拟** | **[打开多代小镇模拟](https://zeshentian.github.io/freeblock/generations/?lang=zh)** | 快进 60 年+，经历求学、择业、开店、成家、立遗嘱与下一代接班传承 |
| **+ Soul Studio 性格对照** | **[打开灵魂工作台](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=zh)** | 固定种子 42 做性格变量对照实验（本地开发服可接入 Ollama / 云端模型试聊） |

[![暮色中，黄色轿车驶过 Mercer 主街](docs/media/street-dusk.jpg)](https://zeshentian.github.io/freeblock/?mode=play&lang=zh)

---

## 为什么是 FreeBlock：对比传统 2D AI Town

| 维度 | 传统 2D AI Town | FreeBlock v1.0 |
| --- | --- | --- |
| **空间体验** | 2D 俯视像素格子 | **3D 可进入街区与 9 家室内商铺**（WebGPU / WebGL2） |
| **运行成本** | 持续调用昂贵的云端 LLM API | **零 API Key 确定性内核**，纯浏览器本地离线可跑 |
| **可解释性** | 黑盒 Prompt 链路，难以复现 | **21 项参数反事实重跑**，每条行为支持点击查看完整因果链 |
| **时间尺度** | 单日循环 | **60 年+ 长周期演化**，包含职业转折、衰老、遗嘱与多代接班 |
| **创作工具** | 手改 JSON / 代码 | **四大可视化工作台**（世界/捏人/灵魂/行为）+ 独立 MIT 子仓 |

---

## 四大工作台与长周期模拟

| [World Studio · 搭街区](https://zeshentian.github.io/freeblock/?mode=studio&view=build&lang=zh) | [Character Studio · 捏角色](https://zeshentian.github.io/freeblock/character.html) |
| --- | --- |
| ![九家都能走进去的店铺](docs/media/day10-nine-shops.jpg) | ![在捏人工作台调整五官](docs/media/character-editor.jpg) |
| 在纽约、涩谷、滨海、唐人街四种街景中自由替换 9 家 MIT 开源室内店铺，保存并分享街区蓝图。（[编辑指南](docs/VIBE-WORLD-STUDIO.md) · [独立仓](https://github.com/ZeshenTian/world-studio)） | 用 50 个滑杆捏脸换装，切换棚拍灯光与姿态，导出高清 PNG 肖像或可二次编辑的 JSON 角色卡。（[捏人教程](docs/drops/day-16.zh-CN.md) · [独立仓](https://github.com/ZeshenTian/character-studio)） |

| [Soul Studio · 性格对照](https://zeshentian.github.io/freeblock/?mode=studio&soul=1&lang=zh) | Behavior Studio 与 60 年多代模拟 |
| --- | --- |
| ![阿音走到点唱机前](docs/media/day11-street.jpg) | **纯代码程序化渲染 + 零 LLM 确定性规则。** 在 [Behavior Studio](https://zeshentian.github.io/freeblock/behavior.html?lang=zh) 调高面包单价或调低信任度，即时看到 8 类行为系统与因果链分叉；在 [多代小镇模拟](https://zeshentian.github.io/freeblock/generations/?lang=zh) 快进 60 年并把家谱与相册交给下一代。 |
| 固定种子 42，只把阿音的好奇心从 96 改成 0，直观对比性格如何改变街头决策。（[指南](docs/drops/day-11.zh-CN.md)） | 100% 确定性复现、离线可玩，全部纳入 `node --test` 单测保护。 |

---

## 5 层架构与二开切入点

```text
+-----------------------------------------------------------------------+
| 5. 可视化工作台层       World / Character / Soul / Behavior / 多代 UI |
+-----------------------------------------------------------------------+
| 4. 长周期与规则引擎     60 年多代引擎 (examples/generations)          |
|                         零 LLM 因果社会引擎 (src/lake/life)           |
+-----------------------------------------------------------------------+
| 3. 自主行为与导演层     自动寻路、交互检测、车流系统、室内事件        |
+-----------------------------------------------------------------------+
| 2. 3D 渲染与物理层      Three.js (WebGPU/WebGL2)、Rapier3D、Meshopt   |
+-----------------------------------------------------------------------+
| 1. 开源便携资产层       MIT 街区商铺 GLB、角色与动作¹、JSON 蓝图   |
+-----------------------------------------------------------------------+
```

¹ 第三方角色和动作素材包含 CC0、CC BY 及 CMU 素材。再分发前请核对[署名与使用条件](ASSETS.md)。

**推荐二开方向：**
- **替换或新增 3D 店铺**：将 Meshopt 压缩后的 `.glb` 放入 `public/worlds/assets/shops/` 并在 `public/worlds/room-catalog.json` 注册门洞与座位（详见[世界生成指南](docs/WORLD-GENERATOR.md)）。
- **接入本地或云端大模型**：使用 `FREEBLOCK_SOUL_MODEL=ollama OLLAMA_MODEL=qwen2.5:0.5b npm run dev` 或配置 `OPENCODE_API_KEY`，即可在 Soul Studio 启用实时对话（详见[运行手册](RUNBOOK.md)）。
- **复用因果行为内核**：直接引入 `src/lake/life/town.js` 与 `src/lake/life/settings.js`，零外部依赖即可在 Node.js 或任意前端项目运行确定性社会模拟。

---

## 本地运行

需要 **Node.js ≥ 22.13**。

```sh
git clone https://github.com/ZeshenTian/freeblock.git
cd freeblock
npm ci
npm run dev
```

| 本地入口 | 路径 |
| --- | --- |
| Mercer 主街 | `/?lang=zh` |
| World Studio 造城 | `/?mode=studio&view=build&lang=zh` |
| Character Studio 捏人 | `/character.html` |
| Behavior Studio 行为因果 | `/behavior.html?lang=zh` |
| Multi-Generation 60 年模拟 | `/generations/?lang=zh` |
| Soul Studio 性格对照 | `/?mode=studio&soul=1&lang=zh` |

运行 `node --test scripts/test-*.mjs` 执行全量确定性单测；运行 `npm run build:pages` 生成自包含静态站至 `dist-pages/`。详细验收步骤见 [RUNBOOK.md](RUNBOOK.md)。

---

## 维护状态与开源协议

**`v1.0.0` 为 FreeBlock 开源里程碑收官版。** 核心功能已全部稳定并完整交付，代码与原创建筑模型采用 [MIT 协议](LICENSE)开源（第三方 CC0/CC-BY 资产署名见 [ASSETS.md](ASSETS.md)），欢迎 Fork 二开、魔改街区或复用行为内核。后续仓库仅接收 **Bug 修复与安全修复 PR**（详见 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [SECURITY.md](SECURITY.md)）。

### 衍生作品展示 — 《双桥人生 / Twinbridge》

基于 FreeBlock 探索的开放式小镇与确定性模拟理念，完整商业作品 **《双桥人生 / Twinbridge》** 正在独立孵化与开发中，将带来更丰富的美术表现、更深度的社会关系与长线剧情体验，敬请期待后续公开消息。
