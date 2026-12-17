import { MathUtils, BufferAttribute } from 'three';
const { smoothstep: S } = MathUtils;

// Preserve the rings of skin that meet an open collar. Other wardrobe
// coverage, including trouser and skirt masks, is still managed by Foundry.
export function tailor(kit) {
  const male = kit.gender === 'male',
    top = kit.parts.get('top').item.id;
  const knitSkirt = top === 'knitted-top' && kit.parts.get('bottom').item.id === 'a-line-skirt';
  for (const body of kit.body) {
    const { position: p } = body.geometry.attributes,
      index = kit.original.get(body);
    const kept = new Set();
    const current = body.geometry.index;
    const indices = Array.from(current.array);
    for (let i = 0; i < current.count; i += 3)
      kept.add(current.getX(i) + ',' + current.getX(i + 1) + ',' + current.getX(i + 2));
    const collar = (i) => p.getY(i) > (male ? 1.399 : 1.323) && Math.abs(p.getX(i)) < 0.085;
    for (let i = 0; i < index.count; i += 3) {
      const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (ids.some(collar) && !kept.has(ids.join())) indices.push(...ids);
    }
    body.geometry.setIndex(new BufferAttribute(new current.array.constructor(indices), 1));
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const tuck = S(y, 0.66, 0.8) * (1 - S(y, 1.07, 1.17)) * (1 - S(Math.abs(x), 0.19, 0.29));
      const collar =
        (1 - S(y, male ? 1.46 : 1.353, male ? 1.52 : 1.401)) * S(y, 1.29, 1.33) * (1 - S(Math.abs(x), 0.077, 0.13));
      const inset = knitSkirt ? 0.22 * tuck * (1 - S(z, -0.061, 0.007)) : 0;
      p.setXYZ(
        i,
        x * (1 - 0.17 * tuck - 0.1 * collar),
        y,
        (z - 0.02) * (1 - 0.21 * tuck - 0.12 * collar - inset) + 0.02
      );
    }
  }
  for (const { item, meshes } of kit.parts.values())
    for (const mesh of meshes) {
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        if (item.id === 'shop-apron' && mesh.name.includes('t-shirt')) {
          const front = S(z, 0.015, 0.112);

          const hem = 1 - S(y, 0.89, 1.015);
          const under = (1 - S(y, 1.18, 1.29)) * (1 - S(Math.abs(x), 0.11, 0.14));
          x *= 1 - 0.28 * hem;
          z -= front * (0.058 * hem + 0.013 * under);
          const skirt = kit.parts.get('bottom').item.id === 'a-line-skirt';
          y += hem * (skirt ? -0.052 : 0.009);
          z -= 0.018 * hem * (1 - front);
        }
        if (item.id === 'cargo' && top === 'shop-apron') {
          // Level the belt across the waist, keeping the outer thigh behind the bib.
          y += 0.069 * S(z, 0.036, 0.095) * S(y, 0.78, 0.921);
          z -= 0.015 * S(z, 0.07, 0.154) * S(y, 0.66, 0.755) * (1 - S(y, 0.8, 0.94));
        }
        if (item.id === 'cargo' && top !== 'shop-apron') {
          const tuck = S(y, male ? 0.77 : 0.745, male ? 0.96 : 0.913);
          x *= 1 - 0.2 * tuck;
          z = 0.023 + (z - 0.023) * (1 - 0.22 * tuck);
        }
        if (item.id === 'knitted-top') {
          const hem = 1 - S(y, 0.89, 1.04);
          const overSkirt = kit.parts.get('bottom').item.id === 'a-line-skirt';
          const back = 1 - S(z, -0.06, 0.014);
          x *= 1 + (overSkirt ? 0.006 : -0.057) * hem;
          z = 0.02 + (z - 0.02) * (1 + ((overSkirt ? 0.04 : -0.055) - 0.051 * back) * hem);
          y += 0.018 * hem - 0.014 * hem * back;
        }
        if (item.id === 'blazer') {
          const hem = 1 - S(y, 0.94, 1.07);
          x *= 1 + 0.05 * hem;
          z *= 1 + 0.062 * hem;
        }
        p.setXYZ(i, x, y, z);
      }
    }
}
