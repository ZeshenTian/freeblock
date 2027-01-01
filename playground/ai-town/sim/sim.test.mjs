// Pure Node test suite for playground/ai-town/sim.
// Run with: node --test playground/ai-town/sim/sim.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation } from './index.js';
import { RESIDENTS } from './data.js';
import { buildPrivateView, scoreChoices } from './decision.js';
import { draw } from './engine.js';
import { english } from './english.js';
import { auditEconomyLedger, runSingleVariableExperiments } from './experiments.js';
import { bank, FLOWER_BRIDGE } from './map.js';

const EXPECTED_IDS = RESIDENTS.map((r) => r.id);
const INITIAL_CASH = Object.fromEntries(RESIDENTS.map((r) => [r.id, r.cash]));
const HAS_CHINESE = /[\u4e00-\u9fff]/;
const TIME_RE = /^(0[7-9]|1[0-9]|2[0-2]):[0-5]\d$/;

function assertFrameSchema(frame, expectedCapacity) {
  assert.deepEqual(
    Object.keys(frame).sort(),
    ['capacity', 'day', 'ended', 'events', 'people', 'price', 'shops', 'subsidy', 'tax', 'time', 'treasury'],
  );
  assert.ok(Number.isInteger(frame.day) && frame.day >= 1);
  assert.match(frame.time, TIME_RE);
  assert.equal(typeof frame.ended, 'boolean');
  assert.equal(frame.capacity, expectedCapacity);
  assert.ok(Number.isInteger(frame.treasury) && frame.treasury >= 0);
  assert.ok(Number.isInteger(frame.price) && frame.price >= 2 && frame.price <= 10);
  assert.ok(Number.isInteger(frame.tax) && frame.tax >= 0 && frame.tax <= 50);
  assert.ok(Number.isInteger(frame.subsidy) && frame.subsidy >= 0 && frame.subsidy <= 5);

  assert.deepEqual(Object.keys(frame.shops).sort(), ['bakery', 'books', 'dock']);
  for (const shopId of ['bakery', 'books', 'dock']) {
    const s = frame.shops[shopId];
    assert.deepEqual(Object.keys(s).sort(), ['cash', 'name', 'orders', 'stock', 'wage']);
    assert.ok(Number.isInteger(s.cash) && s.cash >= 0);
    assert.match(s.name, HAS_CHINESE);
    assert.ok(Number.isInteger(s.wage) && s.wage >= 1 && s.wage <= 40);
    assert.ok(Number.isInteger(s.stock) && s.stock >= 0);
    assert.ok(Number.isInteger(s.orders) && s.orders >= 0);
  }

  assert.ok(Array.isArray(frame.people));
  assert.equal(frame.people.length, 10);
  assert.deepEqual(
    frame.people.map((p) => p.id),
    EXPECTED_IDS,
  );

  for (const p of frame.people) {
    assert.deepEqual(
      Object.keys(p).sort(),
      [
        'action', 'age', 'cash', 'energy', 'goal', 'id', 'job', 'memories',
        'moving', 'name', 'place', 'social', 'traits', 'trust', 'why', 'x', 'yaw', 'z',
      ],
    );
    assert.equal(typeof p.id, 'string');
    assert.match(p.name, HAS_CHINESE);
    assert.ok(Number.isInteger(p.age) && p.age > 0);
    assert.ok(Number.isInteger(p.cash) && p.cash >= 0);
    assert.ok(typeof p.energy === 'number' && p.energy >= 0 && p.energy <= 100);
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.yaw));
    assert.ok(Math.abs(p.yaw) <= Math.PI + 1e-9, `${p.id}.yaw out of [-PI, PI]: ${p.yaw}`);
    assert.equal(typeof p.moving, 'boolean');
    if (frame.ended) assert.equal(p.moving, false, `${p.id} must not be moving after day ended`);
    assert.ok(Number.isInteger(p.social) && p.social >= 1 && p.social <= 5);
    assert.ok(p.job === null || typeof p.job === 'string');
    assert.ok(Array.isArray(p.memories));
    assert.deepEqual(
      Object.keys(p.traits).sort(),
      ['altruism', 'ambition', 'duty', 'extraversion', 'risk', 'thrift'],
    );
    assert.equal(p.traits.extraversion, p.social);
    assert.equal(Object.keys(p.trust).length, 9);
    for (const field of ['action', 'why', 'goal', 'place']) {
      assert.equal(typeof p[field], 'string', `${p.id}.${field} must be string`);
      assert.match(p[field], HAS_CHINESE, `${p.id}.${field} must be readable Chinese: ${p[field]}`);
    }
  }

  assert.ok(Array.isArray(frame.events));
  let prevId = 0;
  let prevDay = 1;
  let prevTime = '07:00';
  const allowedEventKeys = new Set([
    'amount', 'after', 'before', 'cause', 'day', 'id', 'kind', 'policyCause', 'text', 'time', 'who',
  ]);
  for (const e of frame.events) {
    for (const k of Object.keys(e)) {
      assert.ok(allowedEventKeys.has(k), `Unexpected event key ${k} on #${e.id}`);
    }
    for (const req of ['cause', 'day', 'id', 'kind', 'text', 'time', 'who']) {
      assert.ok(req in e, `Missing required event key ${req} on #${e.id}`);
    }
    assert.ok(Number.isInteger(e.id) && e.id === prevId + 1);
    prevId = e.id;
    assert.ok(Number.isInteger(e.day) && e.day >= prevDay);
    if (e.day > prevDay) {
      prevDay = e.day;
      prevTime = '07:00';
    }
    assert.equal(typeof e.kind, 'string');
    assert.ok(Array.isArray(e.who) && e.who.length >= 1);
    for (const actorId of e.who) assert.equal(typeof actorId, 'string');
    assert.match(e.text, HAS_CHINESE);
    assert.match(e.time, TIME_RE);
    assert.ok(e.time >= prevTime, `Event #${e.id} time ${e.time} < previous ${prevTime}`);
    prevTime = e.time;
    if (e.cause !== null) {
      assert.ok(Number.isInteger(e.cause) && e.cause >= 1 && e.cause < e.id, `Invalid cause ${e.cause} on #${e.id}`);
    }
    if ('amount' in e) {
      assert.ok(Number.isInteger(e.amount) && e.amount > 0, `Invalid amount ${e.amount} on #${e.id}`);
      assert.ok(Array.isArray(e.before) && e.before.length === 2, `Transfer #${e.id} missing before balances`);
      assert.ok(Array.isArray(e.after) && e.after.length === 2, `Transfer #${e.id} missing after balances`);
      assert.equal(e.after[0], e.before[0] - e.amount, `Transfer #${e.id} debit mismatch`);
      assert.equal(e.after[1], e.before[1] + e.amount, `Transfer #${e.id} credit mismatch`);
    }
  }
}

function assertCausalAndSettlementInvariants(frame) {
  const byId = new Map(frame.events.map((e) => [e.id, e]));
  const wagesByShop = { bakery: 0, books: 0, dock: 0 };
  const paidResidents = new Set();
  const income = Object.fromEntries(EXPECTED_IDS.map((id) => [id, 0]));
  const expense = Object.fromEntries(EXPECTED_IDS.map((id) => [id, 0]));

  for (const e of frame.events) {
    if (e.cause !== null) {
      assert.ok(byId.has(e.cause), `Missing causal event #${e.cause} referenced by #${e.id}`);
    }
    if (e.kind === 'wage') {
      const [shop, residentId] = e.who;
      assert.ok(shop in wagesByShop, `Unexpected wage payer ${shop}`);
      assert.ok(!paidResidents.has(residentId), `Duplicate wage for ${residentId} on #${e.id}`);
      paidResidents.add(residentId);
      wagesByShop[shop]++;
      assert.ok(wagesByShop[shop] <= frame.capacity, `Shop ${shop} exceeded capacity ${frame.capacity}`);
      income[residentId] += e.amount;

      // Trace wage <- complete <- arrival <- depart <- choice <- reserve <- apply <- choice.
      const complete = byId.get(e.cause);
      assert.equal(complete?.kind, 'complete');
      assert.deepEqual(complete.who, [residentId]);
      const arrival = byId.get(complete.cause);
      assert.equal(arrival?.kind, 'arrival');
      assert.deepEqual(arrival.who, [residentId]);
      const depart = byId.get(arrival.cause);
      assert.equal(depart?.kind, 'depart');
      assert.deepEqual(depart.who, [residentId]);
      const choice2 = byId.get(depart.cause);
      assert.equal(choice2?.kind, 'choice');
      const reserve = byId.get(choice2.cause);
      assert.equal(reserve?.kind, 'reserve');
      assert.deepEqual(reserve.who, [residentId]);
      const apply = byId.get(reserve.cause);
      assert.equal(apply?.kind, 'apply');
      assert.deepEqual(apply.who, [residentId]);
    } else if (e.kind === 'purchase') {
      const [residentId] = e.who;
      expense[residentId] += e.amount;
    }
  }

  for (const p of frame.people) {
    assert.equal(
      p.cash,
      INITIAL_CASH[p.id] + income[p.id] - expense[p.id],
      `Ledger mismatch for ${p.id}`,
    );
  }
}

function runAndVerifyMovement(seed, capacity) {
  const sim = createSimulation({ seed, capacity });
  let prev = sim.snapshot();
  assertFrameSchema(prev, capacity);
  assert.equal(prev.time, '07:00');
  assert.equal(prev.ended, false);

  let sawMoving = false;
  let totalBridgeCrossings = 0;
  const adaBridgeSamples = [];

  // Step through the whole day at 10Hz chunks (each chunk executes 3 fixed 1/30s steps).
  for (let i = 0; i < 1500; i++) {
    sim.advance(0.1);
    const cur = sim.snapshot();
    for (let k = 0; k < cur.people.length; k++) {
      const a = prev.people[k];
      const b = cur.people[k];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      assert.ok(dist <= 0.25, `${b.id} teleported ${dist.toFixed(3)}m in 0.1s`);
      if (b.moving) sawMoving = true;

      // Any position inside the river corridor must lie on the Flower Bridge deck.
      const westBank = bank(-1, b.z);
      const eastBank = bank(1, b.z);
      if (b.x > westBank + 0.05 && b.x < eastBank - 0.05) {
        assert.ok(
          Math.abs(b.z - FLOWER_BRIDGE.z) < FLOWER_BRIDGE.w / 2,
          `${b.id} entered river off Flower Bridge at (${b.x.toFixed(2)}, ${b.z.toFixed(2)})`,
        );
        if (b.id === 'Ada') adaBridgeSamples.push([b.x, b.z]);
      }

      // Sign change across x = 0 must happen on the Flower Bridge.
      if (a.x * b.x < 0 || b.x === 0) {
        const midZ = (a.z + b.z) / 2;
        assert.ok(
          Math.abs(midZ - FLOWER_BRIDGE.z) < FLOWER_BRIDGE.w / 2,
          `${b.id} crossed x=0 off Flower Bridge at z=${midZ.toFixed(2)}`,
        );
        totalBridgeCrossings++;
      }
    }
    prev = cur;
  }

  assert.equal(prev.ended, true);
  assert.equal(prev.time, '22:00');
  assert.equal(prev.day, 1);
  assert.ok(sawMoving, 'At least one resident must move during the day');
  assertFrameSchema(prev, capacity);
  assertCausalAndSettlementInvariants(prev);
  return { end: prev, totalBridgeCrossings, adaBridgeSamples };
}

test('API defaults, validation, and no auto-day-rollover', () => {
  const def = createSimulation();
  const s0 = def.snapshot();
  assert.equal(s0.day, 1);
  assert.equal(s0.capacity, 2);
  assert.equal(s0.time, '07:00');
  assert.equal(s0.ended, false);

  // Non-positive or non-finite advance is a no-op.
  def.advance(0);
  def.advance(-10);
  def.advance(Number.NaN);
  assert.deepEqual(def.snapshot(), s0);

  // Advancing past bedtime stops cleanly at day 1 22:00 without rolling over.
  def.advance(500);
  const sEnd = def.snapshot();
  assert.equal(sEnd.day, 1);
  assert.equal(sEnd.time, '22:00');
  assert.equal(sEnd.ended, true);

  // Further advance and finishDay calls after ended are idempotent no-ops.
  def.advance(30);
  def.finishDay();
  assert.deepEqual(def.snapshot(), sEnd);

  assert.throws(() => createSimulation({ capacity: 0 }), RangeError);
  assert.throws(() => createSimulation({ capacity: 3 }), RangeError);
  assert.throws(() => createSimulation({ capacity: '2' }), RangeError);
  assert.throws(() => createSimulation({ seed: Number.NaN }), RangeError);
  assert.throws(() => createSimulation({ seed: Number.POSITIVE_INFINITY }), RangeError);
});

test('Shared P0 sample: seed 23 capacity 2 (Ada crosses bridge, bakery wage 12 -> cash 30)', () => {
  const { end, adaBridgeSamples } = runAndVerifyMovement(23, 2);
  const ada = end.people.find((p) => p.id === 'Ada');
  assert.equal(ada.cash, 30);
  assert.ok(adaBridgeSamples.length > 0, 'Ada must physically cross the Flower Bridge');

  const adaEvents = end.events.filter((e) => e.who.includes('Ada'));
  const cross = adaEvents.find((e) => e.kind === 'cross' && e.text.includes('花桥'));
  assert.ok(cross, 'Ada must record a Flower Bridge crossing event');

  const wage = adaEvents.find((e) => e.kind === 'wage' && e.who[0] === 'bakery' && e.who[1] === 'Ada');
  assert.ok(wage, 'Ada must receive bakery wage');
  assert.equal(wage.amount, 12);

  const complete = end.events.find((e) => e.id === wage.cause);
  assert.equal(complete?.kind, 'complete');
  assert.match(complete.text, /面包店/);
});

test('Shared P0 sample: seed 23 capacity 1 (Ada rejected at bakery & books, meets Nora at flower cart -> cash 18)', () => {
  const { end } = runAndVerifyMovement(23, 1);
  const ada = end.people.find((p) => p.id === 'Ada');
  assert.equal(ada.cash, 18);

  const adaEvents = end.events.filter((e) => e.who.includes('Ada'));
  assert.ok(
    adaEvents.some((e) => e.kind === 'blocked' && e.text.includes('面包店班次已满')),
    'Ada must be rejected from bakery',
  );
  assert.ok(
    adaEvents.some((e) => e.kind === 'blocked' && e.text.includes('旧书摊班次已满')),
    'Ada must be rejected from bookstall',
  );
  assert.equal(
    adaEvents.filter((e) => e.kind === 'wage').length,
    0,
    'Ada must not receive any wage in single-seat run',
  );

  const meetNora = adaEvents.find(
    (e) => e.kind === 'meet' && e.who.includes('Ada') && e.who.includes('Nora') && e.text.includes('花车旁'),
  );
  assert.ok(meetNora, 'Ada must meet Nora at 花车旁');
  assert.ok(Number.isInteger(meetNora.cause) && meetNora.cause < meetNora.id);
});

test('Multi-seed verification across 6 additional seeds (both capacities)', () => {
  const seeds = [7, 11, 19, 42, 77, 101];
  const signatures = new Set();

  for (const seed of seeds) {
    for (const capacity of [2, 1]) {
      const { end } = runAndVerifyMovement(seed, capacity);
      const wages = end.events.filter((e) => e.kind === 'wage');
      assert.ok(wages.length >= 1 && wages.length <= 3 * capacity);
      assert.equal(
        end.events.filter((e) => /路不通|就地歇脚/.test(e.text)).length,
        0,
        `Unexpected navigation failure on seed=${seed}, capacity=${capacity}`,
      );
      signatures.add(end.people.map((p) => `${p.id}:${p.cash}`).join(','));
    }
  }

  // Different seeds and capacities should produce distinct economic outcomes.
  assert.ok(signatures.size >= 4, `Expected varied outcomes across seeds, got ${signatures.size}`);
});

test('Fast-forward consistency: 30Hz, 60Hz, 6x, chunked, and finishDay produce identical results', () => {
  for (const [seed, capacity] of [
    [23, 2],
    [23, 1],
    [42, 2],
  ]) {
    // 1) Normal 30Hz
    const sim30 = createSimulation({ seed, capacity });
    for (let i = 0; i < 4500; i++) sim30.advance(1 / 30);

    // 2) 60Hz frame steps + mid-day checkpoint at 45s
    const sim60 = createSimulation({ seed, capacity });
    for (let i = 0; i < 2700; i++) sim60.advance(1 / 60);
    const mid60 = sim60.snapshot();
    for (let i = 0; i < 6300; i++) sim60.advance(1 / 60);

    // 3) 6x fast-forward (0.1s simulated per tick) + mid-day checkpoint at 45s
    const sim6x = createSimulation({ seed, capacity });
    for (let i = 0; i < 450; i++) sim6x.advance(0.1);
    const mid6x = sim6x.snapshot();
    for (let i = 0; i < 1050; i++) sim6x.advance(0.1);

    // 4) Single chunk to 45s + finishDay()
    const simChunk = createSimulation({ seed, capacity });
    simChunk.advance(45);
    const midChunk = simChunk.snapshot();
    simChunk.finishDay();

    // 5) Direct finishDay()
    const simDirect = createSimulation({ seed, capacity });
    simDirect.finishDay();

    assert.deepEqual(mid6x, mid60, `Mid-day 6x vs 60Hz mismatch (seed=${seed}, cap=${capacity})`);
    assert.deepEqual(midChunk, mid60, `Mid-day chunk vs 60Hz mismatch (seed=${seed}, cap=${capacity})`);

    const expected = sim30.snapshot();
    assert.deepEqual(sim60.snapshot(), expected, `60Hz vs 30Hz mismatch (seed=${seed}, cap=${capacity})`);
    assert.deepEqual(sim6x.snapshot(), expected, `6x vs 30Hz mismatch (seed=${seed}, cap=${capacity})`);
    assert.deepEqual(simChunk.snapshot(), expected, `Chunk+finishDay vs 30Hz mismatch (seed=${seed}, cap=${capacity})`);
    assert.deepEqual(simDirect.snapshot(), expected, `Direct finishDay vs 30Hz mismatch (seed=${seed}, cap=${capacity})`);
  }
});

test('Snapshot isolation: historical snapshots remain intact and caller mutations do not leak', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });

  const snap0 = sim.snapshot();
  const snap0Copy = structuredClone(snap0);

  sim.advance(45);
  const snapMid = sim.snapshot();
  const snapMidCopy = structuredClone(snapMid);

  // Mutate snapMid aggressively.
  snapMid.day = 99;
  snapMid.time = '00:00';
  snapMid.ended = true;
  snapMid.people[0].cash = -999;
  snapMid.people[0].x = 9999;
  snapMid.people.push({ id: 'Ghost' });
  snapMid.events[0].text = 'TAMPERED';
  snapMid.events[0].who.push('Ghost');
  snapMid.events.push({ id: 999999, kind: 'fake', who: ['Ghost'], text: '假事件', cause: null, time: '22:00' });

  // Live simulation and fresh snapshot must be unaffected.
  const snapMidFresh = sim.snapshot();
  assert.deepEqual(snapMidFresh, snapMidCopy);

  // Historical snap0 must still match its original state.
  assert.deepEqual(snap0, snap0Copy);

  // Finishing the day after caller mutated snapMid must still match a clean reference run.
  sim.finishDay();
  const ref = createSimulation({ seed: 23, capacity: 2 });
  ref.finishDay();
  assert.deepEqual(sim.snapshot(), ref.snapshot());
  assert.deepEqual(snap0, snap0Copy);
});

test('Jittery frame stepping and interleaved concurrent instances stay deterministic and isolated', () => {
  const simJitter = createSimulation({ seed: 23, capacity: 2 });
  const simOther = createSimulation({ seed: 23, capacity: 1 });
  const dts = [0.014, 0.019, 0.016, 0.021, 0.013, 0.017, 0.033, 0.008];
  let idx = 0;
  while (!simJitter.snapshot().ended || !simOther.snapshot().ended) {
    const dt = dts[idx % dts.length];
    simJitter.advance(dt);
    simOther.advance(dt * 6);
    idx++;
  }

  const ref2 = createSimulation({ seed: 23, capacity: 2 });
  ref2.finishDay();
  const ref1 = createSimulation({ seed: 23, capacity: 1 });
  ref1.finishDay();

  assert.deepEqual(simJitter.snapshot(), ref2.snapshot());
  assert.deepEqual(simOther.snapshot(), ref1.snapshot());
});

test('P1 save/load: mid-day JSON roundtrip restores in-flight tasks identically', () => {
  for (const [seed, capacity, cutSeconds] of [
    [23, 2, 12.5], // Ada mid-walk / bridge approach
    [23, 2, 31.4], // Mid-shift and active movement
    [23, 1, 24.7], // Rejections and flower-cart encounter in flight
    [42, 2, 63.2], // Mid-afternoon
  ]) {
    const ref = createSimulation({ seed, capacity });
    ref.advance(cutSeconds);
    const midSnap = ref.snapshot();
    const payload = ref.save();
    assert.equal(payload.version, 2);

    // Must survive strict JSON roundtrip without NaN/Infinity/undefined loss.
    const rawJson = JSON.stringify(payload);
    const parsed = JSON.parse(rawJson);

    // Mutate original payload to verify isolation.
    payload.clock.stepCount = 99999;
    payload.engine.people.Ada.cash = 99999;

    const restored = createSimulation({ save: parsed });
    assert.deepEqual(restored.snapshot(), midSnap, `Immediate snapshot mismatch at ${cutSeconds}s`);

    // Advance both with small steps and verify identical progression to 22:00.
    while (!ref.snapshot().ended) {
      ref.advance(0.5);
      restored.advance(0.5);
      assert.deepEqual(restored.snapshot(), ref.snapshot());
    }
    assert.equal(restored.snapshot().ended, true);
    assertCausalAndSettlementInvariants(restored.snapshot());
  }
});

test('P1 save validation: malformed or unsupported saves are rejected cleanly', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });
  sim.advance(10);
  const good = sim.save();

  assert.throws(() => createSimulation({ save: 'not-an-object' }), RangeError);
  assert.throws(() => createSimulation({ save: { ...good, version: 999 } }), RangeError);

  const badClock = structuredClone(good);
  badClock.clock.stepCount = -1;
  assert.throws(() => createSimulation({ save: badClock }), RangeError);

  const missingAda = structuredClone(good);
  delete missingAda.engine.people.Ada;
  assert.throws(() => createSimulation({ save: missingAda }), RangeError);

  const badCoord = structuredClone(good);
  badCoord.mover.bodies.Ada.x = Number.NaN;
  assert.throws(() => createSimulation({ save: badCoord }), RangeError);

  const badPolicy = structuredClone(good);
  badPolicy.engine.tax = 99;
  assert.throws(() => createSimulation({ save: badPolicy }), RangeError);

  const badShop = structuredClone(good);
  badShop.engine.shops.bakery.wage = 0;
  assert.throws(() => createSimulation({ save: badShop }), RangeError);
});

test('P1 multi-day nextDay() rollover and cross-day save/load', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });
  assert.equal(sim.nextDay(), false, 'nextDay() must return false before day ends');

  sim.finishDay();
  const day1End = sim.snapshot();
  assert.equal(day1End.day, 1);
  assert.equal(day1End.ended, true);
  const day1EventsCount = day1End.events.length;

  assert.equal(sim.nextDay(), true, 'nextDay() must return true from ended state');
  const day2Start = sim.snapshot();
  assert.equal(day2Start.day, 2);
  assert.equal(day2Start.time, '07:00');
  assert.equal(day2Start.ended, false);
  assert.ok(day2Start.events.length > day1EventsCount, 'Day 2 morning must emit new events');
  assert.equal(sim.nextDay(), false, 'nextDay() must return false again once Day 2 started');

  // Save mid-Day-2, reload, and verify exact match through Day 3.
  sim.advance(42.3);
  const reloaded = createSimulation({ save: JSON.parse(JSON.stringify(sim.save())) });

  sim.finishDay();
  reloaded.finishDay();
  const day2End = sim.snapshot();
  assert.deepEqual(reloaded.snapshot(), day2End);
  assert.equal(day2End.day, 2);
  assert.equal(day2End.ended, true);

  assert.equal(sim.nextDay(), true);
  assert.equal(reloaded.nextDay(), true);
  sim.finishDay();
  reloaded.finishDay();
  assert.deepEqual(reloaded.snapshot(), sim.snapshot());
  assert.equal(sim.snapshot().day, 3);
  assert.equal(sim.snapshot().ended, true);

  // Verify resident cash conservation across all 3 days from event stream.
  const day3End = sim.snapshot();
  const net = Object.fromEntries(EXPECTED_IDS.map((id) => [id, INITIAL_CASH[id]]));
  for (const e of day3End.events) {
    if (!e.amount) continue;
    const [from, to] = e.who;
    if (from in net) net[from] -= e.amount;
    if (to in net) net[to] += e.amount;
  }
  for (const p of day3End.people) {
    assert.equal(p.cash, net[p.id], `3-day cash conservation failed for ${p.id}`);
  }
});

test('P2 wage vs order quote separation: mid-shift wage change does not retroactively pay active shift', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });
  // At 07:00 morning, Ada and Gabriella have already reserved bakery shifts at wage 12.
  const start = sim.snapshot();
  assert.equal(start.shops.bakery.wage, 12);
  const ada0 = start.people.find((p) => p.id === 'Ada');
  assert.equal(ada0.job, 'bakery');

  // Raise bakery wage to 25 while Day 1 shifts are already accepted.
  assert.equal(sim.intervene({ kind: 'wage', shop: 'bakery', value: 25 }), true);
  assert.equal(sim.snapshot().shops.bakery.wage, 25);

  sim.finishDay();
  const day1 = sim.snapshot();
  const day1Wages = day1.events.filter((e) => e.day === 1 && e.kind === 'wage' && e.who[0] === 'bakery');
  assert.equal(day1Wages.length, 2);
  for (const w of day1Wages) {
    assert.equal(w.amount, 12, 'Already-accepted Day 1 shifts must still pay locked wage 12');
  }
  const day1Sales = day1.events.filter((e) => e.day === 1 && e.kind === 'sale' && e.who[1] === 'bakery');
  for (const s of day1Sales) {
    assert.equal(s.amount, 14, 'External order quote must stay fixed at initial wage + 2 (14)');
  }

  // On Day 2, bakery hires under new wage 25, while quote remains 14.
  assert.equal(sim.nextDay(), true);
  sim.finishDay();
  const day2 = sim.snapshot();
  const day2Wages = day2.events.filter((e) => e.day === 2 && e.kind === 'wage' && e.who[0] === 'bakery');
  assert.ok(day2Wages.length >= 1, 'Bakery should hire at least one worker on Day 2');
  for (const w of day2Wages) {
    assert.equal(w.amount, 25, 'Day 2 shift must pay new intervened wage 25');
    assert.ok(Number.isInteger(w.policyCause), 'Day 2 wage must trace back to wage intervention');
  }
  const day2Sales = day2.events.filter((e) => e.day === 2 && e.kind === 'sale' && e.who[1] === 'bakery');
  for (const s of day2Sales) {
    assert.equal(s.amount, 14, 'Order quote must remain decoupled at 14 even when wage is 25');
  }
});

test('P2 interventions: grant, directed trust, social, profile, capacity, price, tax, subsidy, validation', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });
  const initTreasury = sim.snapshot().treasury;

  // Invalid inputs return false without throwing or mutating state.
  assert.equal(sim.intervene(null), false);
  assert.equal(sim.intervene({ kind: 'unknown' }), false);
  assert.equal(sim.intervene({ kind: 'wage', shop: 'bakery', value: 0 }), false);
  assert.equal(sim.intervene({ kind: 'wage', shop: 'bakery', value: 41 }), false);
  assert.equal(sim.intervene({ kind: 'wage', shop: 'cafe', value: 15 }), false);
  assert.equal(sim.intervene({ kind: 'capacity', value: 3 }), false);
  assert.equal(sim.intervene({ kind: 'grant', id: 'Ada', value: 0 }), false);
  assert.equal(sim.intervene({ kind: 'grant', id: 'Ada', value: 51 }), false);
  assert.equal(sim.intervene({ kind: 'grant', id: 'Ghost', value: 10 }), false);
  assert.equal(sim.intervene({ kind: 'social', id: 'Ada', value: 6 }), false);
  assert.equal(sim.intervene({ kind: 'trust', id: 'Ada', target: 'Ada', value: 3 }), false);
  assert.equal(sim.intervene({ kind: 'trust', id: 'Ada', target: 'Nora', value: 6 }), false);
  assert.equal(sim.intervene({ kind: 'price', value: 1 }), false);
  assert.equal(sim.intervene({ kind: 'tax', value: 51 }), false);
  assert.equal(sim.intervene({ kind: 'subsidy', value: 6 }), false);
  assert.equal(sim.intervene({ kind: 'profile', id: 'Ada', traits: { extraversion: 3 } }), false);

  // Grant from treasury to Ada.
  const adaCash0 = sim.snapshot().people.find((p) => p.id === 'Ada').cash;
  assert.equal(sim.intervene({ kind: 'grant', id: 'Ada', value: 25 }), true);
  const afterGrant = sim.snapshot();
  assert.equal(afterGrant.treasury, initTreasury - 25);
  assert.equal(afterGrant.people.find((p) => p.id === 'Ada').cash, adaCash0 + 25);
  const grantEv = afterGrant.events.find((e) => e.kind === 'grant');
  assert.ok(grantEv && grantEv.amount === 25 && grantEv.who[0] === 'treasury' && grantEv.who[1] === 'Ada');
  assert.equal(afterGrant.events.find((e) => e.id === grantEv.cause)?.kind, 'intervene');

  // Directed trust: Ada -> Nora only.
  assert.equal(sim.intervene({ kind: 'trust', id: 'Ada', target: 'Nora', value: 4 }), true);
  const afterTrust = sim.snapshot();
  assert.equal(afterTrust.people.find((p) => p.id === 'Ada').trust.Nora, 4);
  assert.equal(afterTrust.people.find((p) => p.id === 'Nora').trust.Ada, 0);

  // Social and 6-dim profile sync.
  assert.equal(sim.intervene({ kind: 'social', id: 'Ada', value: 1 }), true);
  assert.equal(sim.snapshot().people.find((p) => p.id === 'Ada').social, 1);
  assert.equal(sim.snapshot().people.find((p) => p.id === 'Ada').traits.extraversion, 1);

  const newTraits = { extraversion: 5, ambition: 2, risk: 1, altruism: 5, thrift: 5, duty: 2 };
  assert.equal(sim.intervene({ kind: 'profile', id: 'Ada', traits: newTraits }), true);
  const afterProfile = sim.snapshot().people.find((p) => p.id === 'Ada');
  assert.deepEqual(afterProfile.traits, newTraits);
  assert.equal(afterProfile.social, 5);

  // Policy interventions: price, tax, subsidy, capacity.
  assert.equal(sim.intervene({ kind: 'price', value: 6 }), true);
  assert.equal(sim.intervene({ kind: 'tax', value: 25 }), true);
  assert.equal(sim.intervene({ kind: 'subsidy', value: 2 }), true);
  assert.equal(sim.intervene({ kind: 'capacity', value: 1 }), true);

  // Save & restore mid-day after interventions must preserve every policy & profile identically.
  sim.advance(20);
  const restored = createSimulation({ save: JSON.parse(JSON.stringify(sim.save())) });
  sim.finishDay();
  restored.finishDay();
  assert.deepEqual(restored.snapshot(), sim.snapshot());

  // After day ended, grant must be rejected (no post-close ledger mutation).
  assert.equal(sim.intervene({ kind: 'grant', id: 'Ada', value: 5 }), false);

  // Tax events must exist and treasury balance must reconcile.
  const end = sim.snapshot();
  assert.equal(end.price, 6);
  assert.equal(end.tax, 25);
  assert.equal(end.subsidy, 2);
  assert.equal(end.capacity, 1);
  assert.ok(end.events.some((e) => e.kind === 'tax'), 'Wage tax must be collected into treasury');
  assert.ok(end.events.some((e) => e.kind === 'subsidy'), 'Subsidy must be disbursed from treasury');
});

test('P3 six-dimension Soul traits measurably shift scoring under identical dilemmas', () => {
  const baseWorld = {
    day: 2,
    t: 10,
    price: 6,
    tax: 0,
    subsidy: 0,
    shops: {
      bakery: { name: '面包店', wage: 16, stock: 4, orders: 2 },
      books: { name: '旧书摊', wage: 14, stock: 2, orders: 2 },
      dock: { name: '花店', wage: 16, stock: 2, orders: 2 },
    },
  };
  const makePerson = (traits) => ({
    id: 'Ada',
    name: '阿达',
    age: 39,
    retired: false,
    cash: 18,
    energy: 65,
    home: 'homeAda',
    at: 'homeAda',
    skills: { bakery: 2, books: 2, dock: 2 },
    traits,
    preferences: { social: traits.extraversion },
    job: null,
    last: '',
    ate: false,
    paid: null,
    tried: [],
    quitShops: [],
    bonds: [],
    venture: null,
    memories: [],
  });
  const evalWith = (traits) => {
    const view = buildPrivateView(baseWorld, makePerson(traits), { Nora: 0 });
    const opts = scoreChoices(view, { shift: null, turn: 1, seed: 23, draw });
    return Object.fromEntries(opts.map((o) => [o.shop ? `work:${o.shop}` : o.kind, o.score]));
  };

  const neutral = { extraversion: 3, ambition: 3, risk: 3, altruism: 3, thrift: 3, duty: 3 };
  const sNeutral = evalWith(neutral);

  // Each of the 6 dimensions must shift its target action score in the expected direction.
  assert.ok(evalWith({ ...neutral, extraversion: 5 }).visit > evalWith({ ...neutral, extraversion: 1 }).visit);
  assert.ok(evalWith({ ...neutral, ambition: 5 })['work:bakery'] > evalWith({ ...neutral, ambition: 1 })['work:bakery']);
  assert.ok(evalWith({ ...neutral, risk: 5 }).walk > evalWith({ ...neutral, risk: 1 }).walk);
  assert.ok(evalWith({ ...neutral, risk: 5 })['work:books'] > evalWith({ ...neutral, risk: 1 })['work:books']);
  assert.ok(evalWith({ ...neutral, altruism: 5 }).visit > evalWith({ ...neutral, altruism: 1 }).visit);
  assert.ok(evalWith({ ...neutral, thrift: 5 }).meal < evalWith({ ...neutral, thrift: 1 }).meal);
  assert.ok(evalWith({ ...neutral, duty: 5 })['work:bakery'] > evalWith({ ...neutral, duty: 1 })['work:bakery']);
  assert.ok(evalWith({ ...neutral, duty: 5 }).rest < evalWith({ ...neutral, duty: 1 }).rest);
  assert.ok(Number.isFinite(sNeutral.visit));

  // Verify profile intervention changes actual simulated behavior on Day 2 under same seed.
  const simSocial = createSimulation({ seed: 23, capacity: 1 });
  const simSolitary = createSimulation({ seed: 23, capacity: 1 });
  assert.equal(
    simSocial.intervene({
      kind: 'profile',
      id: 'Gino',
      traits: { extraversion: 5, ambition: 1, risk: 1, altruism: 5, thrift: 5, duty: 3 },
    }),
    true,
  );
  assert.equal(
    simSolitary.intervene({
      kind: 'profile',
      id: 'Gino',
      traits: { extraversion: 1, ambition: 1, risk: 5, altruism: 1, thrift: 1, duty: 1 },
    }),
    true,
  );
  simSocial.finishDay();
  simSolitary.finishDay();
  const socialVisits = simSocial.snapshot().events.filter((e) => e.kind === 'depart' && e.who[0] === 'Gino' && e.text.includes('找人聊聊')).length;
  const solitaryVisits = simSolitary.snapshot().events.filter((e) => e.kind === 'depart' && e.who[0] === 'Gino' && e.text.includes('找人聊聊')).length;
  assert.ok(socialVisits > solitaryVisits, `High extraversion/altruism Gino (${socialVisits}) should visit more than solitary Gino (${solitaryVisits})`);
});

test('P3 major choices (quit/start/move/bond), precondition refusals, and strict memory isolation', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });

  // 1) Refusals on invalid preconditions across residents.
  assert.equal(sim.intervene({ kind: 'quit', id: 'Gino' }), false, 'Retired Gino with no job cannot quit');
  assert.equal(sim.intervene({ kind: 'start', id: 'Gino', shop: 'bakery' }), false, 'Retired resident cannot start venture');
  assert.equal(sim.intervene({ kind: 'start', id: 'Leo', shop: 'bakery' }), false, 'Leo (cash 3) cannot afford 15 startup cost');
  assert.equal(sim.intervene({ kind: 'move', id: 'Leo' }), false, 'Leo (cash 3) cannot afford 5 moving cost');
  assert.equal(sim.intervene({ kind: 'bond', id: 'Ada', target: 'Ada' }), false, 'Cannot bond with self');

  // Directed distrust causes bond refusal.
  assert.equal(sim.intervene({ kind: 'trust', id: 'Nora', target: 'Ada', value: -2 }), true);
  assert.equal(sim.intervene({ kind: 'bond', id: 'Ada', target: 'Nora' }), false, 'Bond must be refused when target distrusts initiator');
  // Restore Nora's trust toward Ada -> bond succeeds.
  assert.equal(sim.intervene({ kind: 'trust', id: 'Nora', target: 'Ada', value: 1 }), true);
  assert.equal(sim.intervene({ kind: 'bond', id: 'Ada', target: 'Nora' }), true);
  assert.equal(sim.intervene({ kind: 'bond', id: 'Ada', target: 'Nora' }), false, 'Duplicate bond must be rejected');

  // 2) Valid quit (Gabriella quits bakery shift -> seat released, job null, replans).
  assert.equal(sim.intervene({ kind: 'quit', id: 'Gabriella', shop: 'dock' }), false, 'Wrong shop name on quit must fail');
  assert.equal(sim.intervene({ kind: 'quit', id: 'Gabriella', shop: 'bakery' }), true);
  assert.equal(sim.snapshot().people.find((p) => p.id === 'Gabriella').job, null);

  // 3) Valid start (Bianca has cash 39 -> starts books venture, pays 15).
  const biancaCash0 = sim.snapshot().people.find((p) => p.id === 'Bianca').cash;
  assert.equal(sim.intervene({ kind: 'start', id: 'Bianca', shop: 'cafe' }), true);
  assert.equal(sim.snapshot().people.find((p) => p.id === 'Bianca').cash, biancaCash0 - 15);
  assert.equal(sim.snapshot().people.find((p) => p.id === 'Bianca').job, 'cafe');
  assert.equal(sim.intervene({ kind: 'start', id: 'Bianca', shop: 'tea' }), false, 'Cannot start second venture');

  // 4) Valid move (Luca has cash 22 -> moves to west bank near bakery, pays 5).
  const lucaCash0 = sim.snapshot().people.find((p) => p.id === 'Luca').cash;
  assert.equal(sim.intervene({ kind: 'move', id: 'Luca', shop: 'bakery' }), true);
  assert.equal(sim.snapshot().people.find((p) => p.id === 'Luca').cash, lucaCash0 - 5);

  // 5) Strict private memory isolation across all 10 residents.
  const snap = sim.snapshot();
  for (const p of snap.people) {
    const joined = p.memories.join('\n');
    if (p.id === 'Ada' || p.id === 'Nora') {
      assert.match(joined, /结成亲密伙伴/, `${p.id} must remember bonding`);
    } else {
      assert.doesNotMatch(joined, /结成亲密伙伴/, `Memory leak: ${p.id} must not know about Ada-Nora bond`);
    }
    if (p.id === 'Gabriella') {
      assert.match(joined, /辞职/, 'Gabriella must remember quitting');
    } else {
      assert.doesNotMatch(joined, /辞职/, `Memory leak: ${p.id} must not know Gabriella quit`);
    }
    if (p.id === 'Bianca') {
      assert.match(joined, /创办咖啡小站/, 'Bianca must remember starting cafe');
    } else {
      assert.doesNotMatch(joined, /创办咖啡小站/, `Memory leak: ${p.id} must not know Bianca started cafe`);
    }
    if (p.id === 'Luca') {
      assert.match(joined, /搬家/, 'Luca must remember moving');
    } else {
      assert.doesNotMatch(joined, /搬家/, `Memory leak: ${p.id} must not know Luca moved`);
    }
  }

  // Save/load after P3 major choices must continue identically and reconcile ledger cleanly.
  sim.advance(25);
  const restored = createSimulation({ save: JSON.parse(JSON.stringify(sim.save())) });
  sim.finishDay();
  restored.finishDay();
  assert.deepEqual(restored.snapshot(), sim.snapshot());

  // Verify Gabriella never received a bakery wage after quitting.
  const gabWages = sim.snapshot().events.filter((e) => e.kind === 'wage' && e.who[1] === 'Gabriella' && e.who[0] === 'bakery');
  assert.equal(gabWages.length, 0, 'Gabriella must not be paid by bakery after quitting');
});

test('P4 economy reconciliation: stock/orders constraints, household aid, venture income, and zero drift', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });
  // Bond Gabriella (wealthy: 54) with Gino (cash: 2), and have Bianca start a venture.
  assert.equal(sim.intervene({ kind: 'bond', id: 'Gabriella', target: 'Gino' }), true);
  assert.equal(sim.intervene({ kind: 'start', id: 'Bianca', shop: 'books' }), true);
  assert.equal(sim.intervene({ kind: 'price', value: 5 }), true);

  for (let d = 1; d <= 3; d++) {
    sim.finishDay();
    const snap = sim.snapshot();
    const audit = auditEconomyLedger(snap);
    assert.equal(audit.ok, true, `Day ${d} ledger audit failed: ${audit.reason}`);
    if (d < 3) assert.equal(sim.nextDay(), true);
  }

  const end = sim.snapshot();
  assert.ok(
    end.events.some((e) => e.kind === 'household' && e.who[0] === 'Gabriella' && e.who[1] === 'Gino'),
    'Wealthy bonded partner Gabriella must share household funds with low-cash Gino on Day 2+',
  );
  assert.ok(
    end.events.some((e) => e.kind === 'ventureIncome' && e.who[1] === 'Bianca'),
    'Bianca must receive venture income on Day 2+',
  );
  // Bakery orders must decrement as shifts fulfill external orders.
  assert.ok(end.shops.bakery.orders <= 2 && end.shops.bakery.stock >= 0);
});

test('P4 single-variable experiments (wage, price, tax/subsidy) and counterexamples', () => {
  const report = runSingleVariableExperiments({ seed: 23, days: 4 });

  // Every single scenario must pass full double-entry ledger audit.
  for (const [label, run] of [
    ['baseline', report.baseline],
    ['wage28', report.wage.wage28],
    ['wage40', report.wage.wage40],
    ['price9', report.price.price9],
    ['tax40', report.fiscal.tax40],
    ['subsidy5x5d', report.fiscal.subsidy5x5d],
    ['tax30Subsidy3', report.fiscal.tax30Subsidy3],
  ]) {
    assert.equal(run.auditOk, true, `Scenario ${label} failed ledger audit`);
  }

  // 1) Wage counterexample: raising bakery wage to 40 above fixed quote 14 cuts hiring via budget constraint.
  assert.ok(
    report.wage.wage40.bakeryShifts < report.baseline.bakeryShifts,
    `Expected wage=40 shifts (${report.wage.wage40.bakeryShifts}) < baseline (${report.baseline.bakeryShifts})`,
  );
  assert.ok(report.wage.wage40.bakeryBudgetRejects > 0, 'High wage must trigger budget rejections');

  // 2) Price counterexample: tripling breakfast price reduces meal volume.
  assert.ok(
    report.price.price9.mealCount < report.baseline.mealCount,
    `Expected price=9 meals (${report.price.price9.mealCount}) < baseline (${report.baseline.mealCount})`,
  );

  // 3) Tax & subsidy: tax increases treasury; excessive subsidy drains treasury cleanly without printing money.
  assert.ok(report.fiscal.tax40.taxCollected > 0);
  assert.ok(report.fiscal.tax40.treasury > report.baseline.treasury);
  assert.ok(report.fiscal.subsidy5x5d.treasury < 5, 'Unsustainable subsidy must exhaust treasury');
  assert.ok(report.fiscal.subsidy5x5d.subsidyEvents < 50, 'Subsidy must stop when treasury is exhausted');
  assert.ok(report.fiscal.tax30Subsidy3.taxCollected > 0 && report.fiscal.tax30Subsidy3.subsidyPaid > 0);

  // All three counterexamples must be documented.
  assert.equal(report.counterexamples.length, 3);
});

test('P6 english(frame): pure translation with zero leftover CJK across all events, memories, 12 interiors, and appointments', () => {
  const sim = createSimulation({ seed: 23, capacity: 2 });
  // Exercise every intervention kind across 2 days to generate every event & memory template.
  sim.intervene({ kind: 'wage', shop: 'bakery', value: 40 });
  sim.intervene({ kind: 'capacity', value: 2 });
  sim.intervene({ kind: 'grant', id: 'Leo', value: 20 });
  sim.intervene({ kind: 'social', id: 'Marta', value: 5 });
  sim.intervene({
    kind: 'profile',
    id: 'Sofia',
    traits: { extraversion: 4, ambition: 5, risk: 4, altruism: 3, thrift: 2, duty: 4 },
  });
  sim.intervene({ kind: 'trust', id: 'Ada', target: 'Nora', value: 4 });
  sim.intervene({ kind: 'price', value: 5 });
  sim.intervene({ kind: 'tax', value: 20 });
  sim.intervene({ kind: 'subsidy', value: 2 });
  sim.intervene({ kind: 'quit', id: 'Gabriella', shop: 'bakery' });
  sim.intervene({ kind: 'start', id: 'Bianca', shop: 'cafe' });
  sim.intervene({ kind: 'move', id: 'Luca', shop: 'bakery' });
  sim.intervene({ kind: 'bond', id: 'Gabriella', target: 'Gino' });
  sim.finishDay();
  sim.nextDay();
  sim.finishDay();

  const zhFrame = sim.snapshot();
  const zhBefore = structuredClone(zhFrame);
  const enFrame = english(zhFrame);

  // Purity: input frame must remain completely untouched.
  assert.deepEqual(zhFrame, zhBefore);
  enFrame.people[0].name = 'MUTATED';
  enFrame.events[0].text = 'MUTATED';
  assert.deepEqual(zhFrame, zhBefore);

  const enClean = english(zhFrame);
  for (const s of Object.values(enClean.shops)) {
    assert.doesNotMatch(s.name, HAS_CHINESE, `Leftover CJK in shop name: ${s.name}`);
  }
  for (const p of enClean.people) {
    for (const field of ['name', 'action', 'why', 'goal', 'place']) {
      assert.doesNotMatch(p[field], HAS_CHINESE, `Leftover CJK in ${p.id}.${field}: ${p[field]}`);
    }
    for (const mem of p.memories) {
      assert.doesNotMatch(mem, HAS_CHINESE, `Leftover CJK in ${p.id} memory: ${mem}`);
    }
  }
  for (const e of enClean.events) {
    assert.doesNotMatch(e.text, HAS_CHINESE, `Leftover CJK in event #${e.id} (${e.kind}): ${e.text}`);
  }

  // Verify Router-injected appointments and all 12 new interior spot names from scene/shops.js.
  const twelveInteriors = [
    '面包店柜台', '面包店案台', '旧书摊印版台', '旧书摊柜台',
    '花店整理台', '花店花艺台', '河岸咖啡馆内', '杂货铺内',
    '湖滨旅馆大堂', '裁缝铺内', '河岸茶馆内', '陶器坊内',
  ];
  const synthetic = structuredClone(zhFrame);
  synthetic.people[0].action = '去花桥赴约';
  synthetic.people[0].why = '答应了今天在花桥见面。';
  synthetic.people[0].memories.push('第1天到花桥赴约');
  synthetic.events.push({
    id: synthetic.events.length + 1,
    day: 2,
    kind: 'depart',
    who: ['Ada'],
    text: '去花桥赴约 · 花桥',
    cause: null,
    time: '12:00',
  });
  for (let i = 0; i < twelveInteriors.length; i++) {
    const spot = twelveInteriors[i];
    synthetic.people[i % synthetic.people.length].place = spot;
    synthetic.events.push({
      id: synthetic.events.length + 1,
      day: 2,
      kind: 'arrival',
      who: ['Ada'],
      text: '抵达' + spot,
      cause: null,
      time: '12:05',
    });
    const enCheck = english(synthetic);
    assert.doesNotMatch(enCheck.people[i % synthetic.people.length].place, HAS_CHINESE, `Untranslated spot: ${spot}`);
  }
  const enSyn = english(synthetic);
  assert.equal(enSyn.people[0].action, 'Meet at Flower Bridge');
  assert.equal(enSyn.people[0].why, 'Promised to meet at Flower Bridge today.');
  assert.ok(enSyn.people[0].memories.includes('Day 1: kept an appointment at Flower Bridge'));
  for (const e of enSyn.events) {
    assert.doesNotMatch(e.text, HAS_CHINESE, `Leftover CJK in synthetic event: ${e.text}`);
  }
});
