import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fresh,
  actions,
  act,
  sleep,
  run,
  choose,
  birthday,
  nextGeneration,
  stage,
  role,
  calendar,
} from '../examples/generations/game.js';
import { resolveLang, trText } from '../examples/generations/i18n.js';

test('Fixed-seed simulation deterministically evolves across 60+ years to end of life', () => {
  const s1 = fresh(18, 424242);
  const s2 = fresh(18, 424242);

  assert.equal(run(s1, birthday(101), 'study', false), true);
  assert.equal(run(s2, birthday(101), 'study', false), true);

  assert.equal(s1.dead, true);
  assert(s1.age >= 75, `Expected long-horizon lifetime, got age ${s1.age}`);
  assert.equal(s1.day, s2.day);
  assert.equal(s1.money, s2.money);
  assert.deepEqual(s1.book, s2.book);
  assert(s1.book.length >= 10, 'Expected rich milestone ledger');
});

test('Multi-generation handoff preserves lineage, transfers inheritance, and runs cleanly across 3 generations', () => {
  let current = fresh(18, 202601);
  for (let gen = 1; gen <= 3; gen++) {
    assert.equal(current.generation, gen);
    // Pause at crossroads so we can deliberately marry & have a child on Gen 1
    let safety = 0;
    while (!current.dead && safety++ < 40) {
      run(current, birthday(101), gen === 2 ? 'money' : 'habit', true);
      if (current.pending) {
        const pick = ['date', 'wedding', 'baby', 'will'].includes(current.pending.id) ? 0 : 0;
        assert.equal(choose(current, pick), true);
      }
    }
    assert.equal(current.dead, true, `Gen ${gen} should reach end of life`);
    assert(current.book.length > 0);
    if (gen < 3) {
      const prevMoney = current.money;
      const next = nextGeneration(current, 18);
      assert.equal(next.generation, gen + 1);
      assert.equal(next.lineage.length, gen);
      assert.equal(next.dead, false);
      assert.equal(next.age, 18);
      if (prevMoney > 0 && current.heir !== '小镇图书馆') {
        assert(next.money > 823, 'Expected heir to receive family savings');
      }
      current = next;
    }
  }
  assert.equal(current.lineage.length, 2);
});

test('Manual daily actions, sleep, and bilingual English translations contain no leftover CJK', () => {
  assert.equal(resolveLang(''), 'en');
  assert.equal(resolveLang('?lang=zh'), 'zh');
  assert.equal(resolveLang('?lang=en'), 'en');

  const s = fresh(19, 7777);
  const rows = actions(s);
  assert(rows.length > 0);
  const studyAction = rows.find((a) => !a.reason);
  assert(studyAction);
  assert.equal(act(s, studyAction.id), true);
  assert.equal(sleep(s), true);

  run(s, birthday(101), 'friend', false);
  const samples = [
    stage(s),
    role(s),
    ...calendar(s),
    ...s.book.map((e) => e.text),
    ...s.diary.map((e) => e.text),
  ];
  for (const str of samples) {
    const out = trText(str, 'en');
    assert(!/[\u4e00-\u9fff]/.test(out), `Untranslated CJK in "${str}" -> "${out}"`);
  }
});
