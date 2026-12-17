import {
  BufferGeometry,
  Float32BufferAttribute,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  Group,
  Vector3,
  CatmullRomCurve3,
} from 'three';
import { shapePoint } from './sculpt.js';

export function lashes(scene, male) {
  const group = new Group(),
    head = scene.getObjectByName('head');
  scene.updateMatrixWorld(true);
  group.matrixAutoUpdate = false;
  group.matrix.copy(head.matrixWorld).invert();
  head.add(group);
  const lines = [],
    index = [];
  const upper = [
    [17, -2.1, 131.6],
    [20, -0.1, 132],
    [23, 2.1, 133.2],
    [27, 3.5, 134.6],
    [31, 4.1, 135.3],
    [35, 3.8, 134.7],
    [39, 2.8, 133.1],
    [42, 1.1, 130.6],
    [44, -0.3, 128.9],
    [48, 1, 126],
  ];
  const lower = [
    [18, -3.6, 131.4],
    [22, -4.7, 132.2],
    [28, -5.3, 133.2],
    [33, -5.15, 133.3],
    [38, -4.6, 132],
    [42, -2.8, 130],
    [44, -0.4, 128],
  ];
  for (const side of [-1, 1])
    for (const rim of [upper, lower]) {
      const high = rim === upper;
      const path = new CatmullRomCurve3(
        rim.map(([x, y, z]) => new Vector3(side * x, y + (male ? -2 : 0), z + (male ? 12 : 0)))
      );
      for (let i = 0; i < 100; i++) {
        const t = i / 100,
          tip = path.getPoint(t);
        const amount = (high ? 1 : 0.52) * Math.sin(Math.PI * t) ** 0.54;
        for (const edge of [0, 1]) {
          const point = tip.clone();
          point.y += (edge ? 1 : -0.15) * (high ? (male ? 0.6 : 1.28) : 0.04) * amount;
          point.z += edge * 0.08;
          lines.push(point);
        }
        const n = lines.length;
        if (i) index.push(n - 4, n - 3, n - 1, n - 4, n - 1, n - 2);
      }
      for (let i = 0; i < (high ? 118 : 44); i++) {
        const t = (i + 0.5) / (high ? 118 : 44);
        const v = path.getPoint(t);
        const len =
          (0.67 + 0.33 * Math.sin(i * 14.5)) * (high ? 5.7 : 2.02) * (male ? 0.55 : 1) * Math.sin(Math.PI * t) ** 0.44;
        for (let j = 0; j <= 5; j++) {
          const a = j / 5;
          for (const sign of [-1, 1]) {
            const p = v.clone();
            p.x +=
              side * (len * a * (1.5 * t - 0.28 + Math.sin(i * 6.9) * 0.23) + sign * (1 - a) * (high ? 0.178 : 0.069));
            p.y += high ? len * (0.59 * a * a + 0.18 * a) : -0.86 * len * a;
            p.z += len * (a - 0.39 * a * a) + (high ? 0 : 0.56);
            lines.push(p);
          }
          const n = lines.length;
          if (j) index.push(n - 4, n - 3, n - 1, n - 4, n - 1, n - 2);
        }
      }
    }
  const geo = new BufferGeometry();
  const attr = new Float32BufferAttribute(new Float32Array(lines.length * 3), 3);
  geo.setAttribute('position', attr);
  geo.setIndex(index);
  const material = new MeshBasicMaterial({ color: 0x29171c, side: DoubleSide });
  const mesh = new Mesh(geo, material);
  mesh.name = 'Lashes';
  group.add(mesh);
  const p = new Vector3();
  return ({ values: v }) => {
    material.color.set(0x29171c).multiplyScalar(1.2 - 1.12 * v.liner);
    lines.forEach((pt, i) => {
      p.copy(pt).multiplyScalar(0.001);
      p.y += male ? 1.64 : 1.53;
      shapePoint(p, male, v);
      attr.setXYZ(i, p.x, p.y, p.z);
    });
    attr.needsUpdate = true;
    geo.computeBoundingSphere();
  };
}
