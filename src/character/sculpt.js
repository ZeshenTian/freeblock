import { MathUtils, Vector3 } from 'three';
const { smoothstep: S } = MathUtils;
const bell = (x, w) => Math.exp(-(x * x) / (w * w));
const band = (x, a, b) => 1 - S(Math.abs(x), a, b);

// Dimensions below are millimetres relative to the original corneal plane.
// The same field moves the lid rim, eyeballs, tear line and skin, including
// vertices duplicated at UV seams. Always sample the immutable bind pose.
export function facePoint(x, y, z, male, v, out) {
  const a = Math.abs(x),
    sign = Math.sign(x),
    f = male ? 0 : 1;
  const front = S(z, 30, 105),
    lower = bell(y + 88, 45),
    jaw = S(a, 7, 53) * lower;
  const eye = band(a - 30, 15, 28) * band(y, 7, 22) * front;
  const nose = band(a, 9, 24) * band(y + 29, 13, 36) * front;
  const lipY = y + (male ? 79.5 : 71.5);
  const mouth = band(a, 16, 38) * band(lipY, 8, 25) * front;
  const chin = band(a, 10, 52) * band(y + (male ? 108 : 99), 10, 32) * front;
  const cheek = bell(a - 46, 22) * bell(y + 32, 24) * front;
  let X = x * (1 + (0.09 * v.faceWidth - 0.008 * f) * band(y + 22, 48, 105));
  X +=
    sign *
    (jaw * (-3.6 * f + 7 * v.jawWidth + 5 * v.jawAngle * S(a, 28, 53)) +
      chin * (a * 0.17 * v.chinWidth - 3.15 * f * S(a, 7, 36)) +
      4 * cheek * v.cheekbone +
      v.temple * 4 * bell(y - 14, 30) * S(a, 48, 68));
  let Y = y - chin * v.chinHeight * 5 + jaw * v.jawAngle * 4 + f * 14.5 * S(-y, 42, 116) * S(z, 8, 116);
  let Z =
    z +
    chin * (v.chinDepth * 6 - f * 3) +
    cheek * (2 * f + 4 * v.cheek + v.cheekbone * 2) +
    front * bell(y - 49, 30) * v.forehead * 5;
  X += sign * eye * ((a - 30) * (0.101 * f + 0.13 * v.eyeSize) + 4.2 * v.eyeSpacing);
  Y -= f * 6.4 * band(y, 12, 43) * front;
  Y +=
    eye *
    ((y + 0.5) * (0.084 * f + 0.13 * v.eyeSize + 0.18 * v.eyeOpen) +
      v.eyeHeight * 4 +
      (a - 30) * (0.028 * f + 0.14 * v.eyeTilt));
  X += nose * x * (-0.176 * f + 0.19 * v.noseWidth) * bell(y + 40, 16);
  Z += nose * ((v.bridge * 4 - 1.6 * f) * bell(y + 18, 18) + (v.tip * 5 - 3.1 * f) * bell(y + 36, 12));
  Y += nose * ((-0.95 * f - 4 * v.noseLength) * bell(y + 40, 19) + v.noseUp * 3 * bell(y + 36, 8) * band(a, 4, 14));
  X += mouth * x * (0.15 * v.mouthWidth + 0.034 * f);
  Y +=
    mouth *
    ((0.21 * v.lipFull - 0.055 * f) * lipY +
      v.mouthHeight * 3.6 +
      f * 0.6 +
      (1.65 - 1.62 * f + v.smile * 3.1) * S(a, 5, 24) -
      0.68 * Math.tanh(lipY * 1.76) * bell(lipY, 5));
  Z += mouth * (-3.2 * f + v.lipDepth * 3.6 + 1.5 * v.lipFull - 0.33 * f * Math.tanh(lipY * 0.28)) * bell(lipY, 13);
  Z += f * (1.3 * bell(a - 24, 13) * bell(lipY, 12) - 1.2 * bell(a, 10) * bell(y + 42, 12)) * front;
  Y += f * (0.36 * bell(a - 20, 11) * bell(lipY, 8) - 0.35 * bell(a, 5) * bell(y + 42, 6)) * front;
  Z += f * (1.9 * bell(a, 8) * bell(y + 36, 12) - 1.2 * bell(a - 10, 5) * bell(y + 38, 9)) * front;
  Y -= f * 0.72 * bell(lipY - 6, 6) * bell(a, 14) * front;
  Z += f * 0.45 * bell(lipY + 6, 6) * bell(a, 14) * front;
  Y += f * 0.95 * bell(y + 42, 6) * bell(a, 11) * front;
  // Ease the facial transition across the nasolabial fold and upper lip.
  Z += f * front * (1.9 * bell(a - 29, 11) * bell(y + 64, 17) - 1.24 * bell(a, 15) * bell(lipY + 6, 7));
  Y -= f * front * bell(a, 18) * bell(lipY, 6) * 0.55;
  // The female bind mesh has a pronounced overbite. Roll the upper lip
  // inward at its crest, preserving the closed rim at the centre.
  if (f) {
    const bow = bell(a, 18) * front;
    Z -= bow * (5.65 * bell(lipY - 10, 9) + 2.7 * bell(lipY - 19, 9));
    Z += bow * (1.72 * bell(lipY + 2.2, 5.1) + 3.48 * bell(y + 99, 11));
    Z += front * (1.38 * bell(a - 17, 8) * bell(lipY + 7, 10) - 1.2 * bell(a - 22, 7) * bell(lipY - 10, 9));
    Y += bow * (0.4 * bell(lipY, 3.5) - 1.1 * bell(lipY - 12, 8) + 1.79 * bell(lipY + 13, 6));
    Y += front * 1.31 * bell(y + 50, 9) * bell(a, 14);
    Z += front * 1.33 * bell(a, 12) * bell(y + 39, 9);
    Z += front * (1.32 * bell(a, 20) * bell(lipY - 8, 6) - 1.48 * bell(a - 21, 9) * bell(lipY, 15));
    Z += front * 1.01 * bell(a - 31, 9) * bell(y + 79, 14);
  }
  return out.set(X, Y, Z);
}

export function shapePoint(p, male, v, hair = false) {
  const { x, y, z } = p,
    h = male ? 1.76 : 1.65,
    eye = h - 0.12,
    offset = male ? 0.012 : 0;
  const a = Math.abs(x),
    sign = Math.sign(x),
    scale = 1.65 / h,
    t = y * scale;
  const head = hair ? 1 : S(y - eye, -0.165, -0.086);
  if (y > eye - 0.16 && !hair) {
    facePoint(x * 1000, (y - eye) * 1000, (z - offset) * 1000, male, v, p);
    p.multiplyScalar(0.001);
    p.y += eye;
    p.z += offset;
  } else if (hair) p.x *= 1 + 0.074 * v.faceWidth;
  const size = head * v.headSize * 0.09;
  p.x *= 1 + size;
  p.z += (p.z - 0.035) * size;
  p.y += (p.y - eye) * size;
  if (!hair && t < 1.46) {
    const arm = S(a, 0.147 + 0.65 * Math.max(0, 1.26 - t), 0.224 + 0.65 * Math.max(0, 1.26 - t));
    const mid = (1 - arm) * band(a, 0.18, 0.32);
    const shoulder = S(t, 0.89, 1.02) * bell(t - 1.3, 0.116) * S(a, 0.04, 0.155);
    const neck = bell(t - 1.394, 0.066) * band(a, 0.047, 0.088);
    const waist = bell(t - 1.017, 0.116) * mid,
      hip = bell(t - 0.827, 0.125) * mid;
    const chest = bell(t - 1.19, 0.098) * mid;
    const build = band(t - 0.89, 0.33, 0.7) * mid;
    const bulk = build * v.weight * 0.119;
    // In the bind pose the fingers reach the thighs. Use the arm mask
    // to keep leg length and circumference from moving the hands.
    const lower = (bell(t - 0.658, 0.127) * v.thigh * 0.16 + bell(t - 0.35, 0.113) * v.calf * 0.14) * mid;
    const bicep = arm * bell(t - 1.19, 0.171) * (v.arm * 0.2 - (male ? 0 : 0.057));
    const center = (0.17 + (1.3 - t) * 0.88) / scale;
    p.x +=
      x *
        (bulk +
          waist * (0.163 * v.waistRatio - 0.056) +
          hip * v.hip * 0.14 +
          chest * v.torso * 0.094 +
          neck * (v.neck * 0.14 - (male ? 0 : 0.09))) +
      sign * (shoulder * 0.022 * v.shoulderWidth + (a - center) * bicep + (a - (0.185 - t * 0.1) / scale) * lower);
    p.z +=
      (z - 0.02) *
      (bulk +
        waist * v.waistRatio * 0.14 +
        hip * v.hip * 0.085 +
        chest * v.torso * 0.135 +
        neck * v.neck * 0.13 +
        lower +
        bicep +
        mid * v.depth * 0.137 * bell(t - 1.045, 0.29));
    if (!male) {
      const front = S(z, 0.09, 0.165) * (1 - S(a, 0.12, 0.18));
      p.z += front * (0.008 * bell(t - 1.14, 0.052) - 0.008 * bell(t - 1.192, 0.035));
      p.y -= shoulder * 0.012;
      p.x -= sign * shoulder * 0.0092;
    }
    p.y += 0.058 * v.leg * mid * S(t, 0.08, 0.85) * (1 - S(t, 0.85, 1.38));
  }
  return p;
}

// Weld normals, not vertices: the texture atlas still needs its own UV islands.
function seams(attr) {
  const byPosition = new Map(),
    sets = [];
  for (let i = 0; i < attr.count; i++) {
    const k = attr.getX(i) + ',' + attr.getY(i) + ',' + attr.getZ(i);
    const prev = byPosition.get(k);
    if (!prev) byPosition.set(k, [i]);
    else {
      if (prev.length === 1) sets.push(prev);
      prev.push(i);
    }
  }
  return sets;
}
// Relax the cheek and jaw with a welded one-ring stencil. The lip seam,
// eyelids and nostrils must stay fixed. UV seams share the same stencil.
function facialContour(g, rest, shared, male) {
  const rows = [];
  const byPoint = new Map();
  const eyeY = male ? 1.64 : 1.53;
  for (let i = 0; i < rest.count; i++) {
    const a = Math.abs(rest.getX(i)) * 1000;
    const y = (rest.getY(i) - eyeY) * 1000;
    const z = rest.getZ(i) * 1000;
    if (y < -150 || y > -8 || z < 36) continue;
    const falloff = S(z, 36, 70) * S(-y, 10, 30) * (1 - S(-y, 126, 150));
    const mix = 0.61 * falloff * Math.max(S(a, 15, 28), S(-y, male ? 96 : 86, male ? 106 : 94));
    if (mix > 0) byPoint.set(i, { ids: [i], mix, adjacent: new Set() });
  }
  for (const ids of shared) {
    const row = byPoint.get(ids[0]);
    if (!row) continue;
    row.ids = ids;
    for (const id of ids) byPoint.set(id, row);
  }
  const index = g.index;
  for (let i = 0; i < index.count; i += 3) {
    for (let k = 0; k < 3; k++) {
      const row = byPoint.get(index.getX(i + k));
      if (row) row.adjacent.add(index.getX(i + ((k + 1) % 3))).add(index.getX(i + ((k + 2) % 3)));
    }
  }
  for (const { ids, mix, adjacent } of new Set(byPoint.values())) {
    if (adjacent.size) rows.push({ ids, mix, points: [...adjacent], next: new Vector3() });
  }
  const point = new Vector3();
  return (p) => {
    for (let pass = 0; pass < 3; pass++) {
      for (const { ids, mix, points, next } of rows) {
        next.set(0, 0, 0);
        for (const i of points) next.add(point.fromBufferAttribute(p, i));
        next.multiplyScalar(mix / points.length).addScaledVector(point.fromBufferAttribute(p, ids[0]), 1 - mix);
      }
      for (const { ids, next } of rows) {
        for (const i of ids) p.setXYZ(i, next.x, next.y, next.z);
      }
    }
  };
}

export function prepareMesh(mesh, male) {
  const g = mesh.geometry,
    p = g.attributes.position;
  const rest = p.clone(),
    shared = seams(rest),
    point = new Vector3(),
    sum = new Vector3();
  const relax = mesh.name === 'Body' && g.index ? facialContour(g, rest, shared, male) : null;
  g.setAttribute('bindPoint', rest);
  g.deleteAttribute('normal');
  g.deleteAttribute('tangent');
  const hair = mesh.userData.foundrySlot === 'hair';
  return (v) => {
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(rest, i);
      shapePoint(point, male, v, hair);
      p.setXYZ(i, point.x, point.y, point.z);
    }
    relax?.(p);
    p.needsUpdate = true;
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (const ids of shared) {
      sum.set(0, 0, 0);
      for (const i of ids) sum.add(point.fromBufferAttribute(n, i));
      sum.normalize();
      for (const i of ids) n.setXYZ(i, sum.x, sum.y, sum.z);
    }
  };
}
