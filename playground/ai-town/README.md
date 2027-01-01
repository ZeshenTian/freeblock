# FreeBlock 2.0 · 3D AI 小镇 / AI Town

2.0 版使用 Mercer Street 的道路、街具、车辆和街区楼群。九家店保留原有门位和室内。存档里的「花桥」对应主街斑马线。十名居民使用双桥镇网格和小镇的动作。车辆为固定街景。

人物网格已随项目打包，构建无需双桥镇源工程。可选的 `bake-cast.mjs` 仅用于从独立的双桥镇源工程重新导出。基础网格来源与授权见 [NOTICE.txt](NOTICE.txt)。

用 Node.js 22.13+ 在仓库根目录运行 `npm ci && npm run dev`。打开终端打印的地址。构建后的 `dist/ai-town.html` 是独立离线文件。默认英文，右上角可切换中文。建议手机横屏。

点居民姓名可收起或展开详情，镜头会继续跟随。点空地或按 Esc 逐层返回。右上角切换语言会保留当前居民、选项卡和对比结果。读档沿用当前语言，已有聊天记录保留原文。

## 找人和调整小镇

- 点「所有居民」看每个人的位置和行动。搜名字、地点或活动，点头像跟随并查看详情。点「聊聊」打开笔记本。
- 点「上帝模式 → 调整小镇」直接改岗位、日薪、早餐价、税率和每日补贴。小镇助手能查「镇库还有多少？」或预览「给每人补贴 2 元」，还可以接着说「改成 3 元」。一次只改一项，点「确认调整」后生效。补贴每天每人最多领一次，资金不足时停发。
- 在「账本」查看资金变化。撤回会回到最近一次干预前的时刻，包括期间的时间和事件。

## 先看阿达的一天

点「跟随阿达」，看她过花桥进面包店。打开「上帝模式 → 实验与存档」，把每家店改为 1 岗，从第一天清晨重演。「对比两种开局」推演相同种子的两种开局，「回到原局」回到首次重演前的时刻。三家雇主提供工作，六家休闲店上午 10 点开门。

- **在当前世界干预**　选人后改社交、信任或从镇库拨款。全镇岗位、日薪、早餐价、税率和补贴在上帝模式的调整小镇页。已接班的工钱锁定。最近一次干预可撤回。干预对照会从变更前后各自推演至次日收盘，两份结果均不写回现场。点动态或账目可查看事件来源。
- **走到第二天**　可以正常或六倍速观察，也可点「结束今天」。点击下一天继续。自动保存与手动保存分开，刷新回到自动存档并暂停。存档只在当前浏览器和站点有效，直接打开文件时取决于浏览器的本地存储权限。重开不覆盖手动存档。浏览器保留当天和前一天的详细记录以及有效政策来源。
- **对话与角色**　可用快捷问句或输入短句。居民可拒绝邀约，答应后第二天会在工作之外尝试赴约。展开「聊聊人生选择 · 导入性格」可导入 Soul Studio 导出的 JSON，仅取性格滑杆，映射到外向、野心、风险、利他、节俭和责任六项。姓名和聊天记录不会随卡导入。
- **家谱**　上帝模式的「实验与存档」里打开家谱，拖动年份，点父母、伴侣或子女查看经历。它基于当前人口、信任、岗位和余额做独立的年度推演。每年用代表性订单估算收支，规则包括成年、成家、亲属限制、退休、接班和遗产分配。不会把六十年的结果写回 3D 街景。

## English

Run `npm ci && npm run dev` with Node.js 22.13 or newer. English is the default. For Chinese add `?lang=zh` or use the language switch. Open the built `dist/ai-town.html` for a self-contained offline session.

Select a name to collapse or expand details while following a resident. Tap an empty spot or press Esc to go back one layer. Switching languages keeps your selection, tab and comparison. Chat history stays in its original language.

Open Residents to search names, activities or places. Select a portrait to follow someone. Open God Mode → Town to edit live settings, or type “Breakfast 2” and preview the change. Try “make it 4” to revise it before confirming. Undo restores the moment before your last change. Play & saves contains replays and the family register.

Follow Ada across Flower Bridge. In God Mode, replay the first morning with one slot per shop, compare both outcomes and restore the original. Three shops hire workers. Six leisure venues open at 10 am. For changes in the current world, edit policy or select a resident. Accepted wages are locked. Compare the latest intervention at the next day's close without changing the live town. Open individual receipts to inspect causes.

Use End day and Next day to continue. Automatic checkpoints resume paused. Manual saves are separate and local to this browser and origin. The browser retains two days of detailed receipts and active policy references. Choose Talk to make plans. Expand Life choices & Soul cards for more topics or to import traits. The family register projects up to 60 years from current relationships, jobs and balances, with representative annual orders and inheritance. Scrubbing a year leaves the 3D session unchanged.

## Model integration

The default policy is deterministic. No key, model or network is required. For an optional host adapter, set `globalThis.freeblockIntent` to an async function taking `(request, signal)` and returning `{intent}` from `request.choices`. The request includes only the speaker's state, recent private turns, player text and allowed choices. Only enable a provider with player consent. Keep credentials outside the client. Invalid output, timeouts and fast-forward use local rules. The simulation rechecks resources and records accepted results so forecasts and restores need no provider call.

Town requests use the same optional adapter with only `{topic:"town", text, lang, choices}`. The offline assistant uses a small bilingual example classifier and rules. It supports one change per request. Only a known intent can be suggested by the host. Values come from local parsing and range checks, and proposals always require confirmation. No hosted model is included.

## Verification

- `node --test playground/ai-town/*.test.mjs playground/ai-town/{sim,scene}/*.test.mjs`
- `npm run build:pages` then `node playground/ai-town/verify.mjs`, `node playground/ai-town/verify-life.mjs` `node playground/ai-town/verify-ui.mjs` and `node playground/ai-town/verify-town.mjs` with Chrome and Playwright. Set `FREEBLOCK_PLAYWRIGHT` to an installed package path if needed.
- Serve `dist-pages` on loopback and run `node playground/ai-town/verify-routes.mjs http://127.0.0.1:4173/` with its URL. Screenshots stay under `artifacts/fb2/`.
