import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, readCard } from '../client/director/soul-card.js';

const base = { version: 1, name: 'Mika', calm: 50, playful: 50, appetite: 50 };

test('portable card keeps only known fields and round trips Unicode', () => {
  const value = { ...base, name: '小雨' };
  assert.deepEqual(readCard(JSON.parse(JSON.stringify({ ...value, url: 'unused' }))), value);
});

test('invalid cards cannot replace a preview', () => {
  for (const delta of [
    { version: 2 },
    { name: ' ' },
    { name: 'a'.repeat(25) },
    { playful: -1 },
    { calm: 101 },
    { appetite: 1.5 },
    { appetite: '45' },
    { calm: undefined },
  ]) {
    assert.throws(() => readCard({ ...base, ...delta }));
  }
});

test('ties prefer calm then playful, traits affect speed and dwell', () => {
  const cafe = decide(base);
  const arcade = decide({ ...base, playful: 90, appetite: 90, calm: 10 });
  const ramen = decide({ ...base, appetite: 51 });
  assert.equal(cafe.moduleId, 'mod_corner_cafe');
  assert.equal(arcade.moduleId, 'mod_retro_arcade');
  assert.equal(ramen.moduleId, 'mod_ramen_shop');
  assert.ok(arcade.speed > cafe.speed && arcade.dwell < cafe.dwell);
});
