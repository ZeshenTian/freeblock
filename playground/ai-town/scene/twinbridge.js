import * as T from 'three';
import bytes from './twinbridge.bin';

const order = ['Marta', 'Gino', 'Leo', 'Gabriella', 'Arturo', 'Bianca', 'Ada', 'Nora', 'Luca', 'Sofia'];
const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
let cursor = 0;
const ranges = order.map(() => {
  const count = data.getUint32(cursor, true),
    length = data.getUint32(cursor + 4, true);
  const offset = cursor + 8;
  cursor = offset + count * 16 + length * 2;
  return { count, length, offset };
});

export function attachCast(id, group, disposables) {
  const { count, length, offset } = ranges[order.indexOf(id)] ?? ranges[0];
  const geometry = new T.BufferGeometry();
  const pos = new Float32Array(count * 3),
    normal = pos.slice(),
    color = pos.slice();
  const joints = new Uint8Array(count * 4),
    weights = new Float32Array(count * 4);
  const tint = new T.Color();
  for (let i = 0; i < count; i++) {
    const v = offset + i * 16;
    for (let j = 0; j < 3; j++) {
      pos[3 * i + j] = data.getInt16(v + j * 2, true) / 8000;
      normal[3 * i + j] = data.getInt8(v + 6 + j) / 127;
    }
    tint
      .setRGB(bytes[v + 9] / 255, bytes[v + 10] / 255, bytes[v + 11] / 255, T.SRGBColorSpace)
      .toArray(color, 3 * i);
    joints[i * 4] = bytes[v + 12];
    joints[i * 4 + 1] = bytes[v + 13];
    weights[i * 4 + 1] = bytes[v + 14] / 255;
    weights[i * 4] = 1 - weights[i * 4 + 1];
  }
  geometry.setIndex(
    new T.BufferAttribute(new Uint16Array(bytes.buffer, bytes.byteOffset + offset + count * 16, length), 1),
  );
  for (const [name, array, size] of [
    ['position', pos, 3],
    ['normal', normal, 3],
    ['color', color, 3],
    ['skinIndex', joints, 4],
    ['skinWeight', weights, 4],
  ])
    geometry.setAttribute(name, new T.BufferAttribute(array, size));
  disposables.geometries.push(geometry);
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.78 });
  disposables.materials.set('cast-' + id, material);
  const mesh = new T.SkinnedMesh(geometry, material);
  const bones = Array.from({ length: 19 }, () => new T.Bone());
  function joint(i, parent, x, y, z = 0) {
    bones[i].position.set(x, y, z);
    parent.add(bones[i]);
  }
  joint(0, mesh, 0, 0);
  joint(1, bones[0], 0, 1.092);
  joint(2, bones[1], 0, 0.34);
  joint(3, bones[2], 0, 0);
  joint(4, bones[1], 0, 0);
  joint(5, bones[0], 0, 0.91);
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      leg = 6 + i * 3,
      arm = 12 + i * 3;
    joint(leg, bones[0], s * 0.075, 0.91);
    joint(leg + 1, bones[leg], 0, -0.405);
    joint(leg + 2, bones[leg + 1], 0, -0.415);
    joint(arm, bones[1], s * 0.137, 0.254, -0.004);
    joint(arm + 1, bones[arm], s * 0.037, -0.26, -0.005);
    joint(arm + 2, bones[arm + 1], s * 0.023, -0.24);
  }
  joint(18, bones[17], 0, 0);
  mesh.bind(new T.Skeleton(bones));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);
  return {
    body: bones[1],
    head: bones[2],
    leftLeg: bones[6],
    leftShin: bones[7],
    rightLeg: bones[9],
    rightShin: bones[10],
    leftArm: bones[12],
    leftForearm: bones[13],
    rightArm: bones[15],
    rightForearm: bones[16],
    skeleton: mesh.skeleton,
  };
}
