import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { WORLD_SCALES, decodeBlueprintFromHash, encodeBlueprintToHash } from '../client/world/world-blueprint.js';
import { TOWN_THEME_IDS } from '../client/world/town-themes.js';
import { generateTown } from '../client/world/town-generator.js';

test('street finishes preserve the 48 reference layouts, entrances, road graphs and colliders', () => {
  const hash = createHash('sha256');
  for (const seed of [42, 79, 7391])
    for (const theme of TOWN_THEME_IDS)
      for (const scale of WORLD_SCALES) {
        const town = generateTown({ seed, theme, scale });
        try {
          const snapshot = JSON.stringify([
            town.roomSlots.map(({ id, url, position, yaw, entryPoint }) => [id, url, position, yaw, entryPoint]),
            town.buildingColliders,
            town.roadGraph.nodes.map(({ x, z, neighbors }) => [x, z, neighbors.length]),
          ]);
          hash.update(snapshot);
          const bp = decodeBlueprintFromHash(encodeBlueprintToHash({ ...town.blueprint, weather: 'rain' }));
          assert.deepEqual(bp.roomSlots, town.blueprint.roomSlots);
        } finally {
          town.dispose();
        }
      }
  assert.equal(hash.digest('hex'), '4da6c59b9ccda39d92150e3d856bb4e6140a3f0b64150ae771f32ed7755da175');
  assert.equal(decodeBlueprintFromHash('1.16.0.2.0').roomSlots[0].id, 'slot_bank_lobby');
});
