import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { createSoulLife } from '../src/soul-life.js';

const at = (x, z, y = 0) => ({ x, y, z });
const defaultTraits = { temper: 45, bravery: 50, curiosity: 50, friendliness: 50, orderliness: 55 };

function scenario(traits = {}, { reachable = () => true, commit = () => ({ active: true }) } = {}) {
  const scene = new Group();
  const root = new Group();
  const model = new Group();
  scene.add(root);
  root.add(model);
  const addProp = (name, position) => {
    const node = new Mesh(new BoxGeometry(.7, .7, .7), new MeshBasicMaterial());
    node.name = name;
    node.position.copy(position);
    model.add(node);
    return node;
  };
  const espresso = addProp('hero_espresso_machine', at(2, -2, 1));
  const chair = addProp('chair', at(-2, -2, .5));
  const seat = { objectId: 'chair', standUpPosition: at(-2, -1.1), seatPosition: at(-2, -2, .52), sitFacing: at(0, 1) };
  const room = {
    root, model, slot: { id: 'cafe', position: at(0, 0), width: 10, depth: 7 },
    entry: { position: at(0, 0), inside: at(.2, -.8), outside: at(0, .8) },
    affordances: { seats: [seat] },
    snapshot: { objects: [], nodes: new Map([['chair', chair]]) },
  };
  const data = new Map([[room.slot.id, room]]);
  const rooms = { values: () => [...data.values()], get: key => data.get(key) };
  const anchor = new Group();
  anchor.position.set(0, 0, .8);
  const played = [];
  const actor = { id: 'citizen', anchor, position: anchor.position,
    mixer: { play: (name, fade, upper) => { if (name) played.push([name, upper]); }, update() {} } };
  const receipts = [];
  let occupied = false, player = at(0, 16);
  const grid = {
    route(from, to) { return { points: reachable(to, from) ? [to] : null }; },
    segmentIsClear(from, to) { return reachable(to, from); },
  };
  const life = createSoulLife({
    actor, soul: { name: traits.name ?? 'Test', traits: { ...defaultTraits, ...traits } },
    rooms, grid, walking: { floorAt: () => 0, blocks: () => false }, benches: [],
    occupiedSeat: () => occupied, getBinding: () => ({ type: 'cafe_espresso' }),
    operate(target, position) {
      const receipt = commit(target, position);
      if (receipt) receipts.push({ kind: target.kind, position: position.clone(), target: target.view.position });
      return receipt;
    },
  });
  function until(predicate, frames = 300) {
    for (let i = 0; i < frames; i++) {
      life.tick(.05, 'en', () => false, null, player);
      const state = life.getState();
      if (predicate(state)) return state;
    }
    return life.getState();
  }
  return { life, data, espresso, chair, seat, played, receipts, until,
    placePlayer: position => { player = position; },
    occupy: () => { occupied = true; } };
}

test('fixed scene and single trait distinguish rest from actual device use', () => {
  const rest = scenario({ curiosity: 10 });
  const explore = scenario({ curiosity: 95 });
  const renamed = scenario({ curiosity: 10, name: 'Renamed' });
  const first = rest.until(state => state.lastAction);
  const second = explore.until(state => state.lastAction);
  assert.equal(first.lastAction.kind, 'seat');
  assert.equal(second.lastAction.type, 'cafe_espresso');
  assert.equal(second.lastAction.effect.active, true);
  assert.equal(explore.receipts.length, 1);
  assert.ok(explore.receipts[0].position.distanceTo(new Vector3().copy(explore.receipts[0].target)) <= .23);
  assert.equal(renamed.until(state => state.lastAction).lastAction.id, first.lastAction.id);
  assert.match(rest.life.getState('zh').reason, /座/);
  assert.ok(rest.played.some(([clip]) => clip === 'sit_down'));
  rest.until(state => state.state === 'stand_up');
  rest.until(state => state.state !== 'stand_up');
  assert.ok(rest.played.some(([clip]) => clip === 'stand_up'));
});

test('a player physically occupying the seat prevents seating and causes another choice', () => {
  const testCase = scenario({ curiosity: 10 });
  const selected = testCase.until(state => state.target?.kind === 'seat');
  assert.equal(selected.target.kind, 'seat');
  testCase.placePlayer({ ...testCase.seat.seatPosition, y: 0 });
  const next = testCase.until(state => state.lastAction);
  assert.equal(next.lastAction.kind, 'operate');
  assert.ok(!next.history.some(record => record.kind === 'seat'));
});

test('an explicitly reserved seat cannot be used', () => {
  const testCase = scenario({ curiosity: 10 });
  testCase.occupy();
  const state = testCase.until(current => current.lastAction);
  assert.equal(state.lastAction?.kind, 'operate');
  assert.ok(!testCase.life.occupiesSeat(testCase.seat.seatPosition));
});

test('removal after planning cancels a real object before committing its effect', () => {
  const testCase = scenario({ curiosity: 95 });
  assert.equal(testCase.until(state => state.state === 'operate').target.kind, 'operate');
  testCase.espresso.removeFromParent();
  const next = testCase.until(state => state.lastAction);
  assert.equal(testCase.receipts.length, 0);
  assert.equal(next.lastAction.kind, 'seat');
});

test('a failed device interaction produces no fabricated success receipt', () => {
  const testCase = scenario({ curiosity: 95 }, { commit: () => null });
  const next = testCase.until(state => state.lastAction);
  assert.equal(testCase.receipts.length, 0);
  assert.equal(next.lastAction.kind, 'seat');
});

test('path failures and removed rooms leave no false behavior record', () => {
  const blocked = scenario({}, { reachable: () => false });
  assert.match(blocked.until(() => false, 50).reason, /nothing free and reachable/);
  assert.equal(blocked.life.getState().history.length, 0);
  const removed = scenario({ curiosity: 95 });
  assert.equal(removed.until(state => state.target).target.kind, 'operate');
  removed.data.delete('cafe');
  assert.match(removed.until(() => false, 50).reason, /nothing free and reachable/);
  assert.equal(removed.life.getState().history.length, 0);
});

test('identical wave position triggers different gestures as friendliness changes', () => {
  const warm = scenario({ friendliness: 75 });
  const quiet = scenario({ friendliness: 45 });
  for (const testCase of [warm, quiet]) {
    assert.equal(testCase.life.react('wave', at(21, .8)), 0);
    assert.equal(testCase.life.react('wave', at(1.4, .8)), 1);
    assert.equal(testCase.life.react('wave', at(1.4, .8)), 0);
  }
  assert.equal(warm.life.getState().lastReaction.action, 'greet_warm');
  assert.ok(warm.played.some(([clip, upper]) => clip === 'wave_greet' && upper));
  assert.equal(quiet.life.getState().lastReaction.action, 'acknowledge');
  assert.ok(quiet.played.some(([clip, upper]) => clip === 'nod_agree' && upper));
});

test('same alarm changes the movement and interrupts an incomplete plan', () => {
  const cautious = scenario({ bravery: 15, temper: 89, curiosity: 95 });
  const bold = scenario({ bravery: 90, temper: 89, curiosity: 95 });
  for (const testCase of [cautious, bold]) {
    assert.equal(testCase.until(state => state.target).target.kind, 'operate');
    assert.equal(testCase.life.react('alarm', at(1.8, .8)), 1);
    testCase.until(() => false, 14);
    assert.equal(testCase.life.getState().target, null);
    assert.equal(testCase.life.getState().history.length, 0);
  }
  assert.equal(cautious.life.getState().lastReaction.action, 'flee');
  assert.ok(cautious.played.some(([clip]) => clip === 'flee_run'));
  assert.equal(bold.life.getState().lastReaction.action, 'confront');
  assert.ok(bold.played.some(([clip, upper]) => clip === 'point_at' && upper));
});

test('batched shop rendering hides the source model without removing its fixtures', () => {
  const testCase = scenario({ curiosity: 95 });
  const room = testCase.data.get('cafe');
  room.model.visible = false;
  room.overview = new Group();
  room.root.add(room.overview);
  assert.equal(testCase.until(state => state.lastAction).lastAction.kind, 'operate');
});
