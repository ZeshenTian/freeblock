import { apron } from './apron.js';
import { pleats } from './pleats.js';
import { tailor } from './tailor.js';
import { lashes } from './lashes.js';
import { groom } from './hair.js';
import { prepareMesh } from './sculpt.js';
import { portrait } from './portrait.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import catalog from '../soul/catalog.json' with { type: 'json' };
import { applyCharacterMaterials } from '../soul/foundry-runtime/character-materials.js';
import { ModularAssembler } from '../soul/foundry-runtime/modular-assembler.js';
import { disposeAvatar } from '../soul/foundry-runtime/dispose-avatar.js';
import { fitFoundryLayers } from '../soul/foundry-look.js';
import { keepApronCuffSkin } from '../soul/foundry-runtime/apron-cuffs.js';

export async function createModel(state) {
  const { gender, items } = state;
  const base = catalog.bodies[gender];
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(base.url);
  const { scene } = gltf;
  applyCharacterMaterials(scene, { msaa: true });
  const kit = new ModularAssembler(gltf, catalog, gender, { load: (url) => loader.loadAsync(url) }, { msaa: true });
  const training = items.top === 'training-kit';
  let skirt;
  try {
    const result = await Promise.allSettled(
      (training ? [items.shoes] : [items.top, items.bottom, items.shoes]).map((id) => kit.equip(id))
    );
    const failed = result.find((r) => r.status === 'rejected');
    if (failed) throw failed.reason;
    if (!training) {
      keepApronCuffSkin({ assembler: kit });
      fitFoundryLayers(kit, { morphs: {} });
      tailor(kit);
      apron(kit);
      skirt = pleats(kit);
    }
  } catch (e) {
    disposeAvatar(gltf);
    throw e;
  }
  const male = gender === 'male',
    sculpts = [];
  scene.traverse((o) => {
    if (o.isMesh && o.material.name !== 'Pleats') sculpts.push(prepareMesh(o, male));
  });
  const paint = portrait(scene, male, training);
  const lid = lashes(scene, male);
  const comb = groom(scene, items.hair, male);
  function update(s) {
    lid(s);
    comb(s);
    for (const sculpt of sculpts) sculpt(s.values);
    paint(s);
    scene.scale.setScalar(s.height / base.height);
    scene.updateMatrixWorld(true);
    skirt?.update(s);
  }
  update(state);
  return { scene, update, drape: skirt?.drape, dispose: () => disposeAvatar(gltf) };
}
