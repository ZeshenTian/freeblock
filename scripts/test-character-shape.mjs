import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3, BufferGeometry, Float32BufferAttribute, Mesh } from 'three';
import { neutral } from '../src/character/controls.js';
import { shapePoint, prepareMesh } from '../src/character/sculpt.js';
import { presets } from '../src/character/presets.js';
import { readCard, writeCard } from '../src/character/cards.js';

test('the four working presets and fitted athletic outfits survive a card round trip', () => {
  for (const preset of presets) {
    for (const top of [preset.items.top, 'training-kit']) {
      const state = { ...preset, items: { ...preset.items, top } };
      assert.deepEqual(readCard(writeCard(state), presets[0]), state);
    }
  }
});
test('all presets can be restored exactly using the visible slider increments', () => {
  for (const preset of presets) {
    for (const [name, value] of Object.entries({ height: preset.height, ...preset.values })) {
      assert.equal(value, Math.round(value * 100) / 100, preset.name + ' / ' + name);
    }
  }
});

test('changing eye spacing translates both rims with the iris, leaving the mouth still', () => {
  for (const male of [false, true]) {
    const h = male ? 1.64 : 1.53;
    for (const sign of [-1, 1]) {
      for (const [x, y] of [
        [30, 0],
        [31, 4],
        [22, -5],
      ]) {
        const p = new Vector3(sign * x * 0.001, h + y * 0.001, 0.135);
        const a = shapePoint(p.clone(), male, neutral);
        const b = shapePoint(p.clone(), male, { ...neutral, eyeSpacing: 1 });
        assert.ok(Math.abs((b.x - a.x) * sign - 0.0042) < 1e-6);
        assert.equal(a.y, b.y);
      }
      const q = new Vector3(0.014, h - 0.0715, 0.133);
      assert.deepEqual(shapePoint(q.clone(), male, neutral), shapePoint(q, male, { ...neutral, eyeSpacing: -1 }));
    }
  }
});
test('body fields are symmetric at the endpoints and preserve the ground plane', () => {
  for (const male of [false, true])
    for (const edge of [-1, 1]) {
      const v = Object.fromEntries(Object.keys(neutral).map((k) => [k, edge]));
      for (const [x, y, z] of [
        [0.115, 0, 0.1],
        [0.156, 0.67, 0.122],
        [0.096, 0.815, 0.129],
        [0.17, 1.23, 0.081],
        [0.032, 1.538, 0.134],
      ]) {
        const left = shapePoint(new Vector3(x, y, z), male, v);
        const right = shapePoint(new Vector3(-x, y, z), male, v);
        assert.ok(left.toArray().every(Number.isFinite));
        assert.equal(left.x, -right.x);
        assert.equal(left.y, right.y);
        assert.equal(left.z, right.z);
        if (!y) assert.equal(left.y, 0);
      }
    }
});
test('shape changes start from the bind surface and welded normals remain seamless', () => {
  const geo = new BufferGeometry();
  geo.setAttribute(
    'position',
    new Float32BufferAttribute(
      [0.01, 1.54, 0.13, 0.03, 1.555, 0.14, 0, 1.544, 0.135, 0.01, 1.54, 0.13, 0.04, 1.58, 0.135, 0.03, 1.555, 0.14],
      3
    )
  );
  const update = prepareMesh(new Mesh(geo), false);
  update(neutral);
  const raw = geo.attributes.position.array.slice();
  const n = geo.attributes.normal;
  assert.deepEqual(new Vector3().fromBufferAttribute(n, 0), new Vector3().fromBufferAttribute(n, 3));
  for (let i = 0; i < 12; i++) update({ ...neutral, faceWidth: i / 11 });
  assert.notDeepEqual(raw, geo.attributes.position.array);
  update(neutral);
  assert.deepEqual(raw, geo.attributes.position.array);
});

test('cheek smoothing joins both UV islands, keeps the lip rim fixed and never accumulates', () => {
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        0.032, 1.463, 0.143, 0.028, 1.455, 0.137, 0.038, 1.469, 0.128, 0.032, 1.463, 0.143, 0.009, 1.459, 0.146, 0.028,
        1.455, 0.137,
      ],
      3
    )
  );
  g.setIndex([0, 1, 2, 3, 4, 5]);
  const head = new Mesh(g);
  head.name = 'Body';
  const update = prepareMesh(head, false);
  const v = presets[0].values;
  const rest = g.attributes.bindPoint;
  const p = g.attributes.position;
  const get = (a, i) => new Vector3().fromBufferAttribute(a, i);
  update(v);
  const initial = p.array.slice();
  assert.deepEqual(get(p, 0), get(p, 3));
  assert.ok(get(p, 0).distanceTo(shapePoint(get(rest, 0), false, v)) > 0.0005);
  assert.ok(get(p, 4).distanceTo(shapePoint(get(rest, 4), false, v)) < 1e-7);
  update({ ...v, cheek: 1, chinDepth: 1 });
  assert.notDeepEqual(initial, p.array);
  update(v);
  assert.deepEqual(initial, p.array);
});

test('changing leg length and girth keeps the hands fixed in the bind pose', () => {
  for (const male of [false, true]) {
    for (const x of [-0.536, 0.536]) {
      const point = new Vector3(x, 0.866, 0.013);
      const before = shapePoint(point.clone(), male, neutral);
      for (const leg of [-1, 1]) {
        const state = { ...neutral, leg, thigh: leg, calf: leg };
        assert.deepEqual(shapePoint(point.clone(), male, state), before);
        const knee = new Vector3(0.105, 0.523, 0.011);
        assert.notEqual(shapePoint(knee, male, state).y, 0.523);
      }
    }
  }
});
