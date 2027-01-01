# Changelog

All notable milestones in **FreeBlock** are documented here.

## [2.0.0] — 3D AI Town on Mercer Street

- Follow residents into shops, make plans with them, and inspect the events behind their choices.
- Change hiring rules and replay the day to compare jobs, earnings and encounters.
- Play in English or Chinese online or from the standalone HTML. The default simulation runs locally with rule-based dialogue.
- Open the previous Mercer demo with `?mode=play`. Studio remains available at `?mode=studio`.

## [1.0.0] — Next-Gen Open-Source 3D AI Town (Milestone Release)

- **Behavior Studio (`/behavior.html`)**: Integrated the zero-LLM causal social simulator with 6 autonomous residents, 21 tunable day-one parameters, 8 behavior categories, counterfactual experiment presets (including Flower Bridge Invite & Bread Price Experiment), click-to-trace causal graphs, shareable URL/JSON recipes, and full English/Chinese (`?lang=en|zh`) UI.
- **Multi-Generation Town Simulator (`/generations/`)**: Added a standalone 60+ year deterministic life & multi-generation simulator (`examples/generations/`) with daily scheduling, multi-decade fast-forward, career/family crossroads, wills & inheritance, lineage tracking, generational handoffs, and bilingual (`?lang=en|zh`) UI.
- **Engineering & Community Release**:
  - Added GitHub Actions CI (`.github/workflows/ci.yml`) running the full `node --test scripts/test-*.mjs` suite and `npm run build:pages` on Node 22.
  - Added deterministic tests `scripts/test-behavior-studio.mjs` and `scripts/test-generations.mjs`.
  - Rewrote bilingual `README.md` / `README.zh-CN.md` with 5 zero-API-key live links, comparison table, 5-layer architecture, and maintenance statement.
  - Added `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, and GitHub issue templates.

## [0.4.5] — Day 16 · Character Studio

- Shipped the standalone 3D Character Studio (`/character.html`) with 50 facial/body/wardrobe sliders, lighting & pose presets, PNG portrait capture, and portable V3 JSON character cards.
- Added standalone exporter (`scripts/export-character-studio.mjs`) and audited asset manifest checks.

## [0.4.0] — Day 11 · Soul Studio

- Shipped Soul Studio (`/?mode=studio&soul=1`) for deterministic personality A/B street replays on fixed seeds.
- Added optional local Ollama / API chat preview in the loopback dev server while keeping static Pages builds 100% zero-API-key.
- Pinned all public binary assets with SHA-256 verification (`scripts/test-soul-assets.mjs`).

## [0.3.0] — Day 10 · World Studio

- Shipped World Studio (`/?mode=studio&view=build`) with 4 city themes (New York, Shibuya, Coast, Chinatown), 9 MIT-licensed walk-in boutique shops, blueprint save/load, and standalone World Studio export (`scripts/export-world-studio.mjs`).

## [0.1.0] — Day 1 · Mercer Street 3D District

- Initial open-source release of Mercer Street: WebGPU/WebGL2 3D street, Rapier3D physics, vehicle traffic, autonomous walking & navigation, coffee heist interactions, and live street tabloid.
