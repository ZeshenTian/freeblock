// Pure read-only formatting and projection helpers for the FreeBlock 2.0 HUD.

import { formatEventKind, formatShopName, formatTraitName, normalizeLang, t } from './i18n.js';

export const SHOP_IDS = Object.freeze(['bakery', 'books', 'dock']);
export const TRAIT_ORDER = Object.freeze([
  'extraversion',
  'ambition',
  'risk',
  'altruism',
  'thrift',
  'duty',
]);

// Internal P0 simulation plumbing kinds collapsed from the resident summary feed
// while preserved in full causal-chain tracing.
export const INTERNAL_EVENT_KINDS = new Set([
  'choice',
  'apply',
  'depart',
  'arrival',
  'complete',
  'evening',
]);

/**
 * Clamp a numeric value to [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Format day counter for display.
 * @param {number | undefined} day
 * @param {'zh' | 'en'} [lang='zh']
 * @returns {string}
 */
export function formatDay(day, lang = 'zh') {
  const n = Number.isFinite(day) && day >= 1 ? Math.floor(day) : 1;
  return normalizeLang(lang) === 'en' ? `Day ${n}` : `第 ${n} 天`;
}

/**
 * Normalize HH:mm clock text.
 * @param {string | undefined} time
 * @returns {string}
 */
export function formatTime(time) {
  if (typeof time === 'string' && /^\d{1,2}:\d{2}/.test(time.trim())) {
    const [hRaw, mRaw] = time.trim().split(':');
    const h = String(clamp(Number.parseInt(hRaw, 10), 0, 23)).padStart(2, '0');
    const m = String(clamp(Number.parseInt(mRaw, 10), 0, 59)).padStart(2, '0');
    return `${h}:${m}`;
  }
  return '07:00';
}

/**
 * Derive a concise time-of-day label from HH:mm.
 * @param {string | undefined} time
 * @param {'zh' | 'en'} [lang='zh']
 * @returns {string}
 */
export function getTimePeriodLabel(time, lang = 'zh') {
  const normalized = formatTime(time);
  const hour = Number.parseInt(normalized.slice(0, 2), 10);
  const isEn = normalizeLang(lang) === 'en';
  if (hour >= 5 && hour < 9) return isEn ? 'Dawn' : '清晨';
  if (hour >= 9 && hour < 12) return isEn ? 'Morning' : '上午';
  if (hour >= 12 && hour < 14) return isEn ? 'Noon' : '中午';
  if (hour >= 14 && hour < 18) return isEn ? 'Afternoon' : '下午';
  if (hour >= 18 && hour < 21) return isEn ? 'Evening' : '傍晚';
  return isEn ? 'Night' : '夜晚';
}

/**
 * Format currency without floating-point noise.
 * Preserves P0 Chinese format (`18 元`) and uses compact `¥18` in English mode.
 * @param {number | undefined} amount
 * @param {'zh' | 'en'} [lang='zh']
 * @returns {string}
 */
export function formatYuan(amount, lang = 'zh') {
  const isEn = normalizeLang(lang) === 'en';
  if (!Number.isFinite(amount)) return isEn ? '¥0' : '0 元';
  const rounded = Math.round(amount * 100) / 100;
  const text = String(rounded);
  return isEn ? `¥${text}` : `${text} 元`;
}

/**
 * Normalize energy value into integer 0-100 and a visual level band.
 * @param {number | undefined} energy
 * @returns {{ value: number, label: string, level: 'high' | 'mid' | 'low' }}
 */
export function formatEnergy(energy) {
  const value = Math.round(clamp(Number(energy), 0, 100));
  const level = value >= 60 ? 'high' : value >= 30 ? 'mid' : 'low';
  return { value, label: `${value}`, level };
}

/**
 * Normalize shop capacity to 1 or 2.
 * @param {number | undefined} capacity
 * @returns {1 | 2}
 */
export function normalizeCapacity(capacity) {
  return capacity === 1 ? 1 : 2;
}

/**
 * Normalize playback speed to 0, 1, or 6.
 * @param {number | undefined} speed
 * @returns {0 | 1 | 6}
 */
export function normalizeSpeed(speed) {
  if (speed === 0) return 0;
  if (speed === 6) return 6;
  return 1;
}

/**
 * Find the selected resident from a read-only frame without mutating input.
 * @param {object | null | undefined} frame
 * @param {string | null | undefined} selectedId
 * @returns {object | null}
 */
export function findSelectedPerson(frame, selectedId) {
  if (!selectedId || !frame || !Array.isArray(frame.people)) return null;
  for (let i = 0; i < frame.people.length; i += 1) {
    const person = frame.people[i];
    if (person && person.id === selectedId) return person;
  }
  return null;
}

/**
 * Build an id -> event lookup map from the full frame.events array.
 * @param {object | null | undefined} frame
 * @returns {Map<any, object>}
 */
export function indexFrameEvents(frame) {
  const byId = new Map();
  if (!frame || !Array.isArray(frame.events)) return byId;
  for (let i = 0; i < frame.events.length; i += 1) {
    const ev = frame.events[i];
    if (ev && ev.id !== undefined && ev.id !== null) {
      byId.set(ev.id, ev);
    }
  }
  return byId;
}

/**
 * Determine whether an event should appear in the resident's primary timeline.
 * Filters out internal P0 plumbing steps while keeping outcomes and P1-6 life/economy events.
 * @param {object | null | undefined} ev
 * @returns {boolean}
 */
export function isVisibleResidentEvent(ev) {
  if (!ev || typeof ev !== 'object') return false;
  if (typeof ev.kind === 'string' && INTERNAL_EVENT_KINDS.has(ev.kind)) {
    return false;
  }
  return true;
}

/**
 * Format before -> after numeric delta for a specific participant or scalar event.
 * @param {object} ev
 * @param {string | null} personId
 * @param {'zh' | 'en'} [lang='zh']
 * @returns {string}
 */
export function formatEventDelta(ev, personId, lang = 'zh') {
  if (!ev || ev.before === undefined || ev.after === undefined) return '';
  let beforeVal;
  let afterVal;

  if (Array.isArray(ev.before) && Array.isArray(ev.after)) {
    let idx = -1;
    if (personId && Array.isArray(ev.who)) {
      idx = ev.who.indexOf(personId);
    }
    if (idx < 0) idx = ev.before.length > 1 ? 1 : 0;
    beforeVal = ev.before[idx];
    afterVal = ev.after[idx];
  } else if (Number.isFinite(ev.before) && Number.isFinite(ev.after)) {
    beforeVal = ev.before;
    afterVal = ev.after;
  } else {
    return '';
  }

  if (!Number.isFinite(beforeVal) || !Number.isFinite(afterVal)) return '';
  const b = Math.round(beforeVal * 100) / 100;
  const a = Math.round(afterVal * 100) / 100;
  if (b === a) return '';
  if (Number.isFinite(ev.amount) && ev.amount > 0) {
    return `${t(lang, 'balanceLabel')} ${b}→${a}`;
  }
  return `${b}→${a}`;
}

/**
 * Format compact day prefix when an event belongs to a different day than the active frame day.
 * @param {number | undefined} eventDay
 * @param {number | undefined} currentDay
 * @param {'zh' | 'en'} [lang='zh']
 * @param {boolean} [alwaysShow=false]
 * @returns {string}
 */
export function formatEventDayPrefix(eventDay, currentDay, lang = 'zh', alwaysShow = false) {
  if (!Number.isFinite(eventDay) || eventDay < 1) return '';
  const d = Math.floor(eventDay);
  const cur = Number.isFinite(currentDay) && currentDay >= 1 ? Math.floor(currentDay) : 1;
  if (!alwaysShow && d === cur) return '';
  return normalizeLang(lang) === 'en' ? `D${d}` : `第${d}天`;
}

/**
 * Trace the full causal ancestry of an event across the complete frame.events graph,
 * following both e.cause and cross-day e.policyCause links (cycle-safe).
 * Returns steps ordered from policy/root cause to the target event.
 * @param {object | null | undefined} frame
 * @param {any} eventId
 * @param {{ lang?: 'zh' | 'en', personId?: string | null, maxDepth?: number, byId?: Map<any, object> }} [opts]
 * @returns {Array<{ key: string, dayTag: string, time: string, kindLabel: string, text: string, amountText: string, deltaText: string, isPolicy: boolean }>}
 */
export function getEventCausalChain(frame, eventId, opts = {}) {
  const lang = normalizeLang(opts.lang);
  const maxDepth = Number.isFinite(opts.maxDepth) ? opts.maxDepth : 14;
  const byId = opts.byId || indexFrameEvents(frame);
  if (eventId === undefined || eventId === null || !byId.has(eventId)) return [];

  const currentDay = frame && Number.isFinite(frame.day) && frame.day >= 1 ? Math.floor(frame.day) : 1;
  const chain = [];
  const policyRoots = [];
  const seen = new Set();

  function formatStep(ev, isPolicy) {
    const idKey = ev.id !== undefined && ev.id !== null ? String(ev.id) : 'step';
    const dayTag = formatEventDayPrefix(ev.day, currentDay, lang, false);
    const time = typeof ev.time === 'string' && ev.time.trim() ? formatTime(ev.time) : '';
    const text = typeof ev.text === 'string' && ev.text.trim() ? ev.text.trim() : t(lang, 'fallbackEvent');
    const amountText = Number.isFinite(ev.amount) && ev.amount > 0 ? formatYuan(ev.amount, lang) : '';
    const deltaText = formatEventDelta(ev, opts.personId || null, lang);
    const kindLabel = isPolicy ? t(lang, 'policyTag') : formatEventKind(ev.kind, lang);
    return { key: idKey, dayTag, time, kindLabel, text, amountText, deltaText, isPolicy };
  }

  let cur = byId.get(eventId);
  let depth = 0;

  while (cur && depth < maxDepth) {
    const idKey = cur.id !== undefined && cur.id !== null ? String(cur.id) : `depth-${depth}`;
    if (seen.has(idKey)) break;
    seen.add(idKey);

    chain.push(formatStep(cur, false));

    // Collect cross-day or same-day policyCause origins attached to any step in the chain.
    const rawPolicies = Array.isArray(cur.policyCause)
      ? cur.policyCause
      : cur.policyCause !== undefined && cur.policyCause !== null
        ? [cur.policyCause]
        : [];
    for (let pi = 0; pi < rawPolicies.length; pi += 1) {
      const pid = rawPolicies[pi];
      if (pid === undefined || pid === null || !byId.has(pid)) continue;
      const pEv = byId.get(pid);
      const pKey = pEv.id !== undefined && pEv.id !== null ? String(pEv.id) : '';
      if (pKey && !seen.has(pKey)) {
        seen.add(pKey);
        policyRoots.push(formatStep(pEv, true));
      }
    }

    if (cur.cause === undefined || cur.cause === null || !byId.has(cur.cause)) break;
    cur = byId.get(cur.cause);
    depth += 1;
  }

  chain.reverse();
  policyRoots.reverse();
  return [...policyRoots, ...chain];
}

/**
 * Project readable events for the current day relevant to a specific resident.
 * Filters out past days and internal P0 plumbing steps from the main feed while resolving
 * full causal + cross-day policyCause traces from the complete frame.events graph.
 * @param {object | null | undefined} frame
 * @param {string} personId
 * @param {'zh' | 'en'} [lang='zh']
 */
export function getResidentEvents(frame, personId, lang = 'zh') {
  if (!personId || !frame || !Array.isArray(frame.events) || frame.events.length === 0) {
    return [];
  }

  const code = normalizeLang(lang);
  const currentDay = Number.isFinite(frame.day) && frame.day >= 1 ? Math.floor(frame.day) : 1;
  const byId = indexFrameEvents(frame);
  const result = [];

  for (let i = 0; i < frame.events.length; i += 1) {
    const ev = frame.events[i];
    if (!ev || !Array.isArray(ev.who) || !ev.who.includes(personId)) continue;
    // Today's resident feed only lists events from the active day (when e.day is stamped).
    if (Number.isFinite(ev.day) && Math.floor(ev.day) !== currentDay) continue;
    if (!isVisibleResidentEvent(ev)) continue;

    const eventId = ev.id !== undefined && ev.id !== null ? ev.id : null;
    const key = eventId !== null ? String(eventId) : `idx-${i}`;
    const time = typeof ev.time === 'string' && ev.time.trim() ? formatTime(ev.time) : '';
    const text = typeof ev.text === 'string' && ev.text.trim() ? ev.text.trim() : t(code, 'fallbackEvent');

    let amountText = '';
    if (Number.isFinite(ev.amount) && ev.amount > 0) {
      amountText = formatYuan(ev.amount, code);
    }

    const deltaText = formatEventDelta(ev, personId, code);
    const chain = eventId !== null
      ? getEventCausalChain(frame, eventId, { lang: code, personId, byId })
      : [];

    let causeText = '';
    if (ev.cause !== undefined && ev.cause !== null) {
      const causeEv = byId.get(ev.cause);
      if (causeEv && typeof causeEv.text === 'string' && causeEv.text.trim()) {
        const dayPrefix = formatEventDayPrefix(causeEv.day, currentDay, code, false);
        const causeTime = typeof causeEv.time === 'string' && causeEv.time.trim()
          ? `${formatTime(causeEv.time)} `
          : '';
        causeText = `${t(code, 'causePrefix')}${dayPrefix ? `${dayPrefix} ` : ''}${causeTime}${causeEv.text.trim()}`;
      }
    }

    let policyText = '';
    const policyStep = chain.find((s) => s.isPolicy);
    if (policyStep) {
      const stamp = [policyStep.dayTag, policyStep.time].filter(Boolean).join(' ');
      policyText = `${t(code, 'policyPrefix')}${stamp ? `${stamp} ` : ''}${policyStep.text}`;
    }

    result.push({ key, eventId, dayTag: '', time, text, amountText, deltaText, causeText, policyText, chain });
  }

  return result;
}

/**
 * Extract normalized personal memories for a resident.
 * @param {object | null | undefined} person
 * @returns {string[]}
 */
export function getResidentMemories(person) {
  if (!person || !Array.isArray(person.memories)) return [];
  const list = [];
  for (let i = 0; i < person.memories.length; i += 1) {
    const item = person.memories[i];
    if (typeof item === 'string' && item.trim()) {
      list.push(item.trim());
    } else if (item && typeof item === 'object') {
      const text = typeof item.text === 'string' ? item.text.trim() : '';
      const time = typeof item.time === 'string' && item.time.trim() ? `${item.time.trim()} ` : '';
      if (text) list.push(`${time}${text}`);
    }
  }
  return list;
}

/**
 * Extract normalized personality traits for a resident.
 * Supports plain object maps ({ extraversion: 4, ... }) and arrays.
 * @param {object | null | undefined} person
 * @param {'zh' | 'en'} [lang='zh']
 * @returns {Array<{ key: string, label: string, value: number, pct: number }>}
 */
export function getResidentTraits(person, lang = 'zh') {
  if (!person) return [];
  const code = normalizeLang(lang);
  const out = [];

  if (person.traits && typeof person.traits === 'object' && !Array.isArray(person.traits)) {
    const orderedKeys = [
      ...TRAIT_ORDER.filter((k) => Object.prototype.hasOwnProperty.call(person.traits, k)),
      ...Object.keys(person.traits).filter((k) => !TRAIT_ORDER.includes(k)),
    ];
    for (let i = 0; i < orderedKeys.length; i += 1) {
      const key = orderedKeys[i];
      const raw = person.traits[key];
      if (!Number.isFinite(raw)) continue;
      const value = Math.round(raw * 100) / 100;
      const pct = value <= 1 && value >= 0 ? Math.round(value * 100) : Math.round(clamp((value / 5) * 100, 0, 100));
      out.push({ key, label: formatTraitName(key, code), value, pct });
    }
  } else if (Array.isArray(person.traits)) {
    for (let i = 0; i < person.traits.length; i += 1) {
      const entry = person.traits[i];
      if (typeof entry === 'string' && entry.trim()) {
        out.push({ key: entry, label: formatTraitName(entry, code), value: 3, pct: 60 });
      } else if (entry && typeof entry === 'object' && entry.key) {
        const val = Number.isFinite(entry.value) ? Math.round(entry.value * 100) / 100 : 0;
        const pct = val <= 1 && val >= 0 ? Math.round(val * 100) : Math.round(clamp((val / 5) * 100, 0, 100));
        out.push({ key: String(entry.key), label: formatTraitName(entry.key, code), value: val, pct });
      }
    }
  }

  return out;
}

/**
 * Project directional trust relationships for a resident.
 * Resolves peer names from frame.people and orders strongest ties first.
 * @param {object | null | undefined} frame
 * @param {object | null | undefined} person
 * @returns {Array<{ id: string, name: string, trust: number, text: string, tone: 'pos' | 'neg' | 'flat' }>}
 */
export function getResidentRelations(frame, person) {
  if (!person || !person.trust || typeof person.trust !== 'object') return [];
  const nameById = new Map();
  if (frame && Array.isArray(frame.people)) {
    for (let i = 0; i < frame.people.length; i += 1) {
      const p = frame.people[i];
      if (p && p.id) nameById.set(p.id, typeof p.name === 'string' && p.name ? p.name : p.id);
    }
  }

  const rows = [];
  for (const [otherId, raw] of Object.entries(person.trust)) {
    if (otherId === person.id) continue;
    const score = typeof raw === 'number'
      ? raw
      : raw && typeof raw === 'object' && Number.isFinite(raw.trust)
        ? raw.trust
        : null;
    if (!Number.isFinite(score)) continue;
    const rounded = Math.round(score * 10) / 10;
    if (rounded === 0) continue;
    const tone = rounded > 0 ? 'pos' : 'neg';
    const text = rounded > 0 ? `+${rounded}` : String(rounded);
    rows.push({
      id: otherId,
      name: nameById.get(otherId) || otherId,
      trust: rounded,
      text,
      tone,
    });
  }

  rows.sort((a, b) => Math.abs(b.trust) - Math.abs(a.trust) || b.trust - a.trust || a.id.localeCompare(b.id));
  return rows;
}

/**
 * Build a read-only summary of town shops, treasury, policies, and recent cash transfers.
 * @param {object | null | undefined} frame
 * @param {'zh' | 'en'} [lang='zh']
 */
export function getLedgerSummary(frame, lang = 'zh') {
  const code = normalizeLang(lang);
  const safeFrame = frame && typeof frame === 'object' ? frame : {};
  const people = Array.isArray(safeFrame.people) ? safeFrame.people : [];
  const rawShops = safeFrame.shops && typeof safeFrame.shops === 'object' ? safeFrame.shops : {};

  let residentsCash = 0;
  for (let i = 0; i < people.length; i += 1) {
    if (people[i] && Number.isFinite(people[i].cash)) {
      residentsCash += people[i].cash;
    }
  }

  const shopKeys = Object.keys(rawShops).length > 0 ? Object.keys(rawShops) : SHOP_IDS;
  const shops = [];
  let shopsCash = 0;
  for (let i = 0; i < shopKeys.length; i += 1) {
    const id = shopKeys[i];
    const s = rawShops[id] && typeof rawShops[id] === 'object' ? rawShops[id] : {};
    const cash = Number.isFinite(s.cash) ? s.cash : 0;
    shopsCash += cash;
    shops.push({
      id,
      name: formatShopName(id, code, s.name),
      cash,
      wage: Number.isFinite(s.wage) ? s.wage : null,
      stock: Number.isFinite(s.stock) ? s.stock : null,
      orders: Number.isFinite(s.orders) ? s.orders : null,
    });
  }

  const treasury = Number.isFinite(safeFrame.treasury) ? safeFrame.treasury : null;
  const price = Number.isFinite(safeFrame.price) ? safeFrame.price : null;
  const tax = Number.isFinite(safeFrame.tax) ? safeFrame.tax : null;
  const subsidy = Number.isFinite(safeFrame.subsidy) ? safeFrame.subsidy : null;

  const currentDay = Number.isFinite(safeFrame.day) && safeFrame.day >= 1 ? Math.floor(safeFrame.day) : 1;
  const byId = indexFrameEvents(safeFrame);
  const transfers = [];
  if (Array.isArray(safeFrame.events)) {
    for (let i = safeFrame.events.length - 1; i >= 0 && transfers.length < 24; i -= 1) {
      const ev = safeFrame.events[i];
      if (!ev || !Number.isFinite(ev.amount) || ev.amount <= 0) continue;
      const eventId = ev.id !== undefined && ev.id !== null ? ev.id : null;
      const key = eventId !== null ? String(eventId) : `tx-${i}`;
      const dayTag = formatEventDayPrefix(ev.day, currentDay, code, currentDay > 1);
      const time = typeof ev.time === 'string' && ev.time.trim() ? formatTime(ev.time) : '';
      const text = typeof ev.text === 'string' && ev.text.trim() ? ev.text.trim() : t(code, 'fallbackEvent');
      const amountText = formatYuan(ev.amount, code);
      const deltaText = formatEventDelta(ev, null, code);
      const chain = eventId !== null
        ? getEventCausalChain(safeFrame, eventId, { lang: code, byId })
        : [];
      const policyStep = chain.find((s) => s.isPolicy);
      const policyText = policyStep
        ? `${t(code, 'policyPrefix')}${[policyStep.dayTag, policyStep.time].filter(Boolean).join(' ')} ${policyStep.text}`.trim()
        : '';
      transfers.push({ key, eventId, dayTag, time, text, amountText, deltaText, causeText: '', policyText, chain });
    }
  }

  return {
    treasury,
    residentsCash: Math.round(residentsCash * 100) / 100,
    shopsCash: Math.round(shopsCash * 100) / 100,
    price,
    tax,
    subsidy,
    shops,
    transfers,
  };
}

/**
 * Build a stable lightweight signature for resident events to skip unchanged DOM writes.
 * @param {Array<object>} rows
 * @param {Set<string>} [expandedKeys]
 * @returns {string}
 */
export function buildEventsSignature(rows, expandedKeys) {
  if (!rows.length) return '';
  let sig = String(rows.length);
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    const open = expandedKeys && expandedKeys.has(r.key) ? '1' : '0';
    const chainLen = Array.isArray(r.chain) ? r.chain.length : 0;
    sig += `|${r.key}:${r.dayTag || ''}:${r.time}:${r.text}:${r.amountText}:${r.deltaText || ''}:${r.causeText}:${r.policyText || ''}:${chainLen}:${open}`;
  }
  return sig;
}

/**
 * Build a stable lightweight signature for comparison rows.
 * @param {Array<object> | null | undefined} comparison
 * @param {1 | 2} activeCapacity
 * @param {'zh' | 'en'} [lang='zh']
 * @returns {string}
 */
export function buildComparisonSignature(comparison, activeCapacity, lang = 'zh') {
  if (!Array.isArray(comparison) || comparison.length === 0) return '';
  let sig = `${lang}:${activeCapacity}#${comparison.length}`;
  for (let i = 0; i < comparison.length; i += 1) {
    const row = comparison[i] || {};
    sig += `|${row.capacity ?? ''}:${row.label ?? ''}:${row.current ?? ''}:${row.name ?? ''}:${row.cash ?? ''}:${row.wages ?? ''}:${row.summary ?? ''}`;
  }
  return sig;
}

/**
 * Build a stable signature for resident profile (memories, traits, relations).
 * @param {string[]} memories
 * @param {Array<object>} traits
 * @param {Array<object>} relations
 * @param {number | null} social
 * @param {'zh' | 'en'} lang
 * @returns {string}
 */
export function buildProfileSignature(memories, traits, relations, social, lang) {
  let sig = `${lang}|s:${social ?? ''}|m:${memories.length}`;
  for (let i = 0; i < memories.length; i += 1) sig += `;${memories[i]}`;
  sig += `|t:${traits.length}`;
  for (let i = 0; i < traits.length; i += 1) sig += `;${traits[i].key}:${traits[i].value}`;
  sig += `|r:${relations.length}`;
  for (let i = 0; i < relations.length; i += 1) sig += `;${relations[i].id}:${relations[i].name}:${relations[i].trust}`;
  return sig;
}

/**
 * Build a stable signature for ledger view.
 * @param {object} summary
 * @param {Set<string>} expandedKeys
 * @param {'zh' | 'en'} lang
 * @returns {string}
 */
export function buildLedgerSignature(summary, expandedKeys, lang) {
  let sig = `${lang}|${summary.treasury ?? ''}|${summary.residentsCash}|${summary.shopsCash}|${summary.price ?? ''}|${summary.tax ?? ''}|${summary.subsidy ?? ''}`;
  for (let i = 0; i < summary.shops.length; i += 1) {
    const s = summary.shops[i];
    sig += `|sh:${s.id}:${s.name}:${s.cash}:${s.wage ?? ''}:${s.stock ?? ''}:${s.orders ?? ''}`;
  }
  for (let i = 0; i < summary.transfers.length; i += 1) {
    const tx = summary.transfers[i];
    const open = expandedKeys && expandedKeys.has(tx.key) ? '1' : '0';
    sig += `|tx:${tx.key}:${tx.dayTag || ''}:${tx.time}:${tx.amountText}:${tx.deltaText}:${tx.policyText || ''}:${open}`;
  }
  return sig;
}
