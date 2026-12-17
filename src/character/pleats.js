import * as T from 'three';
const { sin, cos, PI } = Math;
// A continuous cloth ring follows both legs. Connecting two separate
// sets of thigh weights would pull the hem apart during the stride.
export function pleats(kit) {
  const part = kit.parts.get('bottom');
  if (part.item.id !== 'a-line-skirt') return;
  const knit = kit.parts.get('top').item.id === 'knitted-top';
  const [mesh] = part.meshes,
    rig = mesh.skeleton;
  const joint = (name) => rig.bones.findIndex((b) => b.name === name);
  const hips = joint('hips'),
    local = new T.Matrix4(),
    bind = rig.boneInverses[hips].clone().invert();
  const legs = ['leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg'].map((name) => rig.bones[joint(name)]);
  const pts = legs.map(() => new T.Vector3());
  const columns = 128,
    rows = 26,
    count = (rows + 1) * columns,
    geo = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
  const tint = [],
    tri = [],
    joints = [],
    weights = [],
    shape = [];
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    for (let c = 0; c < columns; c++) {
      const a = (c * 2 * PI) / columns,
        idx = r * columns + c,
        next = r * columns + ((c + 1) % columns);
      if (r) tri.push(idx - columns, next - columns, idx, next - columns, next, idx);
      joints.push(hips, 0, 0, 0);
      weights.push(1, 0, 0, 0);
      const fold = sin(16 * a + 0.7 * t + 0.36 * cos(a * 4)) + 0.32 * cos(32 * a + t) + 0.37 * sin(a * 7);
      const light = (0.78 + 0.14 * fold) * (0.6 + 0.4 * T.MathUtils.smoothstep(t, 0.08, 0.36));
      tint.push(light, light, light);
      shape.push([sin(a), cos(a), fold]);
    }
  }
  geo.setIndex(tri);
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  mesh.geometry.dispose();
  mesh.geometry = geo;
  const old = mesh.material;
  for (const value of Object.values(old)) if (value?.isTexture) value.dispose();
  old.dispose();
  mesh.material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 });
  mesh.material.name = 'Pleats';
  let values;
  function drape() {
    local.copy(rig.bones[hips].matrixWorld).invert().premultiply(bind);
    legs.forEach((b, i) => pts[i].setFromMatrixPosition(b.matrixWorld).applyMatrix4(local));
    const v = values;
    for (let r = 0; r <= rows; r++) {
      const t = r / rows,
        spread = T.MathUtils.smoothstep(t, 0.08, 0.91);
      const y = 0.943 - 0.524 * t + 0.058 * v.leg * (1 - 0.62 * t);
      const dx = (pts[2].x - pts[3].x) * 0.5,
        dz = (pts[2].z - pts[3].z) * 0.5;
      const sx = (pts[2].x + pts[3].x) * 0.5 * spread,
        sz = 0.024 + ((pts[2].z + pts[3].z) * 0.5 - 0.02) * spread;
      const hip = 1 + 0.12 * v.weight + 0.13 * v.hip + 0.02 * v.thigh;
      const waist = 1 + 0.11 * v.weight + 0.08 * v.hip + 0.038 * v.waistRatio;
      const width =
        (0.141 + 0.046 * T.MathUtils.smoothstep(t, 0, 0.33) + 0.043 * spread) *
        T.MathUtils.lerp(waist, hip, Math.min(1, t * 4));
      const depth =
        (0.099 + 0.044 * T.MathUtils.smoothstep(t, 0, 0.36) + 0.028 * spread) *
        (1 + 0.12 * v.weight + 0.1 * v.hip + 0.06 * v.depth);
      for (let c = 0; c < columns; c++) {
        const i = r * columns + c,
          [x, z, fold] = shape[i];
        // Tuck the back waistband beneath the knit, following the vertical
        // offset introduced by changing the leg-to-torso ratio.
        const fade = 1 - T.MathUtils.smoothstep(t, 0.072, 0.203);
        const tuck = knit ? 0.021 * fade * T.MathUtils.smoothstep(-z, 0.15, 0.94) : 0;
        const pleat = (0.001 + 0.011 * t) * fold;
        const sweep = (spread * (dx * x + dz * z)) / (0.09 + Math.hypot(dx, dz));
        pos.setXYZ(
          i,
          sx + x * (width + pleat) + dx * sweep * 0.67,
          y + pleat * t * 0.36,
          sz + z * (depth + pleat - tuck) + dz * sweep * 1.26
        );
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  return {
    update(s) {
      values = s.values;
      mesh.material.color.set(s.dyes.bottom);
      drape();
    },
    drape,
  };
}
