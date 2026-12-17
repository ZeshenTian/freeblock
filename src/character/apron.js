import * as T from 'three';

// Cut one continuous bib across the torso instead of exposing the outline
// of the triangles retained from the original work suit.
export function apron(kit) {
  const top = kit.parts.get('top');
  if (top.item.id !== 'shop-apron') return;
  const bib = top.meshes.find((o) => o.name.includes('worksuit'));
  const skirt = kit.parts.get('bottom').item.id === 'a-line-skirt';
  const rig = bib.skeleton;
  const rows = 38,
    cols = 36,
    positions = [],
    tri = [],
    weights = [],
    joints = [],
    uv = [];
  const index = (name) => rig.bones.findIndex((o) => o.name === name);
  const bands = ['hips', 'spine', 'chest', 'upperChest'].map(index);
  const { smoothstep: S } = T.MathUtils;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      h = 1.234 - 0.482 * t;
    const waist = S(t, 0.21, 0.55),
      hem = S(t, 0.53, 1);
    const width = 0.099 + 0.017 * waist + 0.024 * hem;
    const bust = S(h, 1.11, 1.196) * (1 - S(h, 1.202, 1.249));
    const front =
      0.157 +
      0.006 * bust +
      (skirt ? 0.034 : 0.005) * hem +
      0.019 * S(t, 0.72, 1) -
      0.024 * (1 - S(t, 0, 0.042)) -
      0.009 * S(t, 0.47, 0.57) * (1 - S(t, 0.57, 0.79));
    const upper = S(h, 1.105, 1.242),
      chest = S(h, 0.99, 1.105),
      spine = S(h, 0.885, 0.99);
    for (let j = 0; j <= cols; j++) {
      const u = j / cols,
        x = u * 2 - 1;
      const fold = Math.sin(x * 12 + t) * 0.003 * (0.2 + hem);
      const z = front - (0.008 + 0.022 * waist - 0.008 * hem - 0.007 * bust) * x * x + fold;
      positions.push(width * x, h + 0.004 * x * x, z);
      joints.push(...bands);
      weights.push(1 - spine, spine - chest, chest - upper, upper);
      uv.push(u, t);
      const k = i * (cols + 1) + j;
      if (i && j) tri.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  g.setIndex(tri);
  bib.geometry.dispose();
  bib.geometry = g;
  const mat = bib.material;
  bib.material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.81 });
  if (!top.meshes.some((m) => m.material === mat)) mat.dispose();
}
