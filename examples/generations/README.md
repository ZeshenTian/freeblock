# FreeBlock Multi-Generation Town Simulator / 多代小镇模拟器

A zero-dependency, deterministic 60+ year life & multi-generation town simulation example. Time advances through daily actions, sleep, or multi-decade fast-forward—settling schooling, careers, shop ownership, family bonds, retirement, inheritance, and generational handoff entirely on local rules with no API key required.

零外部依赖的确定性 60 年+ 多代人生模拟器示例：通过日常行动、过夜结算或跨十年快进，纯本地规则驱动求学、择业、开店、成家、退休、立遗嘱与下一代接班，无需任何 API Key。

## Run Locally / 本地运行

- From repository root: `npm run dev`, then open `/generations/?lang=en` or `/generations/?lang=zh`.
- Static Pages bundle: `npm run build:pages` copies this folder to `dist-pages/generations/` (subpath-safe).
- Deterministic test suite: `node --test scripts/test-generations.mjs`.

## Files / 文件说明

- `story.js` — Civil calendar, life stages, major crossroads, inheritance, and `nextGeneration()` handoff.
- `game.js` — Daily schedules, autonomous fast-forward planner (`run`), monthly bills, and event ledger.
- `town.js` — Procedural SVG riverside panorama driven by hour, season, age, and family state.
- `i18n.js` — English / Chinese (`?lang=en|zh`) localization layer.
- `app.js` + `style.css` + `index.html` — Standalone native ES module UI (no bundler required).
