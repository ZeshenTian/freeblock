// Scoped CSS injection for the FreeBlock 2.0 warm cream compact game HUD.

export const HUD_STYLE_ATTR = 'data-fb2-hud-style';

const styleRefCounts = new WeakMap();

const HUD_CSS = `
[data-fb2-hud] {
  --fb2-cream: #fffefa;
  --fb2-cream-solid: #fff;
  --fb2-cream-soft: #f2f3ef;
  --fb2-cream-hover: #e8ede9;
  --fb2-border: #1b32211c;
  --fb2-border-strong: #1b322130;
  --fb2-ink: #181b19;
  --fb2-ink-muted: #606660;
  --fb2-sage: #2d6651;
  --fb2-sage-hover: #245342;
  --fb2-sage-soft: rgba(45, 102, 81, 0.12);
  --fb2-amber: var(--fb2-sage);
  --fb2-amber-hover: var(--fb2-sage-hover);
  --fb2-amber-ink: var(--fb2-sage);
  --fb2-amber-soft: var(--fb2-sage-soft);
  --fb2-amber-border: rgba(45, 102, 81, 0.32);
  --fb2-danger: #b54533;
  --fb2-danger-hover: #963626;
  --fb2-danger-soft: rgba(181, 69, 51, 0.12);
  --fb2-coin-bg: #f1f4ef;
  --fb2-coin-ink: #285544;
  --fb2-energy-high: #3f825c;
  --fb2-energy-mid: #c68324;
  --fb2-energy-low: #c15039;
  --fb2-shadow: 0 4px 10px rgba(56, 37, 16, 0.14);
  --fb2-shadow-sm: 0 2px 8px rgba(56, 37, 16, 0.12);
  --fb2-pad: 16px;
  --fb2-top-h: 44px;

  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
  background: transparent;
  color: var(--fb2-ink);
  font-family: Geist, system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 1.4;
  -webkit-font-smoothing: antialiased;
  z-index: 20;
}

[data-fb2-hud],
[data-fb2-hud] *,
[data-fb2-hud] *::before,
[data-fb2-hud] *::after {
  box-sizing: border-box;
}

[data-fb2-hud] [hidden] {
  display: none !important;
}

[data-fb2-hud] button,
[data-fb2-hud] select,
[data-fb2-hud] input {
  font: inherit;
  color: inherit;
}

[data-fb2-hud] button {
  border: 1px solid transparent;
  background: transparent;
  cursor: pointer;
  padding: 0;
  margin: 0;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 100ms ease, box-shadow 140ms ease;
}

[data-fb2-hud] button:active:not(:disabled) {
  transform: translateY(0.5px);
}

[data-fb2-hud] button:focus-visible,
[data-fb2-hud] select:focus-visible,
[data-fb2-hud] input:focus-visible {
  outline: 2px solid var(--fb2-amber);
  outline-offset: 2px;
}

[data-fb2-hud] button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* Top bar */
[data-fb2-hud] .fb2-top-bar {
  position: absolute;
  top: var(--fb2-pad);
  left: var(--fb2-pad);
  right: var(--fb2-pad);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}

[data-fb2-hud] .fb2-top-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  pointer-events: none;
  flex: none;
}

[data-fb2-hud] .fb2-pill {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: var(--fb2-top-h);
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--fb2-cream);
  border: 1px solid var(--fb2-border);
  box-shadow: var(--fb2-shadow-sm);
  backdrop-filter: blur(12px) saturate(1.15);
  -webkit-backdrop-filter: blur(12px) saturate(1.15);
  min-width: 0;
}

[data-fb2-hud] .fb2-clock-group {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-icon {
  width: 14px;
  height: 14px;
  flex: none;
  display: block;
}

[data-fb2-hud] .fb2-day {
  font-size: 12px;
  font-weight: 600;
  color: var(--fb2-ink-muted);
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-period {
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--fb2-amber-soft);
  color: var(--fb2-amber-ink);
  font-size: 11px;
  font-weight: 600;
}

[data-fb2-hud] .fb2-time {
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-ended-badge {
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(116, 90, 62, 0.14);
  color: var(--fb2-ink-muted);
  font-size: 11px;
  font-weight: 600;
}

[data-fb2-hud] .fb2-nextday-pill {
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--fb2-amber);
  border: 1px solid var(--fb2-amber-hover);
  color: #fffaf0;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-nextday-pill:hover {
  background: var(--fb2-amber-hover);
}

[data-fb2-hud] .fb2-divider {
  width: 1px;
  height: 18px;
  background: var(--fb2-border);
  flex: none;
}

/* Speed segmented control */
[data-fb2-hud] .fb2-speed-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

[data-fb2-hud] .fb2-speed-btn {
  min-width: 34px;
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--fb2-ink-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-speed-btn:hover {
  background: rgba(255, 255, 255, 0.65);
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-speed-btn[aria-pressed="true"] {
  background: var(--fb2-sage);
  color: #fffaf0;
  box-shadow: 0 1px 3px rgba(45, 102, 81, 0.3);
}

/* Language chip */
[data-fb2-hud] .fb2-lang-btn {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 38px;
  height: var(--fb2-top-h);
  padding: 0 11px;
  border-radius: 999px;
  background: var(--fb2-cream);
  border: 1px solid var(--fb2-border);
  color: var(--fb2-ink);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: var(--fb2-shadow-sm);
  backdrop-filter: blur(12px) saturate(1.15);
  -webkit-backdrop-filter: blur(12px) saturate(1.15);
}

[data-fb2-hud] .fb2-lang-btn:hover {
  background: var(--fb2-cream-soft);
  border-color: var(--fb2-border-strong);
}

/* Prominent Tool Drawer / God Mode trigger */
[data-fb2-hud] .fb2-god-trigger {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: var(--fb2-top-h);
  padding: 6px 12px 6px 13px;
  border-radius: 999px;
  background: var(--fb2-cream);
  border: 1.5px solid var(--fb2-amber-border);
  color: var(--fb2-amber-ink);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  box-shadow: var(--fb2-shadow-sm);
}

[data-fb2-hud] .fb2-god-trigger:hover {
  background: var(--fb2-cream-hover);
  border-color: var(--fb2-amber);
}

[data-fb2-hud] .fb2-god-trigger[aria-expanded="true"] {
  background: var(--fb2-amber);
  border-color: var(--fb2-amber-hover);
  color: #fffaf0;
  box-shadow: var(--fb2-shadow-sm);
}

/* Center-top floating notice pill (sits in the gap between left and right docks) */
[data-fb2-hud] .fb2-notice {
  position: absolute;
  top: calc(var(--fb2-pad) + var(--fb2-top-h) + 8px);
  left: 50%;
  transform: translateX(-50%);
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: min(420px, calc(100% - 690px));
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(44, 35, 25, 0.88);
  border: 1px solid rgba(253, 248, 238, 0.2);
  color: #fffaf0;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  box-shadow: var(--fb2-shadow-sm);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

[data-fb2-hud] .fb2-notice-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f4b768;
  flex: none;
}

[data-fb2-hud] .fb2-notice-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Shared floating card surface */
[data-fb2-hud] .fb2-card {
  pointer-events: auto;
  background: var(--fb2-cream);
  border: 1px solid var(--fb2-border);
  border-radius: 16px;
  box-shadow: var(--fb2-shadow);
  backdrop-filter: blur(14px) saturate(1.15);
  -webkit-backdrop-filter: blur(14px) saturate(1.15);
  color: var(--fb2-ink);
}

/* Shared segmented tab bar */
[data-fb2-hud] .fb2-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  flex: none;
}

[data-fb2-hud] .fb2-tab-btn {
  height: 26px;
  padding: 0 4px;
  border-radius: 8px;
  font-size: 11.5px;
  font-weight: 700;
  color: var(--fb2-ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

[data-fb2-hud] .fb2-tab-btn:hover {
  color: var(--fb2-ink);
  background: rgba(255, 255, 255, 0.55);
}

[data-fb2-hud] .fb2-tab-btn[aria-selected="true"] {
  background: var(--fb2-sage-soft);
  color: var(--fb2-sage-hover);
}

/* Click-resident hint pill */
[data-fb2-hud] .fb2-hint {
  position: absolute;
  left: 50%;
  bottom: var(--fb2-pad);
  transform: translateX(-50%);
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px 4px 16px;
  border-radius: 999px;
  background: rgba(253, 248, 238, 0.9);
  border: 1px solid var(--fb2-border);
  box-shadow: var(--fb2-shadow-sm);
  color: var(--fb2-ink-muted);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  max-width: calc(100% - 28px);
}

[data-fb2-hud] .fb2-hint button {
  pointer-events: auto;
  padding: 4px 8px;
  border-radius: 999px;
  margin: 0;
  min-height: 32px;
  background: var(--fb2-sage);
  color: #fffaf0;
  font-weight: 600;
}

[data-fb2-hud] .fb2-hint button:hover {
  background: var(--fb2-sage-hover);
}

[data-fb2-hud] .fb2-session-actions {
  display: flex;
  gap: 8px;
}
[data-fb2-hud] .fb2-session-actions button { flex: 1 1 0; }
[data-fb2-hud] .fb2-fold {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  min-width: 0;
  gap: 4px;
  border-radius: 8px;
}
[data-fb2-hud] .fb2-fold:hover { color: var(--fb2-sage); }
[data-fb2-hud] .fb2-fold[aria-expanded="false"] svg { transform: rotate(180deg); }
[data-fb2-hud] .fb2-person-card:has(.fb2-fold[aria-expanded="false"]) > :not(.fb2-card-head),
[data-fb2-hud] .fb2-person-card:not(:has([data-person-tab="events"][aria-selected="true"])) > .fb2-facts {
  display: none;
}
[data-fb2-hud] .fb2-person-card > .fb2-person-meta-row {
  justify-content: space-between;
  margin-top: -4px;
}
[data-fb2-hud] .fb2-person-card > .fb2-person-meta-row .fb2-person-place {
  white-space: normal;
}
[data-fb2-hud] .fb2-god-badge { color: var(--fb2-ink-muted); font-size: 12px; }
[data-fb2-hud] .fb2-scope { display: flex; align-items: baseline; gap: 8px; }

/* Resident card (left dock) */
[data-fb2-hud] .fb2-person-card {
  position: absolute;
  top: calc(var(--fb2-pad) + var(--fb2-top-h) + 8px);
  left: var(--fb2-pad);
  width: 328px;
  max-width: calc(100% - (var(--fb2-pad) * 2));
  max-height: calc(100% - var(--fb2-top-h) - (var(--fb2-pad) * 2) - 12px);
  display: flex;
  flex-direction: column;
  padding: 16px;
  gap: 12px;
}

[data-fb2-hud] .fb2-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex: none;
}

[data-fb2-hud] .fb2-person-ident {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-person-name-row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

[data-fb2-hud] .fb2-person-name {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--fb2-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-person-age {
  font-size: 11px;
  font-weight: 600;
  color: var(--fb2-ink-muted);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-person-meta-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

[data-fb2-hud] .fb2-person-place {
  font-size: 12px;
  color: var(--fb2-ink-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-job-chip {
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  height: 18px;
  border-radius: 999px;
  background: var(--fb2-sage-soft);
  color: var(--fb2-sage);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  flex: none;
}

[data-fb2-hud] .fb2-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

[data-fb2-hud] .fb2-talk-btn,
[data-fb2-hud] .fb2-follow-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--fb2-cream-soft);
  border: 1px solid var(--fb2-border-strong);
  color: var(--fb2-ink);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-talk-btn:hover,
[data-fb2-hud] .fb2-follow-btn:hover {
  background: var(--fb2-cream-hover);
}

[data-fb2-hud] .fb2-talk-btn {
  background: var(--fb2-amber-soft);
  border-color: var(--fb2-amber-border);
  color: var(--fb2-amber-ink);
}

[data-fb2-hud] .fb2-talk-btn:hover {
  background: var(--fb2-cream-hover);
}

[data-fb2-hud] .fb2-follow-btn[aria-pressed="true"] {
  background: var(--fb2-sage);
  border-color: var(--fb2-sage);
  color: #fffaf0;
}

[data-fb2-hud] .fb2-close-btn {
  width: 28px;
  height: 28px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--fb2-cream-soft);
  border: 1px solid rgba(116, 90, 62, 0.14);
  color: var(--fb2-ink-muted);
  font-size: 16px;
  line-height: 1;
}

[data-fb2-hud] .fb2-close-btn:hover {
  background: var(--fb2-cream-hover);
  color: var(--fb2-ink);
}

/* Vitals row */
[data-fb2-hud] .fb2-vitals {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  flex: none;
}

[data-fb2-hud] .fb2-vital-box {
  padding: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
}

[data-fb2-hud] .fb2-vital-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

[data-fb2-hud] .fb2-vital-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--fb2-ink-muted);
}

[data-fb2-hud] .fb2-vital-value {
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-vital-value.is-cash {
  color: var(--fb2-coin-ink);
}

[data-fb2-hud] .fb2-energy-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: rgba(116, 90, 62, 0.15);
  overflow: hidden;
}

[data-fb2-hud] .fb2-energy-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--fb2-energy-high);
  transition: width 180ms ease, background-color 180ms ease;
}

[data-fb2-hud] .fb2-energy-fill[data-level="mid"] {
  background: var(--fb2-energy-mid);
}

[data-fb2-hud] .fb2-energy-fill[data-level="low"] {
  background: var(--fb2-energy-low);
}

/* Status fields */
[data-fb2-hud] .fb2-facts {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: none;
}

[data-fb2-hud] .fb2-fact-row {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  gap: 8px;
  align-items: baseline;
}

[data-fb2-hud] .fb2-fact-row dt {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  color: var(--fb2-ink-muted);
}

[data-fb2-hud] .fb2-fact-row dd {
  margin: 0;
  font-size: 12.5px;
  color: var(--fb2-ink);
  word-break: break-word;
}

[data-fb2-hud] .fb2-action-dd {
  display: inline-flex;
  align-items: flex-start;
  gap: 4px;
  font-weight: 600;
}

[data-fb2-hud] .fb2-moving-dot {
  width: 6px;
  height: 6px;
  margin-top: 4px;
  border-radius: 50%;
  background: var(--fb2-sage);
  flex: none;
}

/* Scrollable body inside Resident Card / Tool Drawer tabs */
[data-fb2-hud] .fb2-panel-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  flex: 1 1 auto;
  overflow-y: auto;
  padding-right: 2px;
  scrollbar-width: thin;
  scrollbar-color: rgba(116, 90, 62, 0.28) transparent;
}

/* Resident events */
[data-fb2-hud] .fb2-events-section {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 0;
  flex: 1 1 auto;
}

[data-fb2-hud] .fb2-section-title {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  color: var(--fb2-ink-muted);
  letter-spacing: 0.03em;
}

[data-fb2-hud] .fb2-events-list {
  margin: 0;
  padding: 0 4px 0 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  min-height: 44px;
  max-height: 288px;
  scrollbar-width: thin;
  scrollbar-color: rgba(116, 90, 62, 0.28) transparent;
}

[data-fb2-hud] .fb2-event-item {
  padding: 8px 0;
  border-bottom: 1px solid var(--fb2-border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-event-item[data-has-trace="true"] {
  cursor: pointer;
}

[data-fb2-hud] .fb2-event-item[data-has-trace="true"]:hover {
  border-color: var(--fb2-amber-border);
  background: var(--fb2-cream-soft);
}

[data-fb2-hud] .fb2-event-main {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

[data-fb2-hud] .fb2-event-time {
  font-size: 11px;
  font-weight: 700;
  color: var(--fb2-ink-muted);
  font-variant-numeric: tabular-nums;
  flex: none;
}

[data-fb2-hud] .fb2-event-text {
  font-size: 12px;
  color: var(--fb2-ink);
  flex: 1 1 auto;
  min-width: 0;
  word-break: break-word;
}

[data-fb2-hud] .fb2-event-amount {
  font-size: 11px;
  font-weight: 700;
  color: var(--fb2-coin-ink);
  background: var(--fb2-coin-bg);
  padding: 0 5px;
  border-radius: 999px;
  font-variant-numeric: tabular-nums;
  flex: none;
}

[data-fb2-hud] .fb2-event-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-left: 40px;
}

[data-fb2-hud] .fb2-event-cause {
  font-size: 11px;
  color: var(--fb2-ink-muted);
  overflow-wrap: anywhere;
  flex: 1 1 auto;
  min-width: 0;
}

[data-fb2-hud] .fb2-event-delta {
  font-size: 11px;
  font-weight: 700;
  color: var(--fb2-sage);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  flex: none;
}

[data-fb2-hud] .fb2-trace-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--fb2-sage-soft);
  color: var(--fb2-amber-ink);
  font-size: 10px;
  font-weight: 700;
  flex: none;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-trace-btn:hover {
  background: rgba(189, 99, 34, 0.22);
}

/* Expandable full causal chain */
[data-fb2-hud] .fb2-trace-box {
  margin-top: 3px;
  padding: 6px 7px;
  border-radius: 8px;
  background: rgba(253, 248, 238, 0.88);
  border: 1px dashed var(--fb2-amber-border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-trace-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-trace-step {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 3px 5px;
  padding-left: 10px;
  font-size: 11px;
  line-height: 1.35;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-trace-step::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 5px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--fb2-amber);
}

[data-fb2-hud] .fb2-trace-kind {
  font-size: 10px;
  font-weight: 700;
  padding: 0 4px;
  border-radius: 4px;
  background: var(--fb2-cream-soft);
  color: var(--fb2-ink-muted);
  flex: none;
}

[data-fb2-hud] .fb2-trace-step[data-policy="true"] .fb2-trace-kind {
  background: var(--fb2-amber-soft);
  color: var(--fb2-amber-ink);
}

[data-fb2-hud] .fb2-event-policy {
  font-size: 11px;
  font-weight: 600;
  color: var(--fb2-amber-ink);
  padding-left: 40px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-day-tag {
  font-size: 10px;
  font-weight: 700;
  padding: 0 4px;
  border-radius: 4px;
  background: rgba(116, 90, 62, 0.12);
  color: var(--fb2-ink-muted);
  font-variant-numeric: tabular-nums;
  flex: none;
}

[data-fb2-hud] .fb2-events-empty,
[data-fb2-hud] .fb2-empty-note {
  margin: 0;
  padding: 4px 2px;
  font-size: 11.5px;
  color: var(--fb2-ink-muted);
}

/* Profile tab: traits, memories, trust */
[data-fb2-hud] .fb2-subblock {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-trait-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
}

[data-fb2-hud] .fb2-trait-item {
  padding: 5px 7px;
  border-radius: 8px;
  background: rgba(244, 234, 214, 0.72);
  border: 1px solid rgba(116, 90, 62, 0.1);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-trait-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 11px;
}

[data-fb2-hud] .fb2-trait-name {
  color: var(--fb2-ink-muted);
  font-weight: 600;
}

[data-fb2-hud] .fb2-trait-val {
  font-weight: 700;
  color: var(--fb2-ink);
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-trait-bar {
  height: 4px;
  border-radius: 999px;
  background: rgba(116, 90, 62, 0.14);
  overflow: hidden;
}

[data-fb2-hud] .fb2-trait-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--fb2-sage);
}

[data-fb2-hud] .fb2-memory-list,
[data-fb2-hud] .fb2-rel-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-memory-item {
  padding: 5px 8px;
  border-radius: 8px;
  background: rgba(244, 234, 214, 0.65);
  border-left: 2.5px solid var(--fb2-amber);
  font-size: 11.5px;
  line-height: 1.35;
  color: var(--fb2-ink);
  word-break: break-word;
}

[data-fb2-hud] .fb2-rel-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border-radius: 8px;
  background: rgba(244, 234, 214, 0.6);
  border: 1px solid rgba(116, 90, 62, 0.09);
  font-size: 12px;
}

[data-fb2-hud] .fb2-rel-score {
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(116, 90, 62, 0.12);
  color: var(--fb2-ink-muted);
}

[data-fb2-hud] .fb2-rel-score[data-tone="pos"] {
  background: var(--fb2-sage-soft);
  color: var(--fb2-sage);
}

[data-fb2-hud] .fb2-rel-score[data-tone="neg"] {
  background: var(--fb2-danger-soft);
  color: var(--fb2-danger);
}

/* Tool Drawer / God Mode popover (top-right dock) */
[data-fb2-hud] .fb2-god-popover {
  position: absolute;
  top: calc(var(--fb2-pad) + var(--fb2-top-h) + 8px);
  right: var(--fb2-pad);
  width: 312px;
  max-width: calc(100% - (var(--fb2-pad) * 2));
  max-height: calc(100% - var(--fb2-top-h) - (var(--fb2-pad) * 2) - 12px);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* Reserve bottom space for Comparison Card when both are visible */
[data-fb2-hud][data-has-compare="true"] .fb2-god-popover {
  max-height: calc(100% - var(--fb2-top-h) - (var(--fb2-pad) * 2) - 246px);
}

[data-fb2-hud] .fb2-popover-title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--fb2-amber-ink);
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

[data-fb2-hud] .fb2-god-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

[data-fb2-hud] .fb2-god-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

[data-fb2-hud] .fb2-god-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-replay-tag {
  font-size: 11px;
  font-weight: 600;
  color: var(--fb2-amber-ink);
  background: var(--fb2-amber-soft);
  padding: 0 8px;
  border-radius: 999px;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-cap-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

[data-fb2-hud] .fb2-cap-btn {
  height: 31px;
  padding: 0 10px;
  border-radius: 10px;
  background: var(--fb2-cream-soft);
  border: 1px solid var(--fb2-border-strong);
  color: var(--fb2-ink);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-cap-btn:hover {
  background: var(--fb2-cream-hover);
}

[data-fb2-hud] .fb2-cap-btn[aria-pressed="true"] {
  background: var(--fb2-amber);
  border-color: var(--fb2-amber-hover);
  color: #fffaf0;
  box-shadow: none;
}

[data-fb2-hud] .fb2-god-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

[data-fb2-hud] .fb2-btn-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

[data-fb2-hud] .fb2-btn-grid.cols-2 {
  grid-template-columns: repeat(2, 1fr);
}

[data-fb2-hud] .fb2-btn-grid.cols-5 {
  grid-template-columns: repeat(5, 1fr);
}

[data-fb2-hud] .fb2-action-btn {
  flex: 1 1 auto;
  height: 29px;
  padding: 0 8px;
  border-radius: 9px;
  background: var(--fb2-cream-soft);
  border: 1px solid var(--fb2-border-strong);
  color: var(--fb2-ink);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

[data-fb2-hud] .fb2-action-btn:hover:not(:disabled) {
  background: var(--fb2-cream-hover);
}

[data-fb2-hud] .fb2-action-btn.is-primary {
  background: var(--fb2-sage);
  border-color: var(--fb2-sage);
  color: #fffaf0;
}

[data-fb2-hud] .fb2-action-btn.is-primary:hover:not(:disabled) {
  background: var(--fb2-sage-hover);
}

[data-fb2-hud] .fb2-action-btn.is-amber {
  background: var(--fb2-amber);
  border-color: var(--fb2-amber-hover);
  color: #fffaf0;
}

[data-fb2-hud] .fb2-action-btn.is-amber:hover:not(:disabled) {
  background: var(--fb2-amber-hover);
}

[data-fb2-hud] .fb2-action-btn.is-danger {
  background: var(--fb2-danger-soft);
  border-color: rgba(181, 69, 51, 0.35);
  color: var(--fb2-danger);
}

[data-fb2-hud] .fb2-action-btn.is-danger:hover:not(:disabled) {
  background: rgba(181, 69, 51, 0.2);
}

[data-fb2-hud] .fb2-action-btn.is-danger-solid {
  background: var(--fb2-danger);
  border-color: var(--fb2-danger-hover);
  color: #fffaf0;
}

[data-fb2-hud] .fb2-action-btn.is-danger-solid:hover:not(:disabled) {
  background: var(--fb2-danger-hover);
}

[data-fb2-hud] .fb2-action-btn[aria-pressed="true"] {
  background: var(--fb2-sage);
  border-color: var(--fb2-sage);
  color: #fffaf0;
}

/* Inline reset confirmation bar */
[data-fb2-hud] .fb2-reset-confirm {
  padding: 7px 8px;
  border-radius: 10px;
  background: var(--fb2-danger-soft);
  border: 1px solid rgba(181, 69, 51, 0.3);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

[data-fb2-hud] .fb2-reset-msg {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--fb2-danger);
}

/* Form rows for interventions */
[data-fb2-hud] .fb2-form-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

[data-fb2-hud] .fb2-form-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--fb2-ink-muted);
  min-width: 48px;
  flex: none;
}

[data-fb2-hud] .fb2-input,
[data-fb2-hud] .fb2-select {
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  background: var(--fb2-cream-solid);
  border: 1px solid var(--fb2-border-strong);
  color: var(--fb2-ink);
  font-size: 12px;
  font-weight: 600;
  min-width: 0;
}

[data-fb2-hud] .fb2-input {
  width: 62px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-select {
  flex: 1 1 auto;
}

[data-fb2-hud] .fb2-unit {
  font-size: 11px;
  color: var(--fb2-ink-muted);
  flex: none;
}

[data-fb2-hud] .fb2-apply-btn {
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  background: var(--fb2-sage);
  border: 1px solid var(--fb2-sage);
  color: #fffaf0;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
  flex: none;
}

[data-fb2-hud] .fb2-apply-btn:hover:not(:disabled) {
  background: var(--fb2-sage-hover);
}

/* Ledger tab */
[data-fb2-hud] .fb2-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

[data-fb2-hud] .fb2-kpi-box {
  padding: 6px 7px;
  border-radius: 9px;
  background: var(--fb2-cream-soft);
  border: 1px solid rgba(116, 90, 62, 0.12);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

[data-fb2-hud] .fb2-kpi-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--fb2-ink-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

[data-fb2-hud] .fb2-kpi-val {
  font-size: 13px;
  font-weight: 700;
  color: var(--fb2-coin-ink);
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-policy-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

[data-fb2-hud] .fb2-policy-chip {
  font-size: 11px;
  font-weight: 600;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(116, 90, 62, 0.1);
  color: var(--fb2-ink-muted);
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-shop-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-shop-card {
  padding: 6px 8px;
  border-radius: 9px;
  background: rgba(244, 234, 214, 0.72);
  border: 1px solid rgba(116, 90, 62, 0.12);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-shop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

[data-fb2-hud] .fb2-shop-name {
  font-size: 12px;
  font-weight: 700;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-shop-cash {
  font-size: 12px;
  font-weight: 700;
  color: var(--fb2-coin-ink);
  font-variant-numeric: tabular-nums;
}

[data-fb2-hud] .fb2-shop-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: var(--fb2-ink-muted);
  font-variant-numeric: tabular-nums;
  flex-wrap: wrap;
}

[data-fb2-hud] .fb2-ledger-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* Comparison card (bottom-right dock) */
[data-fb2-hud] .fb2-compare-card {
  position: absolute;
  right: var(--fb2-pad);
  bottom: var(--fb2-pad);
  width: min(444px, calc(100% - 356px));
  min-width: 280px;
  max-width: calc(100% - (var(--fb2-pad) * 2));
  max-height: 224px;
  padding: 11px 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

[data-fb2-hud] .fb2-compare-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex: none;
}

[data-fb2-hud] .fb2-compare-title {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-compare-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

[data-fb2-hud] .fb2-mini-btn {
  height: 26px;
  padding: 0 8px;
  border-radius: 999px;
  background: var(--fb2-cream-soft);
  border: 1px solid var(--fb2-border-strong);
  color: var(--fb2-ink);
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-mini-btn:hover:not(:disabled) {
  background: var(--fb2-cream-hover);
}

[data-fb2-hud] .fb2-compare-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(116, 90, 62, 0.28) transparent;
}

[data-fb2-hud] .fb2-compare-row {
  padding: 8px 12px;
  border-radius: 11px;
  background: rgba(244, 234, 214, 0.7);
  border: 1px solid rgba(116, 90, 62, 0.14);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

[data-fb2-hud] .fb2-compare-row[data-current="true"] {
  background: var(--fb2-amber-soft);
  border-color: var(--fb2-amber-border);
}

[data-fb2-hud] .fb2-compare-row-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

[data-fb2-hud] .fb2-compare-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

[data-fb2-hud] .fb2-cap-tag {
  display: inline-flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(44, 35, 25, 0.09);
  color: var(--fb2-ink);
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

[data-fb2-hud] .fb2-compare-row[data-current="true"] .fb2-cap-tag {
  background: var(--fb2-amber);
  color: #fffaf0;
}

[data-fb2-hud] .fb2-compare-name {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--fb2-ink);
}

[data-fb2-hud] .fb2-current-chip {
  font-size: 11px;
  font-weight: 700;
  color: var(--fb2-amber-ink);
}

[data-fb2-hud] .fb2-compare-metrics {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--fb2-coin-ink);
  white-space: nowrap;
}

[data-fb2-hud] .fb2-compare-wages {
  color: var(--fb2-sage);
}

[data-fb2-hud] .fb2-compare-summary {
  margin: 0;
  font-size: 12px;
  line-height: 1.38;
  color: var(--fb2-ink);
  word-break: break-word;
}

/* Compact landscape mobile / short viewport (e.g. 844x390) */
@media (max-height: 480px), (max-width: 900px) {
  [data-fb2-hud] {
    --fb2-pad: 8px;
    --fb2-top-h: 40px;
    font-size: 12px;
  }

  [data-fb2-hud] .fb2-pill {
    padding: 4px 8px;
    gap: 4px;
  }

  [data-fb2-hud] .fb2-time {
    font-size: 13.5px;
  }

  [data-fb2-hud] .fb2-speed-btn {
    min-width: 28px;
    height: 28px;
    padding: 0 8px;
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-nextday-pill {
    height: 28px;
    padding: 0 8px;
    font-size: 11px;
  }


  [data-fb2-hud] .fb2-lang-btn {
    min-width: 32px;
    padding: 0 8px;
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-god-trigger {
    padding: 4px 8px;
    font-size: 12px;
    gap: 4px;
  }

  [data-fb2-hud] .fb2-notice {
    top: calc(var(--fb2-pad) + var(--fb2-top-h) + 6px);
    max-width: min(260px, calc(100% - 576px));
    padding: 4px 10px;
    font-size: 11px;
  }


  [data-fb2-hud] .fb2-tab-btn {
    height: 28px;
    font-size: 11px;
    border-radius: 7px;
  }

  [data-fb2-hud] .fb2-person-card {
    top: calc(var(--fb2-pad) + var(--fb2-top-h) + 6px);
    width: 272px;
    max-height: calc(100% - var(--fb2-top-h) - (var(--fb2-pad) * 2) - 8px);
    padding: 8px 12px;
    gap: 4px;
    border-radius: 13px;
  }

  [data-fb2-hud] .fb2-person-name {
    font-size: 14.5px;
  }

  [data-fb2-hud] .fb2-person-place {
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-talk-btn,
  [data-fb2-hud] .fb2-follow-btn {
    height: 28px;
    padding: 0 8px;
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-close-btn {
    width: 24px;
    height: 28px;
    font-size: 14px;
  }



  [data-fb2-hud] .fb2-vital-value {
    font-size: 12.5px;
  }

  [data-fb2-hud] .fb2-facts {
    gap: 4px;
  }

  [data-fb2-hud] .fb2-fact-row {
    grid-template-columns: 40px minmax(0, 1fr);
    gap: 4px;
  }

  [data-fb2-hud] .fb2-fact-row dd {
    font-size: 11.5px;
    line-height: 1.3;
  }

  [data-fb2-hud] .fb2-events-list {
    gap: 4px;
    min-height: 32px;
    max-height: 120px;
  }

  [data-fb2-hud] .fb2-event-item {
    padding: 4px 0;
  }

  [data-fb2-hud] .fb2-event-text {
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-event-meta {
    padding-left: 36px;
  }

  [data-fb2-hud] .fb2-event-cause {
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-god-popover {
    top: calc(var(--fb2-pad) + var(--fb2-top-h) + 6px);
    width: 266px;
    max-height: calc(100% - var(--fb2-top-h) - (var(--fb2-pad) * 2) - 8px);
    padding: 8px 12px;
    gap: 4px;
    border-radius: 13px;
  }

  [data-fb2-hud][data-has-compare="true"] .fb2-god-popover {
    max-height: calc(100% - var(--fb2-top-h) - (var(--fb2-pad) * 2) - 170px);
  }

  [data-fb2-hud] .fb2-popover-title {
    font-size: 12.5px;
  }

  [data-fb2-hud] .fb2-god-group {
    gap: 4px;
  }

  [data-fb2-hud] .fb2-god-label {
    font-size: 11.5px;
  }

  [data-fb2-hud] .fb2-replay-tag {
    font-size: 10px;
    padding: 0 8px;
  }

  [data-fb2-hud] .fb2-cap-btn {
    height: 28px;
    font-size: 11px;
    border-radius: 8px;
  }

  [data-fb2-hud] .fb2-god-actions {
    padding-top: 4px;
    gap: 4px;
  }

  [data-fb2-hud] .fb2-action-btn {
    height: 28px;
    padding: 0 8px;
    font-size: 11px;
    border-radius: 7px;
  }

  [data-fb2-hud] .fb2-input,
  [data-fb2-hud] .fb2-select,
  [data-fb2-hud] .fb2-apply-btn {
    height: 28px;
    font-size: 11px;
    border-radius: 7px;
  }

  [data-fb2-hud] .fb2-compare-card {
    width: min(404px, calc(100% - 304px));
    min-width: 248px;
    max-height: 158px;
    padding: 7px 9px;
    gap: 4px;
    border-radius: 13px;
  }

  [data-fb2-hud] .fb2-compare-title {
    font-size: 12.5px;
  }

  [data-fb2-hud] .fb2-mini-btn {
    height: 28px;
    padding: 0 8px;
    font-size: 11px;
  }

  [data-fb2-hud] .fb2-compare-rows {
    gap: 4px;
    max-height: 110px;
  }

  [data-fb2-hud] .fb2-compare-row {
    padding: 5px 8px;
    gap: 2px;
    border-radius: 9px;
  }

  [data-fb2-hud] .fb2-compare-metrics {
    font-size: 11px;
    gap: 4px;
  }

  [data-fb2-hud] .fb2-compare-summary {
    font-size: 11px;
    line-height: 1.3;
  }

  [data-fb2-hud] .fb2-hint {
    padding: 4px 4px 4px 12px;
    font-size: 11px;
  }
}

[data-fb2-hud] .icon-box {
  width: 24px;
  height: 24px;
  display: inline-grid;
  place-items: center;
  flex: none;
}
[data-fb2-hud] .icon-box svg { width: 18px; height: 18px; }
[data-fb2-hud] .fb2-fold { gap: 0; }
[data-fb2-hud] .fb2-god-trigger { gap: 4px; }
[data-fb2-hud] .fb2-person-name-row { flex-wrap: wrap; }
[data-fb2-hud] .fb2-person-name { white-space: normal; overflow-wrap: anywhere; }
[data-fb2-hud] .fb2-compare-left { flex-wrap: wrap; }
[data-fb2-hud] .fb2-god-label-row { flex-wrap: wrap; }
[data-fb2-hud] .fb2-event-item:last-child { border-bottom: 0; }
[data-fb2-hud] .fb2-person-card { overflow-y: auto; }
[data-fb2-hud] .fb2-person-card > .fb2-panel-body { min-height: 80px; }
[data-fb2-hud] .fb2-event-meta { align-items: baseline; }
[data-fb2-hud] .fb2-person-meta-row { flex: none; }
@media (max-height: 540px) {
  [data-fb2-hud][data-has-compare="true"] .fb2-god-popover { max-height: calc(100% - 224px); }
  [data-fb2-hud][data-has-compare="true"] [data-god-panel="control"] > :not(:last-child),
  [data-fb2-hud][data-has-compare="true"] [data-god-panel="control"] .fb2-section-title,
  [data-fb2-hud][data-has-compare="true"] [data-god-panel="control"] .fb2-session-actions + .fb2-session-actions {
    display: none;
  }
}
@media (max-height: 360px) {
  [data-fb2-hud] [data-god-panel="control"] .fb2-section-title { display:none; }
  [data-fb2-hud] .fb2-person-card { width: min(264px, 48vw); }
  [data-fb2-hud] .fb2-person-name-row { gap: 0; }
}
/* Keep the selection and tab state behind the active sheet on small screens. */
@media (max-width: 620px), (max-height: 360px) {
  [data-fb2-hud]:has(.fb2-god-popover:not([hidden])) .fb2-person-card,
  [data-fb2-hud][data-has-compare="true"] :is(.fb2-person-card, .fb2-god-popover),
  [data-fb2-hud] :is(.fb2-period, .fb2-divider, .fb2-ended-badge) {
    display: none;
  }
  [data-fb2-hud] .fb2-compare-card {
    width: min(420px, 100% - 16px);
    max-height: calc(100% - 64px);
  }
  [data-fb2-hud] .fb2-compare-rows { max-height: 52dvh; }
  [data-fb2-hud] .fb2-notice {
    top: auto;
    bottom: 8px;
    max-width: calc(100% - 16px);
    pointer-events: none;
    z-index: 1;
  }
  [data-fb2-hud]:has(.fb2-notice:not([hidden])) :is(.fb2-person-card,.fb2-god-popover) {
    max-height: calc(100% - 100px);
  }
}
@media (max-width: 470px) {
  [data-fb2-hud] .fb2-top-bar { flex-direction: column; gap: 8px; align-items: flex-end; }
  [data-fb2-hud] .fb2-pill { width: 100%; justify-content: space-between; }
  [data-fb2-hud] .fb2-clock-group .fb2-period { display: inline; }
  [data-fb2-hud] .fb2-speed-btn { min-width: 36px; height: 32px; }
  [data-fb2-hud] :is(.fb2-god-popover,.fb2-person-card,.fb2-compare-card) {
    top: auto;
    bottom: 8px;
    left: 8px;
    width: calc(100% - 16px);
    max-height: calc(100% - 116px);
    padding: 12px;
    gap: 8px;
  }
  [data-fb2-hud] .fb2-notice { bottom: auto; top: 108px; }
  [data-fb2-hud]:has(.fb2-notice:not([hidden])) :is(.fb2-person-card,.fb2-god-popover) {
    max-height: calc(100% - 148px);
  }
  [data-fb2-hud] .fb2-card button { min-height: 32px; font-size: 12px; }
  [data-fb2-hud] .fb2-events-list { max-height: 24dvh; }
}
@media (max-width: 360px) {
  [data-fb2-hud] .fb2-clock-group .fb2-period { display: none; }
  [data-fb2-hud] .fb2-hint { gap: 4px; padding-left: 8px; }
  [data-fb2-hud] .fb2-hint [data-i18n="hintText"] { white-space: normal; }
}
[data-fb2-hud] .fb2-policy-note {font-size:13px;line-height:1.5;color:var(--fb2-ink-muted)}
[data-fb2-hud] .fb2-god-popover input:user-invalid {border-color:var(--fb2-danger)}
[data-fb2-hud] .fb2-god-popover .fb2-command button {min-width:64px}
[data-fb2-hud] .fb2-god-popover .fb2-replay-tag {line-height:20px}
[data-fb2-hud] .fb2-period {line-height:20px}
[data-fb2-hud] .fb2-notice {padding:8px 12px}
/* Shared navigation and town tools */
[data-fb2-hud] :is(.fb2-top-right,.fb2-pill,.fb2-hint) {
  background:var(--fb2-cream);box-shadow:var(--fb2-shadow-sm);border-radius:16px;
  border:0;padding:4px;gap:4px;
}
[data-fb2-hud] .fb2-top-right {pointer-events:auto}
[data-fb2-hud] :is(.fb2-pill,.fb2-hint) {padding-left:12px;gap:8px}
[data-fb2-hud] .fb2-top-right button {
  min-height:calc(var(--fb2-top-h) - 8px);height:auto;border:0;box-shadow:none;
  padding:4px 12px;font-size:14px;font-weight:600;background:transparent;color:var(--fb2-ink);
  border-radius:12px;
}
[data-fb2-hud] .fb2-top-right button:hover {background:var(--fb2-cream-soft)}
[data-fb2-hud] .fb2-top-right button[aria-expanded=true] {background:var(--fb2-sage);color:white}
[data-fb2-hud] .fb2-top-right .fb2-lang-btn {color:var(--fb2-ink-muted);font-size:13px}
[data-fb2-hud] [data-ref=popCount] {font-size:12px;font-weight:500;opacity:.85;margin-left:4px}
[data-fb2-hud] .fb2-speed-btn {height:calc(var(--fb2-top-h) - 8px);border-radius:12px}
[data-fb2-hud] .fb2-directory {
  display:flex;flex-direction:column;position:absolute;right:var(--fb2-pad);
  top:calc(var(--fb2-top-h) + var(--fb2-pad) + 8px);
  max-height:calc(100% - var(--fb2-top-h) - 2 * var(--fb2-pad) - 12px);
  width:min(548px,100% - 2 * var(--fb2-pad));padding:20px;gap:12px;
}
[data-fb2-hud]:has(.fb2-directory:not([hidden])) .fb2-person-card {display:none}
[data-fb2-hud] :is(.fb2-directory h2,.fb2-popover-title) {margin:0;color:var(--fb2-ink);font-size:18px;font-weight:650}
[data-fb2-hud] .fb2-directory-list {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));overflow-y:auto;gap:4px 8px;scrollbar-width:thin}
[data-fb2-hud] [data-resident] {
  padding:12px 8px;display:flex;align-items:center;gap:12px;border-radius:12px;
  text-align:left;min-width:0;
}
[data-fb2-hud] [data-resident]:is(:hover,[aria-current=true],:focus-visible) {background:var(--fb2-sage-soft);outline-offset:-2px}
[data-fb2-hud] .fb2-portrait {display:block;width:44px;height:44px;border-radius:50%;flex:none}
[data-fb2-hud] [data-resident] strong {font-size:16px;font-weight:600}
[data-fb2-hud] [data-resident] small {display:block;font-size:13px;color:var(--fb2-ink-muted);margin-top:4px;overflow-wrap:anywhere}
[data-fb2-hud] .fb2-person-ident {flex:1}
[data-fb2-hud] .fb2-person-card .fb2-portrait {width:36px;height:36px}
[data-fb2-hud] .fb2-god-popover {width:380px;padding:20px;gap:16px}
[data-fb2-hud] .fb2-card .fb2-close-btn {font-size:20px;border:0;background:transparent;min-width:32px;height:32px}
[data-fb2-hud] .fb2-card .fb2-close-btn:hover {background:var(--fb2-cream-soft)}
[data-fb2-hud] .fb2-god-popover .fb2-panel-body {gap:16px;padding:0 4px 4px;scroll-padding:8px}
[data-fb2-hud] .fb2-god-popover .fb2-god-group {flex:none}
[data-fb2-hud] .fb2-god-popover :is(.fb2-god-label,.fb2-section-title,.fb2-form-label,.fb2-tab-btn) {
  font-size:14px;letter-spacing:0;color:var(--fb2-ink);text-transform:none;font-weight:600;
}
[data-fb2-hud] .fb2-god-popover .fb2-form-label {flex:1;font-weight:450}
[data-fb2-hud] .fb2-god-popover .fb2-form-row {gap:8px}
[data-fb2-hud] .fb2-god-popover .fb2-form-row .fb2-unit {width:32px;font-size:12px}
[data-fb2-hud] .fb2-god-popover [data-ref=priceInput] {margin-right:40px}
[data-fb2-hud] .fb2-card .fb2-tab-btn {height:36px;font-size:14px}
[data-fb2-hud] .fb2-card .fb2-tab-btn[aria-selected=true] {background:var(--fb2-sage-soft);color:var(--fb2-sage)}
[data-fb2-hud] .fb2-god-popover :is(.fb2-input,.fb2-select,.fb2-cap-btn,.fb2-apply-btn,.fb2-action-btn) {
  height:auto;min-height:36px;font-size:14px;border-radius:8px;padding:4px 8px;
}
[data-fb2-hud] .fb2-god-popover .fb2-apply-btn {background:var(--fb2-cream-soft);color:var(--fb2-sage);border:0;padding-inline:12px}
[data-fb2-hud] .fb2-god-popover .fb2-apply-btn:hover {background:var(--fb2-sage-soft);color:var(--fb2-sage)}
[data-fb2-hud] :is(.fb2-command,.fb2-answer) {display:flex;align-items:center;gap:8px;margin:0}
[data-fb2-hud] :is(.fb2-directory,.fb2-command) input {
  font-size:14px;font-weight:400;background:var(--fb2-cream-soft);border:1px solid transparent;
  padding:8px 12px;min-height:40px;border-radius:12px;width:100%;min-width:0;flex-shrink:0;
}
[data-fb2-hud] .fb2-command input {flex:1}
[data-fb2-hud] :is(.fb2-command,.fb2-answer) button {
  background:var(--fb2-sage);color:white;border-radius:12px;min-height:40px;font-weight:600;
  padding:8px 12px;white-space:nowrap;font-size:14px;
}
[data-fb2-hud] :is(.fb2-command,.fb2-answer) button:hover {background:var(--fb2-sage-hover)}
[data-fb2-hud] .fb2-answer {font-size:14px;justify-content:space-between;color:var(--fb2-sage)}
[data-fb2-hud] .fb2-god-popover .fb2-god-actions:has(>button:only-child[hidden]) {display:none}
@media(min-width:960px) and (min-height:541px) {
  [data-fb2-hud] .fb2-person-card {width:380px}
  [data-fb2-hud] .fb2-person-card :is(.fb2-action-btn,.fb2-talk-btn,.fb2-follow-btn,.fb2-input,.fb2-select,.fb2-apply-btn) {font-size:14px;height:36px}
}
@media(max-width:959px),(max-height:540px) {
  [data-fb2-hud] .fb2-top-right button {padding:4px 8px;font-size:13px}
  [data-fb2-hud] .fb2-god-popover {width:328px;padding:12px;gap:8px}
  [data-fb2-hud] .fb2-directory {padding:12px;gap:8px;width:min(486px,100% - 16px)}
  [data-fb2-hud] [data-resident] {padding:8px;gap:8px}
  [data-fb2-hud] [data-resident] strong {font-size:14px}
  [data-fb2-hud] [data-resident] small {font-size:12px;margin-top:0}
  [data-fb2-hud] .fb2-portrait {width:36px;height:36px}
  [data-fb2-hud] .fb2-person-card .fb2-portrait {display:none}
  [data-fb2-hud] .fb2-god-popover .fb2-panel-body {gap:12px}
  [data-fb2-hud] .fb2-card .fb2-tab-btn {height:32px;font-size:13px}
  [data-fb2-hud] .fb2-god-popover :is(.fb2-input,.fb2-select,.fb2-cap-btn,.fb2-apply-btn,.fb2-action-btn) {font-size:13px;min-height:32px}
}
@media(max-width:740px) {
  [data-fb2-hud] :is([data-ref=popCount],.fb2-clock-group .fb2-icon,.fb2-period) {display:none}
  [data-fb2-hud]:has(.fb2-god-popover:not([hidden])) .fb2-person-card {display:none}
}
@media(min-width:471px) and (max-width:610px) {
  [data-fb2-hud] .fb2-top-right button {font-size:12px;padding:4px}
  [data-fb2-hud] .fb2-top-right .icon-box {display:none}
  [data-fb2-hud] .fb2-speed-btn {padding:0 4px}
}
@media(max-width:470px) {
  [data-fb2-hud] .fb2-top-right {width:100%;justify-content:space-between}
  [data-fb2-hud] .fb2-top-right .fb2-god-trigger {justify-content:center;flex:1}
  [data-fb2-hud] .fb2-directory-list {grid-template-columns:1fr}
  [data-fb2-hud] :is(.fb2-directory,.fb2-god-popover) {top:auto;bottom:8px;left:8px;width:calc(100% - 16px);max-height:calc(100% - 116px)}
}
`;

/**
 * Inject scoped HUD styles into the target document head once, ref-counted per document.
 * @param {Document} doc
 */
export function retainHudStyles(doc) {
  if (!doc || !doc.head) return;
  const currentCount = styleRefCounts.get(doc) || 0;
  styleRefCounts.set(doc, currentCount + 1);

  if (!doc.head.querySelector(`style[${HUD_STYLE_ATTR}]`)) {
    const style = doc.createElement('style');
    style.setAttribute(HUD_STYLE_ATTR, '1');
    style.textContent = HUD_CSS;
    doc.head.appendChild(style);
  }
}

/**
 * Release one reference to the injected HUD style element and remove it when unused.
 * @param {Document} doc
 */
export function releaseHudStyles(doc) {
  if (!doc || !doc.head) return;
  const currentCount = styleRefCounts.get(doc) || 0;
  const nextCount = Math.max(0, currentCount - 1);
  if (nextCount === 0) {
    styleRefCounts.delete(doc);
    const style = doc.head.querySelector(`style[${HUD_STYLE_ATTR}]`);
    if (style) style.remove();
  } else {
    styleRefCounts.set(doc, nextCount);
  }
}
