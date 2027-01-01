import * as T from 'three';

export const elevation = (x, z) => (Math.abs(z + 8) <= 1.98 ? 0.78 * Math.max(0, 1 - (x / 5.3) ** 2) : 0);
const cream = '#fff1ce',
  wood = '#92563a',
  rail = '#263e44',
  glass = '#355b5c',
  tile = '#b35237';
export function district(scene) {
  // Batch fixed pieces by shape and tint each instance separately.
  const box = new T.BoxGeometry(1, 1, 1),
    ball = new T.SphereGeometry(0.5, 10, 8),
    stem = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  const batches = new Map(),
    dummy = new T.Object3D();
  let seed = 106;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function shape(g, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    if (!batches.has(g)) batches.set(g, []);
    batches.get(g).push([new T.Color(color), dummy.matrix.clone()]);
  }
  const slab = (...a) => shape(box, ...a),
    blob = (...a) => shape(ball, ...a),
    rod = (...a) => shape(stem, ...a);
  function planter(x, y, z, along = false) {
    slab('#bd633f', x, y + 0.12, z, along ? 0.4 : 1.19, 0.24, along ? 1.19 : 0.4);
    for (let i = 0; i < 15; i++) {
      const u = rnd() - 0.5,
        v = (rnd() - 0.5) * 0.36;
      const X = x + (along ? v : u),
        Z = z + (along ? u : v);
      blob(i % 2 ? '#497236' : '#708e3b', X, y + 0.26, Z, 0.28, 0.3, 0.27);
      blob(['#f3a4b2', '#bd2535', '#fff1c9'][i % 3], X, y + 0.36 + rnd() * 0.1, Z, 0.14, 0.135, 0.14);
    }
  }
  const leaves = [];
  function tree(x, z) {
    const start = batches.get(ball).length,
      trunk = batches.get(stem).length;
    rod('#7f5031', x, 1.12, z, 0.22, 2.24, 0.22, 0, 0, -0.08);
    for (let a = 0; a < 8; a++) {
      const u = Math.sin(a * 2.4),
        v = Math.cos(a * 2.4);
      rod('#7f5031', x + u * 0.36, 2.18, z + v * 0.36, 0.106, 1.48, 0.106, v * 0.64, 0, -u * 0.64);
      for (let j = 0; j < 5; j++) {
        const y = rnd(),
          r = 0.43 + rnd() * 0.8;
        blob(
          ['#397044', '#568842', '#719943', '#87a748'][Math.floor(y * 4)],
          x + u * r,
          2.77 + y * 0.96,
          z + v * r,
          1 + rnd() * 0.48,
          0.82 + rnd() * 0.68,
          1 + rnd() * 0.5,
        );
      }
    }
    leaves.push({ x, z, start, end: batches.get(ball).length, trunk, tip: batches.get(stem).length });
  }
  function sign(x, y, z, name, paint) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = cream;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 500, 84);
    ctx.fillStyle = cream;
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, 256, 66, 480);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(2.8, 0.525), new T.MeshBasicMaterial({ map }));
    m.position.set(x, y, z);
    m.rotation.y = Math.PI / 2;
    scene.add(m);
  }
  for (let side of [-1, 1]) {
    slab('#ceb290', side * 12.55, -0.71, -6, 15, 1.36, 52);
    for (let row = 0; row < 60; row++) {
      const z = -30 + row * 0.82;
      for (let col = 0; col < 7; col++)
        slab(
          ['#ebd3b4', '#e7cdae', '#f3dfbb', '#ebd6ba'][Math.floor(4 * rnd())],
          side * (5.56 + col * 1.04),
          -0.048,
          z,
          1.027,
          0.09,
          0.81,
        );
      if (Math.abs(z + 8) > 2.28) {
        slab(cream, side * 5.11, 0.076, z, 0.31, 0.16, 0.81);
        rod(rail, side * 5.11, 0.49, z, 0.055, 0.86, 0.055);
        slab(rail, side * 5.11, 0.88, z, 0.086, 0.08, 0.823);
        slab(rail, side * 5.11, 0.53, z, 0.038, 0.046, 0.823);
        if (row % 5 === 0) planter(side * 4.98, 0.46, z, true);
      }
    }
  }
  const shops = [
    ['POSTA', '#dd9460', '#96442d'],
    ['CARTOLINE', '#f0cb85', '#345c58'],
    ['BOTTEGA', '#ce7859', '#425f69'],
    ['PANETTERIA', '#edb275', '#973529'],
    ['CAFFÈ', '#e7d7a0', '#27645b'],
    ['FIORI', '#d79b8d', '#486853'],
    ['LIBRI', '#e7ae62', '#a65535'],
  ];
  for (let i = 0; i < 7; i++) {
    const z = -25.35 + i * 7,
      [name, wall, paint] = shops[i];
    const h = 5.8 + (i % 3) * 0.4;
    slab(wall, -13.15, h / 2, z, 4.3, h, 6.98);
    slab(cream, -10.96, 0.2, z, 0.16, 0.4, 6.95);
    slab(cream, -10.94, 3.45, z, 0.22, 0.18, 6.98);
    slab(tile, -13.2, h + 0.2, z, 4.95, 0.4, 7);
    slab(cream, -10.93, h - 0.1, z, 0.4, 0.19, 7);
    for (let j = -1; j <= 1; j++) {
      const v = z + j * 2.11;
      slab(paint, -10.91, 1.19, v, 0.22, 2.38, 1.97);
      slab(glass, -10.773, 1.42, v, 0.075, 1.7, 1.67);
      for (const side of [-1, 1]) {
        slab(paint, -10.693, 1.43, v + side * 0.424, 0.09, 1.72, 0.052);
        slab(cream, -10.748, 1.29, v + side * 0.925, 0.22, 2.35, 0.102);
      }
      slab(wood, -10.69, 1.96, v, 0.098, 0.084, 1.72);
      slab(cream, -10.93, 4.66, v, 0.24, 1.8, 1.5);
      slab(glass, -10.77, 4.68, v, 0.1, 1.53, 1.22);
      slab(cream, -10.7, 4.68, v, 0.086, 1.53, 0.072);
      slab(cream, -10.67, 3.8, v, 0.65, 0.13, 1.69);
      for (const sign of [-1, 1]) slab(paint, -10.75, 4.68, v + sign * 0.871, 0.11, 1.62, 0.37, 0, -sign * 0.42);
      if (j !== 0) planter(-10.6, 3.85, v, true);
      if (j === 0) {
        slab(wood, -10.72, 0.42, v, 0.12, 0.84, 1.54);
        blob('#f5c06a', -10.565, 1.03, v + 0.57, 0.136, 0.136, 0.136);
      } else {
        for (let k = 0; k < 2; k++) {
          slab(wood, -10.56, 0.67 + k * 0.56, v, 0.4, 0.08, 1.68);
          for (let n = 0; n < 6; n++)
            blob(
              i === 3 ? '#f0a540' : [cream, '#c86c38', '#c7a54e', '#65a898'][n % 4],
              -10.47,
              0.82 + k * 0.56,
              v - 0.65 + n * 0.26,
              0.31,
              i === 3 ? 0.19 : 0.34,
              0.238,
            );
        }
      }
    }
    for (let j = 0; j < 17; j++) {
      const color = j % 2 ? cream : paint,
        v = z + (j - 8) * 0.38;
      slab(color, -10.23, 2.646, v, 1.78, 0.1, 0.381, 0, 0, -0.23);
      slab(color, -9.37, 2.36, v, 0.075, 0.18, 0.381);
      blob(color, -9.37, 2.282, v, 0.087, 0.222, 0.379);
    }
    sign(-10.64, 3.12, z, name, paint);
  }
  for (let i = 0; i < 42; i++) {
    const x = -5.215 + i * 0.2545,
      h = elevation(x, -8);
    const tilt = Math.atan((-1.56 * x) / 5.3 ** 2);
    slab(i % 2 ? '#e2ba8d' : '#ebc499', x, h - 0.16, -8, 0.268, 0.32, 3.75, 0, 0, tilt);
    for (const dir of [-1, 1]) {
      slab('#ca9473', x, h + 0.226, -8 + dir * 1.78, 0.29, 0.56, 0.24, 0, 0, tilt);
      slab(cream, x, h + 0.53, -8 + dir * 1.78, 0.29, 0.096, 0.31, 0, 0, tilt);
      if (i % 6 === 3) planter(x, h + 0.54, -8 + dir * 1.78);
    }
  }
  for (const z of [-23.9, -14.4, 1, 7.45, 11]) tree(-5.82, z);
  for (const z of [-25, -17, -9, -1, 7]) tree(9.88, z);
  for (let k = 0; k < 250; k++)
    slab(k % 2 ? '#58bcb1' : '#84caca', 9.8 * rnd() - 4.9, -0.681, -29 + 45 * rnd(), 0.057, 0.015, 0.12 + rnd() * 0.73);
  slab('#2ba1a0', 0, -0.72, -6, 11, 0.059, 52);
  // One draw per shape, including flowers and window trim.
  let foliage, branches;
  for (const [geometry, instances] of batches) {
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ roughness: 0.84 }), instances.length);
    instances.forEach(([t, m], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, t);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    if (geometry === ball) foliage = mesh;
    if (geometry === stem) branches = mesh;
    scene.add(mesh);
  }
  const boat = new T.Group();
  scene.add(boat);
  function piece(g, color, x, y, z, w, h, d) {
    const o = new T.Mesh(g, new T.MeshStandardMaterial({ color }));
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.castShadow = true;
    boat.add(o);
  }
  piece(ball, '#fbedd5', 0, 0, 0, 1.3, 0.57, 3.2);
  piece(ball, '#bd5241', 0, 0.11, 0, 1.24, 0.44, 3.1);
  piece(stem, wood, 0, 1.32, 0, 0.055, 2.64, 0.055);
  const sail = new T.BufferGeometry();
  sail.setAttribute(
    'position',
    new T.Float32BufferAttribute([0, 0.4, 0, 0, 0.4, 1.36, 0, 2.63, 0, 0, 0.4, -0.14, 0, 0.4, -1, 0, 2, -0.14], 3),
  );
  sail.computeVertexNormals();
  boat.add(new T.Mesh(sail, new T.MeshStandardMaterial({ color: cream, side: T.DoubleSide })));
  return (t, target, angle) => {
    for (const tree of leaves) {
      const dx = tree.x - target.x,
        dz = tree.z - target.z;
      const side = dx * Math.sin(angle) - dz * Math.cos(angle),
        along = dx * Math.cos(angle) + dz * Math.sin(angle);
      // Lower a canopy to a small shrub when it would hide the selected actor.
      const scale =
        1 -
        0.85 *
          (1 - T.MathUtils.smoothstep(Math.abs(side), 1.05, 2.35)) *
          T.MathUtils.smoothstep(along, 0, 1.2) *
          (1 - T.MathUtils.smoothstep(along, 4.1, 6));
      if (tree.scale === scale) continue;
      tree.scale = scale;
      for (const [mesh, g, lo, hi] of [
        [foliage, ball, tree.start, tree.end],
        [branches, stem, tree.trunk, tree.tip],
      ]) {
        for (let i = lo; i < hi; i++) {
          dummy.matrix.copy(batches.get(g)[i][1]);
          const e = dummy.matrix.elements;
          for (const n of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[n] *= scale;
          e[12] = tree.x + (e[12] - tree.x) * scale;
          e[13] *= scale;
          e[14] = tree.z + (e[14] - tree.z) * scale;
          mesh.setMatrixAt(i, dummy.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    boat.position.set(1.65, -0.61 + 0.044 * Math.sin(t * 2.4), -13 + Math.sin(0.09 * t) * 1.32);
    boat.rotation.z = Math.sin(t) * 0.07;
  };
}
