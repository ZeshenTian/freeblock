import assert from 'node:assert/strict';
import test from 'node:test';
import { createShopEvents } from '../client/director/shop-events.js';
import { stories } from '../client/director/shop-stories.js';

const start = { slotId: 'washer', type: 'laundromat_drum' },
  insert = { slotId: 'games', type: 'arcade_coin' };
function fixture(available = true) {
  const emitted = [];
  const engine = createShopEvents(
    stories,
    () => (available ? 'games' : undefined),
    (e) => emitted.push(e),
  );
  return { engine, emitted };
}
test('a completed cycle yields one token and only a valid series of beats wins once', () => {
  const { engine, emitted } = fixture();
  engine.accept(insert);
  assert.equal(engine.snapshot().stage, 'idle');
  engine.accept(start);
  engine.step(2);
  engine.accept(start);
  engine.step(2);
  assert.equal(engine.snapshot().stage, 'carrying');
  assert.equal(engine.snapshot().target, 'games');
  engine.accept({ ...insert, slotId: 'impostor' });
  assert.equal(engine.snapshot().stage, 'carrying');
  engine.accept(insert);
  assert.equal(engine.snapshot().score, 0);
  for (let i = 0; i < 3; i++) {
    engine.step(1.5);
    engine.hit();
    engine.hit();
    assert.equal(engine.snapshot().score, i + 1);
  }
  engine.step(0.51);
  engine.accept(insert);
  engine.accept(start);
  engine.step(6);
  assert.equal(emitted.filter((e) => e.type === 'guide').length, 1);
  assert.equal(emitted.filter((e) => e.type === 'won').length, 1);
  assert.deepEqual(engine.snapshot().completed, ['token']);
});
test('missing venues, mistakes, interruptions and retry', () => {
  const absent = fixture(false);
  absent.engine.accept(start);
  absent.engine.step(5);
  assert.equal(absent.engine.snapshot().stage, 'idle');
  const { engine } = fixture();
  engine.accept(start);
  engine.step(4);
  engine.accept(insert);
  engine.step(0.3);
  engine.hit();
  engine.step(4.71);
  assert.equal(engine.snapshot().stage, 'carrying');
  engine.accept(insert);
  engine.step(1.5);
  engine.hit();
  engine.interrupt();
  assert.equal(engine.snapshot().stage, 'carrying');
  engine.accept(insert);
  assert.equal(engine.snapshot().score, 0);
  engine.step(1.5);
  engine.hit();
  engine.step(3);
  engine.hit();
  engine.step(0.51);
  assert.deepEqual(engine.snapshot().completed, ['token']);
});
test('configuration and simulation input are validated', () => {
  const story = stories[0];
  for (const bad of [
    [story, story],
    [{ ...story, action: 'eval' }],
    [{ ...story, from: 'not-supported' }],
    [{ ...story, delay: NaN }],
    [{ ...story, to: 'not-a-shop' }],
  ])
    assert.throws(() => createShopEvents(bad));
  const { engine } = fixture();
  assert.throws(() => engine.step(-1));
  assert.throws(() => engine.step(NaN));
  engine.accept(start);
  engine.step(4);
  const report = engine.snapshot();
  report.log.length = 0;
  assert.ok(engine.snapshot().log.length);
});

test('a guide visits the pickup, resumes after a horn and returns to the tour', async () => {
  const { Group, Vector3 } = await import('three');
  const { createCitizenTour } = await import('../client/director/autonomous-citizen.js');
  const roomSlots = [0, 6, 12].map((x) => ({ x, z: 0, y: 0, width: 4, depth: 4, id: String(x) }));
  const rooms = new Map(
    roomSlots.map((slot) => [
      slot.id,
      { slot, entry: { position: slot, outside: { ...slot, z: 0.8 }, inside: { ...slot, z: -1 } } },
    ]),
  );
  const actor = { anchor: new Group(), position: new Vector3(0, 0, 0.8), mixer: { play() {}, update() {} } };
  const tour = createCitizenTour({
    actor,
    rooms,
    town: { roomSlots, roadGraph: { nodes: [] } },
    grid: { route: (a, b) => ({ points: [b] }) },
    walking: { floorAt: () => 0, blocks: () => false },
  });
  tour.guide('12', { zh: '跟我来', en: 'Follow' }, '6');
  let pickup = false;
  for (let i = 0; i < 300; i++) {
    if (i === 26) tour.react('horn', actor.position);
    tour.tick(0.08, 'zh', () => false);
    if (Math.abs(actor.position.x - 6) < 0.01 && actor.position.z > 0.6) pickup = true;
  }
  assert.ok(pickup);
  assert.ok(tour.getState().visited.includes('12'));
  assert.equal(tour.getState().guiding, false);
});

test('a thin curb between open grid cells permits a validated detour but a wall does not', async () => {
  const { Mesh, BoxGeometry } = await import('three');
  const { createWalkGrid } = await import('../client/world/walk-grid.js');
  const ground = new Mesh(new BoxGeometry(6, 0.1, 6));
  const start = { x: -2.25, y: 0, z: 0.15 },
    goal = { x: 2.25, y: 0, z: 0.15 };
  for (const extent of [0.6, Infinity]) {
    const grid = createWalkGrid(
      [ground],
      {
        raycastGround: () => 0,
        hasBodyClearance: ({ x, z }) => Math.abs(x) > 0.095 || Math.abs(z) > extent,
      },
      { walkBounds: { minX: -3, maxX: 3, minZ: -3, maxZ: 3 } },
    );
    assert.equal(grid.segmentIsClear(start, goal), false);
    const { points } = grid.route(start, goal);
    if (!Number.isFinite(extent)) assert.equal(points, null);
    else {
      assert.deepEqual(points?.at(-1), goal);
      points.forEach((point, i) => assert.ok(grid.segmentIsClear(points[i - 1] ?? start, point)));
    }
  }
  ground.geometry.dispose();
  ground.material.dispose();
});

test('the old record needs an active jukebox at the matching bar and is consumed once', () => {
  const { engine, emitted } = fixture();
  const start = { type: 'antique_clock', slotId: 'clock' };
  const use = { type: 'bar_music', slotId: 'games', active: true };
  engine.accept(start);
  engine.step(2);
  engine.accept({ ...use, active: false });
  engine.accept({ ...use, slotId: 'elsewhere' });
  assert.equal(engine.snapshot().stage, 'carrying');
  engine.accept(use);
  engine.accept(use);
  assert.deepEqual(engine.snapshot().completed, ['record']);
  assert.equal(emitted.filter((e) => e.type === 'track').length, 1);
  assert.throws(() => createShopEvents([{ ...stories[1], notes: [NaN] }]), /Invalid track/);
});
