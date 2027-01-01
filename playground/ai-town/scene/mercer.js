import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import block from '../../../public/worlds/assets/mercer/mod_base_street.glb';

export function mountMercer(parent, resources) {
  let disposed = false;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.parseAsync(block.buffer, '').then(({ scene }) => {
    const textures = new Set(),
      materials = new Set(),
      geometries = new Set();
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.receiveShadow = true;
      o.castShadow = !/road|sidewalk|skyline/.test(o.name);
      geometries.add(o.geometry);
      for (const m of [].concat(o.material)) {
        materials.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
      }
    });
    for (const [key, set] of Object.entries({ textures, materials, geometries }))
      for (const v of set)
        if (disposed) v.dispose();
        else resources[key].add(v);
    if (disposed) return;
    const node = (name) => scene.getObjectByName(name);
    // Keep the interactive ground floors clear. The original tenements form the next row.
    for (const side of ['east', 'west']) {
      const row = node('static_buildings_' + side);
      if (side === 'east') row.position.x += 10;
      else row.scale.x *= 2.3;
      row.position.z += 10;
    }
    for (const n of scene.getObjectByName('mod_base_street').children) {
      if (
        n.name.startsWith('slot_') ||
        ['static_street_props', 'veh_templates', 'prop_neon_street_accents'].includes(n.name)
      )
        n.visible = false;
      if (/^(road_|sidewalk_)/.test(n.name)) {
        n.position.z += n.name === 'road_markings_and_iron' ? 12.9 : 10;
        n.scale.x *= 0.88;
        if (n.name.startsWith('road_')) n.position.y += 0.14;
      }
    }
    node('prop_mailbox').position.z = 3;
    node('prop_trash_bin').position.z = 4;
    node('prop_nyc_subway_entrance').position.z = 13;
    for (const name of ['prop_ped_post_west_south', 'prop_traffic_mast_east_south']) node(name).position.z = -5.1;
    for (const [name, x, z, yaw] of [
      ['veh_nyc_yellow_taxi', -3.2, -1, 0],
      ['veh_coupe_crimson_east', 3.2, -17, Math.PI],
      ['veh_sedan_dark_west', -3.2, 14, 0],
    ]) {
      const car = node(name);
      scene.add(car);
      car.position.set(x, 0.73, z);
      car.rotation.y = yaw;
      car.updateMatrixWorld(true);
      car.position.y -= new T.Box3().setFromObject(car).min.y;
    }
    const brick = [...materials].filter((m) => /^mat_brick_(red|dark|peeling)/.test(m.name));
    if (brick.length)
      parent.traverse((o) => {
        if (o.name === 'mercer-masonry') o.material = brick[Math.abs(Math.round(o.position.z)) % brick.length];
      });
    const concrete = [...materials].find((m) => m.name === 'mat_sidewalk_concrete');
    if (concrete) {
      const strip = new T.PlaneGeometry(5, 72);
      resources.geometries.add(strip);
      const uv = strip.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.25, uv.getY(i) * 18);
      for (const x of [-10.1, 10.1]) {
        const walk = new T.Mesh(strip, concrete);
        walk.rotation.x = -Math.PI / 2;
        walk.position.set(x, -0.009, -5);
        walk.receiveShadow = true;
        scene.add(walk);
      }
    }
    parent.add(scene);
  });
  return () => {
    disposed = true;
  };
}
