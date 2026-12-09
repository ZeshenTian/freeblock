// Real 3D Mercer Street geometry + BVH collision routing test for 10-citizen coffee heist chaos.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Scene } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createTownSfx } from '../client/audio/town-sfx.js';
import { createGodDirector } from '../client/director/god-director.js';
import { createTownCast } from '../client/director/town-cast.js';
import { createWalking } from '../client/world/mercer/walking.js';
import { createStreetTraffic } from '../client/world/street-traffic.js';

test('10 3D citizens relay-snatch coffee across Mercer Street and stampede live street traffic', async t => {
  t.mock.method(URL, 'createObjectURL', () => 'data:,');
  const environment = {
    self: globalThis,
    createImageBitmap: async () => ({ width: 1, height: 1 }),
    ProgressEvent: class {
      constructor(type, props) {
        Object.assign(this, { type }, props);
      }
    },
  };
  for (const [key, value] of Object.entries(environment)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => (previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]));
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const assets = new URL('../public/worlds/assets/mercer/', import.meta.url);
  async function load(name) {
    const file = await readFile(new URL(name, assets));
    return loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
  }

  const { scene: street } = await load('mod_base_street.glb');
  const walking = await createWalking({ root: street, modules: [{ id: 'mod_base_street', root: street }] });
  t.after(() => walking.dispose());

  const mocap = await readFile(new URL('npc/street-mocap.glb', assets));
  const scene = new Scene();
  const cast = await createTownCast({
    scene,
    loader: { loadAsync: load },
    modelUrl: 'npc/office.glb',
    mocapUrl: 'data:model/gltf-binary;base64,' + mocap.toString('base64'),
    floorAt: walking.floorAt,
    blocked: walking.blocks,
  });
  t.after(() => cast.dispose());

  const sfx = createTownSfx();
  t.after(() => sfx.dispose());

  let director;
  const traffic = createStreetTraffic(street, {
    onEvent: event => director?.vehicleEvent(event),
  });
  t.after(() => traffic.dispose());

  director = createGodDirector(cast.citizens, {
    onSplash: pos => cast.coffeeProps.spawnSplash(pos),
    onSpill: (pos, floorY) => cast.coffeeProps.spawnSpill(pos, floorY),
    onSfx: name => sfx.play(name),
    knockback: (citizen, dx, dz, dist) => cast.knockback(citizen, dx, dz, dist),
  });

  function stepWorld(seconds) {
    const dt = 0.05;
    const steps = Math.round(seconds / dt);
    for (let i = 0; i < steps; i++) {
      traffic.step(dt, null, cast.citizens.map(c => c.position));
      director.tick(dt, traffic.stats().blocked);
      cast.tick(dt);
    }
  }

  assert.equal(cast.citizens.length, 10);
  stepWorld(0.1);
  assert.equal(director.state().coffeeHolderId, 'riley');
  assert.equal(cast.coffeeProps.getState().hasHolder, true);
  assert.equal(cast.coffeeProps.getState().attachedToBone, true);

  // Chain 3 real A* cross-sidewalk coffee snatches across Mercer Street obstacles.
  for (const raiderId of ['jia', 'leo', 'morgan']) {
    const before = director.state().snatchCount;
    assert.ok(director.issueSkill(raiderId, 'snatch_coffee'));
    for (let i = 0; i < 160 && director.state().snatchCount === before; i++) {
      stepWorld(0.05);
    }
    assert.equal(director.state().coffeeHolderId, raiderId);
  }
  assert.ok(director.state().snatchCount >= 3);
  assert.equal(director.state().challenges[0], true);
  assert.ok(cast.coffeeProps.getState().activeSpills >= 3);

  // Trigger shove + scare stampede so 3D citizens run onto Mercer lanes and halt live traffic.
  assert.ok(director.issueSkill('mika', 'shove_chaos'));
  assert.ok(director.issueSkill('riley', 'scare_crowd'));
  assert.ok(director.issueSkill('eli', 'scare_crowd'));
  for (let i = 0; i < 140 && (!director.state().challenges[1] || !director.state().challenges[2]); i++) {
    stepWorld(0.05);
  }

  const finalState = director.state();
  assert.deepEqual(finalState.challenges, [true, true, true]);
  assert.ok(finalState.carsStopped >= 1);
  assert.ok(finalState.involvedCount >= 6);
  const sfxList = sfx.getHistory();
  for (const expected of ['snatch', 'shove', 'scare', 'tire_screech']) {
    assert.ok(sfxList.includes(expected), `missing expected sfx: ${expected}`);
  }
});
