// A pure director test cannot catch a relay getting stuck against street furniture.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Scene } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createTownCast } from '../client/director/town-cast.js';
import { createGodDirector } from '../client/director/god-director.js';
import { createWalking } from '../client/world/mercer/walking.js';

test('A rumor crosses the loaded Mercer street and reaches four distinct residents', async t => {
  // Node only needs textures as placeholders for this geometry and animation test.
  t.mock.method(URL, 'createObjectURL', () => 'data:,');
  const environment = { self: globalThis, createImageBitmap: async () => ({width:1,height:1}),
    ProgressEvent: class { constructor(type, props) { Object.assign(this, {type}, props); } } };
  for (const [key,value] of Object.entries(environment)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,value});
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const assets = new URL('../public/worlds/assets/mercer/', import.meta.url);
  async function load(name) {
    const file = await readFile(new URL(name,assets));
    return loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
  }
  const {scene:street} = await load('mod_base_street.glb');
  const walking = await createWalking({root:street,modules:[{id:'mod_base_street',root:street}]});
  t.after(() => walking.dispose());
  const mocap = await readFile(new URL('npc/street-mocap.glb',assets));
  const cast = await createTownCast({scene:new Scene(),loader:{loadAsync:load},modelUrl:'npc/office.glb',
    mocapUrl:'data:model/gltf-binary;base64,'+mocap.toString('base64'),
    floorAt:walking.floorAt,blocked:walking.blocks});
  t.after(() => cast.dispose());
  const director = createGodDirector(cast.citizens);
  director.issue('riley','plant_rumor');
  for (let i=0; i<600 && director.state().rumorReach<4; i++) {
    director.tick(.05);
    cast.tick(.05);
  }
  assert.equal(director.state().rumorReach,4);
  assert.ok(director.state().history.some(story=>story.kind==='plant_rumor'));
});
