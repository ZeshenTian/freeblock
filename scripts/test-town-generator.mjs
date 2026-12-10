import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORLD_SCALES,
  validateAndRepairBlueprint,
  encodeBlueprintToHash,
  decodeBlueprintFromHash,
} from '../client/world/world-blueprint.js';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';
import { generateTown } from '../client/world/town-generator.js';
import { createRoadTrafficGraph } from '../client/world/road-traffic-graph.js';

for (const scale of WORLD_SCALES)
  for (const theme of TOWN_THEME_IDS) {
    test(`reproducible buildings and connected roads · ${scale} · ${theme}`, () => {
      const { blueprint } = validateAndRepairBlueprint({ seed: 42, scale, theme });
      const a = generateTown(blueprint),
        b = generateTown(blueprint);
      try {
        assert.deepEqual(a.buildingColliders, b.buildingColliders);
        assert.deepEqual(a.roadGraph, b.roadGraph);
        const nodes = new Map(a.roadGraph.nodes.map((n) => [n.id, n]));
        const visited = new Set(),
          queue = [...nodes.keys()].slice(0, 1);
        while (queue.length) {
          const id = queue.pop();
          if (visited.has(id)) continue;
          visited.add(id);
          queue.push(...nodes.get(id).neighbors);
        }
        assert.equal(visited.size, nodes.size);
        assert.ok(nodes.size > 1 && a.stats.drawCallEstimate < 180);
        assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(blueprint)), blueprint);
      } finally {
        a.dispose();
        b.dispose();
      }
    });
  }
test('repair oversized and malformed imports, preserve edited hash', () => {
  const { blueprint, warnings } = validateAndRepairBlueprint({
    scale: '99x99',
    meta: { seed: NaN },
    props: [{ type: 'bench', x: 9999, z: -9999 }],
    roomSlots: [{ id: 'slot_bank_lobby', profile: 'baked_room', url: 'invalid:' }],
  });
  assert.ok(warnings.length >= 2);
  assert.equal(blueprint.scale, 'town_3x3');
  assert.ok(Math.abs(blueprint.props[0].x) < 100);
  assert.deepEqual(decodeBlueprintFromHash('#bp=' + encodeBlueprintToHash(blueprint)), blueprint);
  assert.equal(decodeBlueprintFromHash('broken'), null);
});
test('two-way traffic keeps clearing intersections after multiple complete cycles', () => {
  const town = generateTown(validateAndRepairBlueprint({ scale: 'town_3x3', seed: 42 }).blueprint);
  const traffic = createRoadTrafficGraph(town.roadGraph, { count: 6 });
  try {
    for (let n = 0; n < 240; n++) traffic.step(0.25);
    const a = traffic.stats();
    for (let n = 0; n < 240; n++) traffic.step(0.25);
    const b = traffic.stats();
    assert.equal(b.cars.length, 6);
    for (let i = 0; i < a.cars.length; i++) assert.ok(b.cars[i].crossings > a.cars[i].crossings);
  } finally {
    traffic.dispose();
    town.dispose();
  }
});

test('reject a malformed replacement without tearing down the playable room', async () => {
  const [{ Group, Mesh, BoxGeometry, MeshBasicMaterial }, { createRoomSlotAdapter }, { readFile }] =
    await Promise.all([
      import('three'),
      import('../client/world/room-slot-adapter.js'),
      import('node:fs/promises'),
    ]);
  const root = new Group(),
    fallback = new Group();
  const id = 'slot_convenience_store';
  const surface = new Mesh(new BoxGeometry(4, 0.12, 4), new MeshBasicMaterial());
  const back = new Mesh(new BoxGeometry(4, 3, 0.12), new MeshBasicMaterial());
  back.position.set(0, 1.5, -2);
  const model = new Group();
  model.add(surface, back);
  const adapter = createRoomSlotAdapter({
    root,
    roomSlots: [{ id, position: { x: 0, y: 0, z: 0 }, width: 8, depth: 8, fallback }],
    loader: {
      async parseAsync() {
        return { scene: model, scenes: [model] };
      },
    },
  });
  const bytes = await readFile(
    new URL('../public/worlds/assets/mercer/mod_convenience_store.glb', import.meta.url),
  );
  const room = await adapter.attach(id, bytes, 'baked_room');
  try {
    assert.equal(fallback.visible, false);
    await assert.rejects(adapter.attach(id, new Uint8Array(30), 'baked_room'));
    assert.equal(adapter.get(id), room);
    assert.equal(root.children.length, 1);
  } finally {
    adapter.dispose();
    assert.equal(root.children.length, 0);
    assert.equal(fallback.visible, true);
  }
});
