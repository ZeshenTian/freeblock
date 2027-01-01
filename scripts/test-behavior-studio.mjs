import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, fields, decode, encode, recipe } from '../src/lake/life/settings.js';
import { systems } from '../src/lake/life/town.js';
import { miniTown } from '../src/behavior/walk.js';
import { resolveLang, trText, trSystem, trField, PRESETS } from '../src/behavior/i18n.js';

function simulate(values, days = 1) {
  const t = miniTown(values),
    w = t.state;
  const total = () => Object.values(w.people).reduce((n, p) => p.cash + n, w.treasury + w.outside);
  const initial = total();
  for (let i = 0; i < days * 5000 && w.day <= days; i++) {
    t.tick(1 / 30);
    if (i % 24 === 0) {
      assert.equal(total(), initial);
      for (const p of Object.values(w.people)) assert(p.cash >= 0 && p.energy >= 0 && p.energy <= 100);
    }
  }
  assert.equal(w.day, days + 1, JSON.stringify(values));
  return w.events.filter((e) => e.day <= days);
}

test('Saving a recipe preserves day-one inputs only and rejects malformed data', () => {
  assert.deepEqual(decode(encode({ tax: 30 })), { ...defaults, tax: 30 });
  for (const bad of [null, [], 'bad', { cash: 61 }, { tax: 2.3 }, { x: 1 }, { trust: '77' }])
    assert.throws(() => recipe(bad));
  for (const s of ['{}', '<html>', '{"format":"freeblock.behavior/1","values":{"__proto__":5}}', ' '.repeat(4097)])
    assert.throws(() => decode(s));
});

test('Two conditions at the counter, then a separate meeting on the bridge', () => {
  for (const cash of [12, 20])
    for (const affection of [46, 80]) {
      const events = simulate({ cash, affection });
      const answer = events.find((e) => e.reason);
      const ok = cash === 20 && affection === 80;
      assert.equal(answer.after.includes('答应'), ok);
      assert.equal(answer.reason.includes('余钱不足'), cash === 12);
      assert.equal(answer.reason.includes('好感低于'), affection === 46);
      const meeting = events.find((e) => e.text.includes('碰面'));
      assert.equal(Boolean(meeting), ok);
      if (ok) {
        assert.equal(meeting.cause, answer.id);
        assert(meeting.id > events.find((e) => e.text.includes('交给了外公')).id);
      }
    }
  const later = simulate({ affection: 80, cash: 6, grant: 0 });
  assert(!later.some((e) => e.after.includes('答应')));
});

test('All categories operate. Trust, household, mood and physical conditions change actions', () => {
  const base = simulate({});
  assert.deepEqual(new Set(base.map((e) => e.system)), new Set(systems));
  for (const [config, pattern] of [
    [{ trust: 10 }, /先不接单/],
    [{ family: 99 }, /先去看望/],
    [{ duty: 95 }, /先去看望/],
    [{ optimism: 5 }, /心情低落/],
    [{ ginoEnergy: 10 }, /站累/],
    [{ hunger: 100 }, /站累/],
    [{ grant: 0, cash: 6 }, /树下补上/],
    [{ tax: 30 }, /缴纳销售税/],
    [{ skill: 0 }, /继续跟班/],
    [{ price: 17 }, /先去书摊修照片/],
    [{ budget: 0, price: 18 }, /没有接到修片工作/],
  ]) {
    const matches = (e) => pattern.test(e.text + e.after);
    assert(!base.some(matches));
    assert(simulate(config).some(matches), JSON.stringify(config));
  }
  assert(simulate({ cash: 6 }).some((e) => e.after.includes('赶上了早饭')));
  assert(!simulate({ fee: 28, budget: 18 }).some((e) => e.text.includes('托阿图罗')));
  assert(simulate({ wage: 14 }).some((e) => e.text.includes('当班工钱') && e.after.endsWith('+14')));
  assert.deepEqual(simulate({}), base);
});

test('Pausing is inert. Multiple mornings and extreme controls preserve balances', () => {
  const t = miniTown(defaults),
    state = structuredClone(t.state);
  t.tick(0);
  assert.deepEqual(t.state, state);
  for (const col of [2, 3]) simulate(Object.fromEntries(Object.entries(fields).map(([k, row]) => [k, row[col]])), 3);
  let seed = 9876;
  for (let i = 0; i < 30; i++)
    simulate(
      Object.fromEntries(
        Object.entries(fields).map(([k, [, , a, b]]) => [k, a + ((seed = (seed * 16807) % 2147483647) % (b - a + 1))]),
      ),
      2,
    );
});

test('Bilingual i18n translates all fields, systems, presets and simulated events cleanly to English', () => {
  assert.equal(resolveLang(''), 'en');
  assert.equal(resolveLang('?lang=zh'), 'zh');
  assert.equal(resolveLang('?lang=en'), 'en');
  for (const sys of systems) assert(!/[\u4e00-\u9fff]/.test(trSystem(sys, 'en')), sys);
  for (const [key, row] of Object.entries(fields)) {
    const translated = trField(key, row, 'en');
    assert(!/[\u4e00-\u9fff]/.test(translated.label + translated.sys + translated.unit + translated.hint), key);
  }
  for (const preset of PRESETS) {
    assert(preset.en[0] && preset.zh[0]);
    const events = simulate(preset.values, 1);
    for (const e of events) {
      for (const part of [e.text, e.before, e.after, e.reason].filter(Boolean)) {
        const out = trText(part, 'en');
        assert(!/[\u4e00-\u9fff]/.test(out), `Untranslated CJK in "${part}" -> "${out}"`);
      }
    }
  }
});
