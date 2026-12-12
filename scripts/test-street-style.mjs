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

test('the mounted shop owns its fascia without a second unrelated business sign', async () => {
  const { Matrix4, Vector3 } = await import('three');
  for (const theme of TOWN_THEME_IDS) {
    const town = generateTown({ theme, scale: 'town_3x3', seed: 42 });
    try {
      const signs = [];
      town.root.traverse((mesh) => {
        if (!/plane\/sign\d+$/.test(mesh.name)) return;
        const m = new Matrix4();
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, m);
          signs.push(new Vector3().setFromMatrixPosition(m));
        }
      });
      for (const s of town.roomSlots) {
        assert.ok(!signs.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 1 && p.y < s.height + 1), theme + ' ' + s.url);
      }
    } finally {
      town.dispose();
    }
  }
});

test('shop audit rejects a misspelled protected material and uploaded names cannot impersonate a shop', async () => {
  const { shopProfiles, shopIdentity } = await import('../client/world/shop-style.js');
  const { inspectShops } = await import('../tools/shop-craft/check-shop-style.mjs');
  const copy = structuredClone(shopProfiles);
  copy.mod_laundromat.protect = 'emissive_washer_led_typo';
  await assert.rejects(inspectShops(copy), /mod_laundromat missing material/);
  assert.equal((await inspectShops()).length, 9);
  assert.equal(
    shopIdentity({ profile: 'mercer_shop', source: './other/mod_laundromat.glb', moduleId: 'mod_laundromat' }),
    null,
  );
});
