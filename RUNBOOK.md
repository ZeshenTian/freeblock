# FreeBlock 本地运行与验收

安装 Node.js 22.13 以上版本，运行 `npm ci && npm run dev`，按终端打印的端口打开页面。

- [四城九店](http://127.0.0.1:4173/?mode=studio&lang=zh&view=play&scale=town_3x3&seed=42&theme=tokyo_shibuya_rain) · [涩谷单街](http://127.0.0.1:4173/?mode=studio&lang=zh&view=play&scale=single_street&seed=42&theme=tokyo_shibuya_rain)
- WASD 移动，鼠标转向，F 互动，H 鸣笛，Esc 回建造。先洗衣再去街机厅，或先让座钟报时再去酒吧。详见[制作指南](docs/VIBE-WORLD-STUDIO.md)。
- 离线玩可先 `npm run build:pages`，将整个 dist-pages 目录复制到本机，运行 `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist-pages`。保留本地服务即可断外网。网页书签需要站点可达，包内没有离线缓存安装器。

## FreeBlock 2.0 · 默认入口与回归

已安装依赖后运行 `node playground/ai-town/build.mjs --serve`，打开终端打印的本地网址。也可以直接打开生成的 `dist/ai-town.html`。浏览器自动恢复上次进度并暂停。原主街用 `?mode=play`。运行 `node --test playground/ai-town/*.test.mjs playground/ai-town/{sim,scene}/*.test.mjs && npm run build:pages`，再运行 `node playground/ai-town/verify.mjs && node playground/ai-town/verify-life.mjs`。测试和操作见[试玩说明](playground/ai-town/README.md)。

## 开发回归

```sh
node --test scripts/test-*.mjs && npm run build
node tools/shop-craft/check-shop-style.mjs
```

实机基准使用 Apple Silicon、Chrome、Playwright 和 ffmpeg。可在仓库外安装 Playwright，将 FREEBLOCK_PLAYWRIGHT 指向其绝对模块路径。保持供电、浏览器版本、显示刷新率和系统负载相近，关闭其他 GPU 测试。

| 命令参数 | 运行范围 |
| --- | --- |
| --phase 1 | 两家样板店 48 张白天和夜雨图，四城同店进出视频 |
| --phase 2 | 九店图、36 次进出与互动、12 种天气时段、10 轮编辑回归 |
| --phase 3 | 出生点实走和四城双任务 |
| --phase 4 | 控制、主街双后端、全新独立导出和双静态包断外网检查 |
| --functional | 串行运行各项功能回归和录屏，无需历史基线 |
| --benchmark | 仅本版性能和 104 张截图，与已冻结基线比较 |
| --all | 性能、截图及全部功能回归 |

运行 `node scripts/verify-street.mjs --functional`。命令输出目录在 artifacts/street，与性能采样分开。摄像机对照和逐店测试会从门口摆位，journey.mp4 从出生点走完全程。录屏无声，音序测试检查浏览器音频节点，听感另验。

历史性能基线只采一次。在同机的独立干净检出 `b579dff` 安装依赖后运行 `node scripts/verify-street.mjs --baseline`，将生成的 artifacts/street/baseline 保留到当前检出相同位置。已有基线不要覆盖。运行 `node scripts/verify-street.mjs --all`，看 report.json、comparison.json 与 metrics.json。性能按每城三轮中位数，p95 帧间隔和包大小最多增加 10%，峰值绘制与就绪时间最多增加 15%。

## Day 11 角色工作台

`npm ci && npm run dev` 后打开终端地址加 `?mode=studio&soul=1&lang=zh`。本机 Ollama 已安装模型时，用 `FREEBLOCK_SOUL_MODEL=ollama OLLAMA_MODEL=qwen2.5:0.5b npm run dev`。也支持显式注入 OPENCODE_API_KEY 的 Go 套餐，二者并存时默认 Go。发送会提交预览所列记忆和对话到所选提供商。仅回环开发服提供试聊，静态站和未配置环境不生成回复。

在空目录名下运行 `node scripts/export-soul-studio.mjs --out artifacts/day11/demo`，再带同一路径加 `--check`。进入该目录执行 `npm ci && npm test && npm run dev`。重做实验时先固定种子和玩家距离，再看物件是否实际变化。合批后源 model 会隐藏，判断物件移除时需同时看渲染替身与节点状态。回归见 scripts/test-soul-life.mjs。

## Character Studio

Run `npm ci && npm run dev` and follow the Character Studio link on the street or open `/character.html`. Run `node scripts/qa-character-review.mjs` with Chrome and Playwright available (set `FREEBLOCK_PLAYWRIGHT` to the module path and `CHARACTER_PORT` if the port differs from 4173). Check `artifacts/character-review/` for images and the restored card.

To prepare a clean standalone tree, choose a fresh folder under `artifacts/standalone/` and run from the repository root.

```sh
node scripts/export-character-studio.mjs --out artifacts/standalone/preview
cd artifacts/standalone/preview
npm ci && npm test && npm run build
npm run dev
```

The export follows the editor import graph and checks model hashes against the shared manifest. Review the diff against the standalone repository before updating it. The export never overwrites an existing directory.

## Behavior Studio & Multi-Generation Simulator (v1.0)

- **Behavior Studio**: Run `npm run dev` and open `/behavior.html?lang=en` or `/behavior.html?lang=zh`. Pure procedural Three.js scene + deterministic zero-LLM causal engine (`src/lake/life/` + `src/behavior/`). Unit tests: `node --test scripts/test-behavior-studio.mjs`.
- **Multi-Generation Simulator**: Open `/generations/?lang=en` or `/generations/?lang=zh` (served directly from `examples/generations/`, copied to `dist-pages/generations/` on `npm run build:pages`). Zero external dependencies. Unit tests: `node --test scripts/test-generations.mjs`.
- **Full v1.0 acceptance**: `node --test scripts/test-*.mjs && npm run build:pages`.
