import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readCard, writeCard } from '../src/character/cards.js';
import { neutral } from '../src/character/controls.js';
import { importCard } from '../client/soul-core/index.js';

const key = 'freeblock/character-studio';
const defaults = {
  name: '默认角色',
  description: '',
  personality: '',
  goal: '',
  gender: 'female',
  height: 1.65,
  items: { hair: 'street-bob', top: 'knitted-top', bottom: 'a-line-skirt', shoes: 'white-sneakers' },
  dyes: { hair: '#242020', top: '#aa5544', bottom: '#272852', shoes: '#f0f0ee', iris: '#504022', lip: '#dd8855' },
  values: { ...neutral },
};

function drop(path) {
  return JSON.parse(readFileSync(new URL('../docs/drops/' + path + '.json', import.meta.url), 'utf8'));
}

function roundTrip(state, fallback = defaults) {
  return readCard(JSON.parse(JSON.stringify(writeCard(state))), fallback);
}

test('CCv3 round-trips all four profile fields, wardrobe dyes, and sculpt controls', () => {
  const female = {
    ...structuredClone(defaults),
    name: '夏雨',
    description: '图书室的管理员',
    personality: '平静而好奇',
    goal: '找到失踪的明信片',
    height: 1.783,
    items: { ...defaults.items, hair: 'silk-up' },
    dyes: { ...defaults.dyes, shoes: '#1122AA', iris: '#470118', lip: '#120022' },
    values: { ...neutral, jawWidth: -1, forehead: 0.173, lipFull: 1, skinTone: -0.253 },
  };
  const male = {
    ...female,
    gender: 'male',
    height: 1.9,
    items: { hair: 'crew-cut', top: 'blazer', bottom: 'cargo', shoes: 'leather-shoes' },
  };
  assert.deepEqual(roundTrip(female), female);
  assert.deepEqual(roundTrip(male), male);
  assert.equal(roundTrip({ ...female, items: { ...female.items, hair: 'silk-bob' } }).items.hair, 'silk-bob');
  const { card } = importCard(JSON.stringify(writeCard(female)));
  assert.equal(card.data.name, female.name);
  assert.equal(card.data.extensions[key].goal, female.goal);
});

test('unsafe keys, URLs, unsupported values, and mismatched wardrobe parts never reach state or export', () => {
  const card = writeCard(defaults);
  const injected = JSON.parse(
    '{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},"script":"private-marker"}'
  );
  const look = card.data.extensions[key];
  Object.assign(look, { height: 10, gender: 'male', file: 'https://example.test/private-marker.glb' });
  look.items = { ...injected, hair: 'silk-bob', top: 'cargo', bottom: 'https://example.test/private-marker.glb' };
  look.dyes = { ...injected, hair: 'url(private-marker)', top: '#a1b2c3', iris: '#110011\n', lip: '#112' };
  look.values = { ...injected, jawWidth: 2, faceWidth: '-1', noseLength: NaN, eyeSpacing: Infinity, hip: -2 };
  card.data.system_prompt = 'private-marker';
  card.data.extensions['ciw/memory'] = 'private-marker';
  card.data.extensions.history = [{ text: 'private-marker' }];

  const state = readCard(card, defaults);
  assert.deepEqual(state.items, { hair: 'crew-cut', top: 'blazer', bottom: 'cargo', shoes: 'leather-shoes' });
  assert.deepEqual(state.dyes, { ...defaults.dyes, top: '#a1b2c3' });
  assert.deepEqual(state.values, { ...neutral, jawWidth: 1, hip: -1 });
  assert.equal(state.height, 1.9);
  assert.equal({}.polluted, undefined);
  assert.doesNotMatch(JSON.stringify(state), /private-marker|__proto__|constructor/);
  const exportText = JSON.stringify(
    writeCard({
      ...state,
      ...injected,
      memory: 'private-marker',
      values: { ...state.values, ...injected, privateMarker: 0.5, script: 0.5 },
      dyes: { ...state.dyes, ...injected, screen: '#123456' },
    })
  );
  assert.doesNotMatch(exportText, /private-?marker|__proto__|constructor|"script"|"screen"/i);
});

test('invalid envelopes are rejected and inherited or executable properties are ignored', () => {
  for (const card of [
    null,
    [],
    {},
    { spec: 'chara_card_v3', spec_version: '3.0', data: [] },
    { spec: 'chara_card_v2', spec_version: '2.0', data: {} },
    { spec: 'chara_card_v3', spec_version: '2.0', data: {} },
  ]) {
    assert.throws(() => readCard(card, defaults), /Character Card V3/);
  }
  const data = Object.create({ name: 'inherited' });
  Object.defineProperty(data, 'extensions', {
    get() {
      throw new Error('Getter ran');
    },
  });
  assert.deepEqual(readCard({ spec: 'chara_card_v3', spec_version: 3, data }, defaults), defaults);
});

test('Day 11 A-Yin restores the original profile and roster outfit from the real example file', () => {
  const card = drop('day11');
  card.data.extensions['ciw/memory'] = 'private-marker';
  const state = readCard(card, { ...defaults, goal: '给新角色的默认目标' });
  assert.equal(state.name, '阿音');
  assert.equal(state.goal, '');
  assert.equal(state.description, card.data.description);
  assert.equal(state.personality, card.data.personality);
  assert.equal(state.gender, 'female');
  assert.equal(state.height, 1.68);
  assert.equal(state.values.shoulderWidth, -0.04);
  assert.deepEqual(state.items, {
    hair: 'long-layers',
    top: 'wind-shell',
    bottom: 'a-line-skirt',
    shoes: 'canvas-shoes',
  });
  assert.deepEqual(roundTrip(state), state);
  assert.doesNotMatch(JSON.stringify(writeCard(state)), /private-marker|character_book|gtaPersonality/);
});

test('Foundry appearance override restores clothes, body and dyes while bounding unsafe values', () => {
  const card = drop('day14/ayin-knit');
  const look = card.data.extensions['ciw/foundryCitizen'];
  look.height = 1.2;
  look.appearance.morphs.faceWidth = -8;
  look.appearance.items.shoes = 'leather-shoes';
  const state = readCard(card, defaults);
  assert.equal(state.height, 1.55);
  assert.equal(state.values.faceWidth, -1);
  assert.equal(state.values.jawWidth, -0.78);
  assert.equal(state.values.skinTone, -0.1);
  assert.equal(state.dyes.top, '#c85a38');
  // The invalid override falls back to footwear from the same Foundry roster.
  assert.deepEqual(state.items, {
    hair: 'street-bob',
    top: 'knitted-top',
    bottom: 'a-line-skirt',
    shoes: 'canvas-shoes',
  });
});

test('all three legacy Marta outfits import to distinct approximations and preserve face offsets', () => {
  const migratedLooks = new Set();
  for (const outfit of ['straw', 'sailor', 'poppy']) {
    const card = drop('day14/Marta-' + outfit);
    const wardrobe = card.data.extensions['freeblock/lake-marta'];
    wardrobe.faceWidth = 40;
    wardrobe.jawWidth = -31;
    const state = readCard(card, defaults);
    assert.equal(state.name, card.data.name);
    assert.equal(state.description, card.data.description);
    assert.equal(state.personality, card.data.personality);
    assert.equal(state.gender, 'female');
    assert.equal(state.height, 1.672);
    assert.equal(state.values.faceWidth, 0.52);
    assert.equal(state.values.jawWidth, -0.31);
    assert.deepEqual(roundTrip(state), state);
    migratedLooks.add(JSON.stringify([state.items, state.dyes]));
    wardrobe.faceWidth = 41;
    assert.throws(() => readCard(card, defaults), /Invalid Marta/);
  }
  assert.equal(migratedLooks.size, 3);
});
