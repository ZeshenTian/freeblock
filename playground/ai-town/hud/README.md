# FreeBlock 2.0 · Observer & Controls HUD (`playground/ai-town/hud/`)

Compact bilingual (`zh` / `en`) HUD for FreeBlock 2.0 (P0–P6).

## Public API

`playground/ai-town/hud/index.js` exports:

```js
export function mountHud(container, { onCommand, residentStyle } = {}) -> { render(frame, ui), dismissOverlay(), destroy() }
```

- Read-only consumer of `frame` (`{ day, time, ended, capacity, treasury?, price?, tax?, subsidy?, shops?, people, events }`) and `ui` (`{ selectedId, follow, speed, canRestore, canUndo?, canLoad?, lang?, notice?, comparison }`).
- Read capacity from the selected live capacity button. The former duplicate godBadge has been removed.
- Transparent root (`pointer-events: none`) so empty space clicks and drags pass through to the 3D scene layer.
- Residents and God Mode share one toolbar. Only one of these drawers opens at a time.
- Filters internal P0 simulation plumbing kinds (`choice`, `apply`, `depart`, `arrival`, `complete`, `evening`) and historical days (`e.day !== frame.day`) out of today's resident feed while using the complete `frame.events` graph (both `e.cause` and cross-day `e.policyCause`) for expandable causal-chain inspection.
- Focus-safe, scroll-safe, input-safe incremental DOM patching for 60fps `requestAnimationFrame` rendering.
- Scoped CSS injected dynamically via JS (`styles.js`) and reference-counted per document.

## Modules

- `index.js` — Main HUD controller, template, event delegation, and incremental DOM renderer.
- `format.js` — Pure read-only formatters, event filtering, full-graph causal-chain tracing (`cause` + `policyCause`), balance delta projection, resident profile projection (`memories`, 6-dim `traits`, directional `trust`), and ledger/shop aggregation.
- `i18n.js` — Bilingual `zh` / `en` UI dictionary and localized shop/trait/event labels.
- `styles.js` — Scoped CSS with responsive desktop (`1440×900`), landscape mobile (`844×390`), and narrow fallback (`<= 620px`) rules.
- `hud.test.mjs` — Zero-dependency unit + headless Chrome interactive E2E self-test.

## Commands Emitted via `onCommand`

P0 commands:
- `{ type: 'select', id: string | null }` — select resident (or `null` to close)
- `{ type: 'follow', enabled: boolean }` — toggle camera follow
- `{ type: 'speed', value: 0 | 1 | 6 }` — pause / 1× / 6×
- `{ type: 'replay', capacity: 1 | 2 }` — replay from Day 1 morning with 1 or 2 shop slots
- `{ type: 'compare' }` — request comparison (today's slots initially, or next-day intervention comparison when `ui.canUndo`)
- `{ type: 'dismissComparison' }` — close comparison card
- `{ type: 'restore' }` — restore original run

P1–P6 commands:
- `{ type: 'intervene', kind, value?, id?, target?, shop? }`:
  - `wage` (`shop`, `value`: 1..40), `capacity` (`value`: 1|2), `price` (`value`: 2..10), `tax` (`value`: 0..50), `subsidy` (`value`: 0..5)
  - `grant` (`id`, `value`: 1..50), `social` (`id`, `value`: 1..5), `trust` (`id`, `target`, `value`: -5..5)
  - `quit` (`id`, `shop?`), `start` (`id`, `shop`), `move` (`id`, `shop?`, `target?`), `bond` (`id`, `target`)
- `{ type: 'nextDay' }`, `{ type: 'finish' }`, `{ type: 'save' }`, `{ type: 'load' }`, `{ type: 'undo' }`
- `{ type: 'language' }`, `{ type: 'legacy' }`, `{ type: 'talk' }`
- `{ type: 'reset' }` (requires two-step inline confirmation)

## Self-Test

```sh
node playground/ai-town/hud/hud.test.mjs
```

Runs pure unit assertions plus real headless Chrome interactive verification at `1440×900` (desktop) and `844×390` (landscape mobile), checking zero viewport overflow, zero panel overlap, pointer pass-through, 60fps focus/input stability, causal tracing, bilingual UI, and all commands, saving verification screenshots into `artifacts/fb2/`.
