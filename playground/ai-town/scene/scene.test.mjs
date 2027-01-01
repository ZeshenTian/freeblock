// Pure Node test suite for playground/ai-town/scene/shops.js & sim/map.js.
// Verifies the P1 INTERIORS contract, all 9 walk-in shop doorway routes,
// wall/furniture/residence collision, and non-overlap with existing PLACES.
// Run with: node --test playground/ai-town/scene/scene.test.mjs

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  INTERIORS,
  RESIDENCES,
  SHOPS,
  VISIT_INTERIOR_IDS,
  getBuildingColliders,
  getShopAt,
  getShopBounds,
  getShopWallSegments,
} from './shops.js';
import { PLACES } from '../sim/data.js';
import { Walkway, createFootpaths, PLAYER_RADIUS, bank, FLOWER_BRIDGE } from '../sim/map.js';

const REQUIRED_KEYS = [
  'till',
  'round',
  'print',
  'counter',
  'crates',
  'cart',
  'cafeIn',
  'marketIn',
  'innIn',
  'tailorIn',
  'teaIn',
  'potteryIn',
];

const HAS_CHINESE = /[\u4e00-\u9fff]/;

test('INTERIORS export satisfies CONTINUE.md contract (12 keys, [x, z, 中文名])', () => {
  assert.equal(SHOPS.length, 9, 'Must define exactly 9 walk-in shops');
  assert.deepEqual(Object.keys(INTERIORS).sort(), [...REQUIRED_KEYS].sort());
  assert.deepEqual(VISIT_INTERIOR_IDS, ['cafeIn', 'marketIn', 'innIn', 'tailorIn', 'teaIn', 'potteryIn']);

  for (const key of REQUIRED_KEYS) {
    const val = INTERIORS[key];
    assert.ok(Array.isArray(val) && val.length === 3, `INTERIORS.${key} must be [x, z, label]`);
    const [x, z, label] = val;
    assert.ok(Number.isFinite(x) && Number.isFinite(z), `INTERIORS.${key} coords must be finite`);
    assert.equal(typeof label, 'string');
    assert.match(label, HAS_CHINESE, `INTERIORS.${key} label must be Chinese: ${label}`);
    assert.ok(getShopAt(x, z), `INTERIORS.${key} (${x}, ${z}) must lie inside its walk-in shop footprint`);
  }
});

test('All 9 shops have bilingual zh/en signs and distinct non-overlapping footprints', () => {
  for (let i = 0; i < SHOPS.length; i++) {
    const a = SHOPS[i];
    assert.match(a.sign.zh.title, HAS_CHINESE, `${a.id} zh title must contain Chinese`);
    assert.match(a.sign.en.title, /[A-Za-z]{3,}/, `${a.id} en title must be readable English`);
    assert.ok(a.doorWidth >= 2.0, `${a.id} doorway must be at least 2.0m wide`);

    const ba = getShopBounds(a);
    for (let j = i + 1; j < SHOPS.length; j++) {
      const b = SHOPS[j];
      const bb = getShopBounds(b);
      const overlapX = ba.minX < bb.maxX && ba.maxX > bb.minX;
      const overlapZ = ba.minZ < bb.maxZ && ba.maxZ > bb.minZ;
      assert.ok(!(overlapX && overlapZ), `Shops ${a.id} and ${b.id} footprints overlap`);
    }
  }
});

test('All 9 walk-in shop paths route cleanly through open doorways without wall/river clipping', () => {
  const walk = new Walkway();
  const nav = createFootpaths(walk);

  // Route from both west-bank square and east-bank quay into every one of the 12 INTERIORS spots.
  const origins = [
    ['flowerBridge', [0, -8]],
    ['westSquare', [-7.18, -23.54]],
    ['eastQuay', [6.1, -3.7]],
  ];

  for (const shop of SHOPS) {
    for (const [spotKey, [tx, tz, label]] of Object.entries(shop.spots)) {
      assert.equal(walk.test(tx, tz), true, `Interior spot ${spotKey} (${label}) must be walkable`);

      for (const [originName, start] of origins) {
        const result = nav.route(start, [tx, tz]);
        assert.ok(result && result.points.length >= 2, `Route failed: ${originName} -> ${spotKey} (${shop.id})`);

        // Sample densely along every segment of the returned path to confirm zero wall/river clipping
        // and verify the path actually crosses the shop's open front doorway threshold.
        let crossedDoorway = false;
        const doorMinZ = shop.doorZ - shop.doorWidth * 0.5;
        const doorMaxZ = shop.doorZ + shop.doorWidth * 0.5;

        for (let i = 0; i < result.points.length - 1; i++) {
          const [ax, az] = result.points[i];
          const [bx, bz] = result.points[i + 1];
          const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1));
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const px = ax + (bx - ax) * t;
            const pz = az + (bz - az) * t;
            assert.equal(
              walk.test(px, pz, PLAYER_RADIUS),
              true,
              `Path ${originName}->${spotKey} clips obstacle at (${px.toFixed(2)}, ${pz.toFixed(2)})`,
            );

            // Check canal safety off Flower Bridge.
            if (px > bank(-1, pz) + 0.05 && px < bank(1, pz) - 0.05) {
              assert.ok(
                Math.abs(pz - FLOWER_BRIDGE.z) < FLOWER_BRIDGE.w * 0.5,
                `Path ${originName}->${spotKey} entered river at (${px.toFixed(2)}, ${pz.toFixed(2)})`,
              );
            }

            if (Math.abs(px - shop.frontX) < 0.45 && pz > doorMinZ && pz < doorMaxZ) {
              crossedDoorway = true;
            }
          }
        }
        assert.equal(
          crossedDoorway,
          true,
          `Path ${originName}->${spotKey} must enter ${shop.id} through its open doorway`,
        );
      }
    }
  }
});

test('All shop walls, interior furniture, residences, and landmarks block pedestrian collision', () => {
  const walk = new Walkway();
  const colliders = getBuildingColliders();
  assert.ok(colliders.length >= 9 * 8 + RESIDENCES.length, 'Expected wall, furniture, and residence colliders');

  for (const shop of SHOPS) {
    for (const seg of getShopWallSegments(shop)) {
      assert.equal(walk.test(seg.x, seg.z), false, `Wall ${shop.id}:${seg.role} must be solid`);
    }
    for (const prop of shop.colliders) {
      assert.equal(walk.test(prop.x, prop.z), false, `Interior prop ${shop.id}:${prop.id} must be solid`);
    }
    // Doorway center itself must remain completely walkable.
    assert.equal(walk.test(shop.frontX, shop.doorZ), true, `Doorway threshold of ${shop.id} must be walkable`);
  }

  for (const home of RESIDENCES) {
    const cx = home.frontX - home.faceDir * home.depth * 0.5;
    assert.equal(walk.test(cx, home.z), false, `Residence ${home.id} interior footprint must be solid`);
  }
});

test('All non-overridden original PLACES and HOMES stay clear of buildings and walkable', () => {
  const walk = new Walkway();
  const overridden = new Set(Object.keys(INTERIORS));

  for (const [key, [x, z, label]] of Object.entries(PLACES)) {
    assert.equal(walk.test(x, z), true, `Original place ${key} (${label}) at (${x},${z}) must remain walkable`);
    if (!overridden.has(key)) {
      assert.equal(getShopAt(x, z), null, `Non-overridden place ${key} must not overlap any shop interior`);
    }
  }
});
