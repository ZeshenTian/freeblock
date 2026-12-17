import catalog from '../soul/catalog.json' with { type: 'json' };
import {
  APPEARANCE_EXTENSION_KEY,
  APPEARANCE_GENDERS,
  APPEARANCE_SLOTS,
  HEIGHT_RANGE,
} from '../../client/soul-core/appearance.js';
import { neutral } from './controls.js';

const spec = 'chara_card_v3';
const specVersion = '3.0';
const studioKey = 'freeblock/character-studio';
const martaKey = 'freeblock/lake-marta';
const textLimits = { name: 80, description: 12000, personality: 12000, goal: 12000 };
const dyeSlots = [...APPEARANCE_SLOTS, 'iris', 'lip'];
const controlKeys = Object.keys(neutral);
const itemsById = new Map(catalog.items.map((item) => [item.id, item]));
const studioHair = new Set(['silk-bob', 'silk-up']);

// These outfits use Studio modules in place of the town's tailored pieces.
const martaOutfits = new Map([
  ['straw', { hair: 'low-pony', topDye: '#f5edd9' }],
  ['sailor', { hair: 'low-pony', topDye: '#263841' }],
  ['poppy', { hair: 'long-layers', topDye: '#7e2e26' }],
]);

function own(record, key) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return undefined;
  return Object.getOwnPropertyDescriptor(record, key)?.value;
}

function publicText(value, fallback, key) {
  return (typeof value === 'string' ? value : fallback).slice(0, textLimits[key]);
}

function boundedNumber(value, fallback, min, max) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function validItem(id, gender, slot) {
  if (slot === 'top' && id === 'training-kit') return true;
  if (gender === 'female' && slot === 'hair' && studioHair.has(id)) return true;
  const item = itemsById.get(id);
  return item?.slot === slot && Boolean(item.variants[gender]?.url);
}

function validDye(value) {
  return typeof value === 'string' && value.length === 7 && /^#[0-9a-f]{6}$/i.test(value);
}

function pickDyes(source, fallback = {}) {
  const dyes = {};
  for (const slot of dyeSlots) {
    const value = own(source, slot);
    const defaultValue = own(fallback, slot);
    if (validDye(value)) dyes[slot] = value;
    else if (validDye(defaultValue)) dyes[slot] = defaultValue;
  }
  return dyes;
}

function pickItems(source, gender, fallback = {}) {
  const items = {};
  const catalogDefaults = catalog.defaults[gender].appearance.items;
  for (const slot of APPEARANCE_SLOTS) {
    const id = own(source, slot);
    const defaultId = own(fallback, slot);
    if (validItem(id, gender, slot)) items[slot] = id;
    else if (validItem(defaultId, gender, slot)) items[slot] = defaultId;
    else items[slot] = catalogDefaults[slot];
  }
  return items;
}

function pickValues(source, fallback) {
  const values = {};
  for (const key of controlKeys) {
    if (fallback && !Object.hasOwn(fallback, key)) continue;
    values[key] = boundedNumber(own(source, key), own(fallback, key) ?? neutral[key], key === 'freckles' ? 0 : -1, 1);
  }
  return values;
}

function migrateFoundry(source) {
  const id = own(source, 'id');
  const roster = typeof id === 'string' && Object.hasOwn(catalog.roster, id) ? catalog.roster[id] : null;
  const requestedGender = own(source, 'gender');
  const gender = APPEARANCE_GENDERS.includes(requestedGender) ? requestedGender : roster?.gender;
  const body = gender === roster?.gender ? roster : catalog.defaults[gender];
  const appearance = own(source, 'appearance');
  const values = {};
  for (const key of controlKeys) {
    const value = key === 'skinTone' ? own(appearance, 'skinTone') : own(own(appearance, 'morphs'), key);
    const defaultValue = key === 'skinTone' ? body?.appearance.skinTone : own(body?.appearance.morphs, key);
    values[key] = Number.isFinite(value) ? value : defaultValue;
  }
  return {
    goal: '',
    gender,
    height: boundedNumber(own(source, 'height'), body?.height, HEIGHT_RANGE.min, HEIGHT_RANGE.max),
    items: gender ? pickItems(own(appearance, 'items'), gender, body?.appearance.items) : undefined,
    dyes: pickDyes(own(appearance, 'dyes'), body?.appearance.dyes),
    values,
  };
}

function migrateMarta(source) {
  const outfit = martaOutfits.get(own(source, 'outfit'));
  const faceWidth = own(source, 'faceWidth');
  const jawWidth = own(source, 'jawWidth');
  if (!outfit || ![faceWidth, jawWidth].every((value) => Number.isInteger(value) && Math.abs(value) <= 40)) {
    throw new Error('Invalid Marta outfit card');
  }
  return {
    goal: '',
    gender: 'female',
    height: 1.672,
    items: { hair: outfit.hair, top: 'knitted-top', bottom: 'cargo', shoes: 'white-sneakers' },
    dyes: { hair: '#77391d', top: outfit.topDye, bottom: '#c3ad86' },
    // The town adds these sliders to Marta's original base at 1/100 per step.
    values: { faceWidth: (12 + faceWidth) / 100, jawWidth: jawWidth / 100, weight: -0.21 },
  };
}

export function readCard(card, defaults) {
  const version = own(card, 'spec_version');
  const data = own(card, 'data');
  if (
    own(card, 'spec') !== spec ||
    (version !== specVersion && version !== 3) ||
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data)
  ) {
    throw new Error('Choose a Character Card V3 JSON file');
  }
  const extensions = own(data, 'extensions');
  let appearance = own(extensions, studioKey);
  if (appearance === undefined) {
    const marta = own(extensions, martaKey);
    appearance = marta === undefined ? migrateFoundry(own(extensions, APPEARANCE_EXTENSION_KEY)) : migrateMarta(marta);
  }
  const requestedGender = own(appearance, 'gender');
  const gender = APPEARANCE_GENDERS.includes(requestedGender) ? requestedGender : defaults.gender;
  return {
    name: publicText(own(data, 'name'), defaults.name, 'name'),
    description: publicText(own(data, 'description'), defaults.description, 'description'),
    personality: publicText(own(data, 'personality'), defaults.personality, 'personality'),
    goal: publicText(own(appearance, 'goal'), defaults.goal, 'goal'),
    gender,
    height: boundedNumber(own(appearance, 'height'), defaults.height, HEIGHT_RANGE.min, HEIGHT_RANGE.max),
    items: pickItems(own(appearance, 'items'), gender, defaults.items),
    dyes: pickDyes(own(appearance, 'dyes'), defaults.dyes),
    values: pickValues(own(appearance, 'values'), defaults.values),
  };
}

export function writeCard(state) {
  const gender = APPEARANCE_GENDERS.includes(own(state, 'gender')) ? state.gender : 'female';
  return {
    spec,
    spec_version: specVersion,
    data: {
      name: publicText(own(state, 'name'), '', 'name'),
      description: publicText(own(state, 'description'), '', 'description'),
      personality: publicText(own(state, 'personality'), '', 'personality'),
      scenario: '',
      first_mes: '',
      mes_example: '',
      creator_notes: '',
      system_prompt: '',
      post_history_instructions: '',
      alternate_greetings: [],
      group_only_greetings: [],
      tags: [],
      creator: 'FreeBlock',
      character_version: '1',
      extensions: {
        [studioKey]: {
          goal: publicText(own(state, 'goal'), '', 'goal'),
          gender,
          height: boundedNumber(
            own(state, 'height'),
            catalog.defaults[gender].height,
            HEIGHT_RANGE.min,
            HEIGHT_RANGE.max
          ),
          items: pickItems(own(state, 'items'), gender),
          dyes: pickDyes(own(state, 'dyes')),
          values: pickValues(own(state, 'values')),
        },
      },
    },
  };
}
