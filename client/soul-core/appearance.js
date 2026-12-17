import { invalid, isRecord } from './cards.js';

export const APPEARANCE_EXTENSION_KEY = 'ciw/foundryCitizen';
export const APPEARANCE_GENDERS = ['female', 'male'];
export const APPEARANCE_AGE_GROUPS = ['young', 'adult', 'mature'];
export const APPEARANCE_SLOTS = ['hair', 'top', 'bottom', 'shoes'];
export const APPEARANCE_MORPH_KEYS = [
  'faceWidth', 'jawWidth', 'chinHeight', 'cheekbone',
  'noseWidth', 'noseLength', 'eyeSize', 'eyeSpacing', 'eyeTilt',
  'browHeight', 'mouthWidth', 'weight', 'shoulderWidth', 'waistRatio',
  'ageDetail', 'facialHairOrMakeup',
];
export const HEIGHT_RANGE = { min: 1.55, max: 1.90 };

const morphKeySet = new Set(APPEARANCE_MORPH_KEYS);
const slotKeySet = new Set(APPEARANCE_SLOTS);
const dyeSlotRe = /^[a-z][a-zA-Z0-9_-]{0,31}$/;
const itemIdRe = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
const hexColorRe = /^#[0-9a-fA-F]{6}$/;
const forbiddenKeys = new Set(['__proto__', 'constructor', 'prototype']);

function round2(value) {
  return Math.round(value * 100) / 100;
}

function assertSafeKey(key, context) {
  if (forbiddenKeys.has(key)) invalid(`角色外观 ${context} 包含非法键名。`);
}

function validateItemId(value, context) {
  if (typeof value !== 'string' || !itemIdRe.test(value)) {
    invalid(`角色外观 ${context} 需要有效的部件编号。`);
  }
  return value;
}

export function validateCitizenExtension(raw) {
  if (raw === undefined) return undefined;
  if (!isRecord(raw)) invalid('角色外观扩展 ciw/foundryCitizen 必须是对象。');
  const out = {};
  if (raw.id !== undefined) {
    if (typeof raw.id !== 'string' || !raw.id.trim() || raw.id.length > 64 || !itemIdRe.test(raw.id)) {
      invalid('角色外观 id 需要是有效的角色标识。');
    }
    out.id = raw.id;
  }
  if (raw.gender !== undefined) {
    if (!APPEARANCE_GENDERS.includes(raw.gender)) {
      invalid('角色外观 gender 仅支持 female 或 male。');
    }
    out.gender = raw.gender;
  }
  if (raw.height !== undefined) {
    if (typeof raw.height !== 'number' || !Number.isFinite(raw.height)
        || raw.height < HEIGHT_RANGE.min || raw.height > HEIGHT_RANGE.max) {
      invalid(`角色身高需要在 ${HEIGHT_RANGE.min} 至 ${HEIGHT_RANGE.max} 米之间。`);
    }
    out.height = round2(raw.height);
  }
  if (raw.appearance !== undefined) {
    if (!isRecord(raw.appearance)) invalid('角色外观 appearance 必须是对象。');
    const source = raw.appearance;
    const appearance = {};
    if (source.ageGroup !== undefined) {
      if (!APPEARANCE_AGE_GROUPS.includes(source.ageGroup)) {
        invalid('角色年龄段仅支持 young、adult 或 mature。');
      }
      appearance.ageGroup = source.ageGroup;
    }
    if (source.skinTone !== undefined) {
      if (typeof source.skinTone !== 'number' || !Number.isFinite(source.skinTone)
          || source.skinTone < -1 || source.skinTone > 1) {
        invalid('角色肤色数值需要在 -1 至 1 之间。');
      }
      appearance.skinTone = round2(source.skinTone);
    }
    if (source.morphs !== undefined) {
      if (!isRecord(source.morphs)) invalid('角色五官与形体 morphs 必须是对象。');
      const morphs = {};
      for (const [key, value] of Object.entries(source.morphs)) {
        assertSafeKey(key, 'morphs');
        if (!morphKeySet.has(key)) continue;
        if (typeof value !== 'number' || !Number.isFinite(value) || value < -1 || value > 1) {
          invalid(`角色参数 ${key} 需要在 -1 至 1 之间。`);
        }
        morphs[key] = round2(value);
      }
      appearance.morphs = morphs;
    }
    if (source.items !== undefined) {
      if (!isRecord(source.items)) invalid('角色穿搭 items 必须是对象。');
      const items = {};
      for (const [slot, itemId] of Object.entries(source.items)) {
        assertSafeKey(slot, 'items');
        if (!slotKeySet.has(slot)) invalid(`角色穿搭不支持槽位 ${slot}。`);
        items[slot] = validateItemId(itemId, `items.${slot}`);
      }
      appearance.items = items;
    }
    if (source.accessories !== undefined) {
      if (!Array.isArray(source.accessories) || source.accessories.length > 16) {
        invalid('角色配饰 accessories 必须是最多 16 项的列表。');
      }
      const seen = new Set();
      const accessories = [];
      for (const entry of source.accessories) {
        const id = validateItemId(entry, 'accessories');
        if (!seen.has(id)) {
          seen.add(id);
          accessories.push(id);
        }
      }
      appearance.accessories = accessories;
    }
    if (source.dyes !== undefined) {
      if (!isRecord(source.dyes)) invalid('角色染色 dyes 必须是对象。');
      const dyes = {};
      for (const [slot, hex] of Object.entries(source.dyes)) {
        assertSafeKey(slot, 'dyes');
        if (!dyeSlotRe.test(slot)) invalid(`染色槽位 ${slot} 无效。`);
        if (typeof hex !== 'string' || !hexColorRe.test(hex)) {
          invalid(`染色 ${slot} 需要 #RRGGBB 格式颜色值。`);
        }
        dyes[slot] = hex.toLowerCase();
      }
      appearance.dyes = dyes;
    }
    out.appearance = appearance;
  }
  return out;
}

export function extractCitizenAppearance(card) {
  const raw = card?.data?.extensions?.[APPEARANCE_EXTENSION_KEY];
  return raw === undefined ? null : validateCitizenExtension(raw);
}

export function writeCitizenAppearance(card, patch) {
  const normalized = validateCitizenExtension(patch);
  card.data.extensions ||= {};
  card.data.extensions[APPEARANCE_EXTENSION_KEY] = normalized;
  return normalized;
}
