import assert from 'node:assert/strict';
import test from 'node:test';
import { generateTown } from '../client/world/town-generator.js';
import { createRoadTrafficGraph } from '../client/world/road-traffic-graph.js';
import { createWorldController } from '../client/world/world-controller.js';
import { decodeBlueprintFromHash } from '../client/world/world-blueprint.js';
import catalog from '../public/worlds/room-catalog.json' with { type: 'json' };

test('classic shares preserve road, sidewalks, three doorways and driveable traffic', t => {
  const controller = createWorldController({ baseLayout: 'mercer_flagship', seed: 73 });
  const url = new URL(controller.toShareUrl('https://example.org/world-studio/?mode=studio'));
  assert.equal(url.searchParams.has('mode'), false);
  const town = generateTown(decodeBlueprintFromHash(url.hash));
  t.after(() => town.dispose());
  assert.equal(town.blueprint.baseLayout, 'mercer_flagship');
  assert.deepEqual(town.roomSlots.map(slot => [slot.x, slot.z]), [[-8.8, -2.5], [-8.8, -12], [8.8, -2.75]]);
  assert.ok(town.groundSurfaces.some(s => s.surface === 'road' && s.minX < 0 && s.maxX > 0));
  for (const slot of town.roomSlots) {
    const { x, z } = slot.entryPoint;
    assert.ok(town.groundSurfaces.some(s => s.surface === 'sidewalk' && x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ));
  }
  const fleet = createRoadTrafficGraph(town.roadGraph);
  t.after(() => fleet.dispose());
  const before = fleet.stats().cars.map(car => ({ ...car.position }));
  for (let i = 0; i < 90; i++) fleet.step(1/30, null, []);
  assert.equal(before.length, 6);
  assert.notDeepEqual(fleet.stats().cars.map(car => car.position), before);
});

test('the mounted model selects its shop interaction even on a classic layout', () => {
  const actions = ['shop_bell', 'bank_alarm', 'bar_music', 'cafe_espresso', 'ramen_noren',
    'arcade_coin', 'laundromat_drum', 'barber_clipper', 'antique_clock'];
  const shops = catalog.filter(shop => shop.url);
  assert.equal(shops.length, actions.length);
  for (const [index, shop] of shops.entries()) {
    const id = 'slot_bank_lobby';
    const town = generateTown({ baseLayout: 'mercer_flagship', roomSlots: [{ id, profile: shop.profile, url: shop.url }] });
    try {
      assert.equal(town.interactables.find(item => item.id === id).type, actions[index]);
    } finally { town.dispose(); }
  }
});
