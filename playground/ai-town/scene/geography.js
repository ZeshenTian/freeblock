// Shared river-town geography aligned with FreeBlock's ten-resident district.
// Coordinates match dd6a63f4: src/lake/plan.js, src/lake/life/town.js, and
// src/lake/life/ten/geography.js (Y-up, 1 unit = 1 meter, yaw 0 faces +Z).

export const BRIDGE_SPAN = 5.8;

export const BRIDGES = Object.freeze([
  Object.freeze({ id: 'flower', name: '花桥', z: -8, width: 3.86, height: 0, span: BRIDGE_SPAN }),
  Object.freeze({ id: 'south', name: '南石桥', z: 24, width: 3.1, height: 0, span: BRIDGE_SPAN }),
]);

export const TOWN_BOUNDS = Object.freeze({
  minX: -18,
  maxX: 19,
  minZ: -28,
  maxZ: 21,
});

// Western bank cutback curve alongside the riverside café.
function westBend(z) {
  if (z <= -5 || z >= 19) return 0;
  return 0.574 * Math.sin(((z + 5) * Math.PI) / 24) ** 2;
}

// Signed x-coordinate of the canal embankment edge for side (-1 west, +1 east).
export function bankX(side, z) {
  if (z < -10) {
    const t = Math.min(1, (-10 - z) / 28);
    const smooth = t * t * (3 - 2 * t);
    const apron = side < 0 ? 1.389 * Math.exp(-(((z + 28.33) / 5.93) ** 2)) : 0;
    return side * 4.65 + (side < 0 ? 2.36 : 5.85) * smooth + apron;
  }
  if (z > 26) {
    return side * 4.65 - 0.008 * (z - 26) ** 2;
  }
  const midWave = z > -6 && z < 22 ? Math.sin(((z + 6) * Math.PI) / 28) ** 2 * (-0.31 + 0.42 * side) : 0;
  return side * 4.65 + midWave - (side < 0 ? westBend(z) : 0);
}

// Parabolic arch rise of a bridge at longitudinal coordinate x.
export function bridgeRise(bridge, x) {
  const ratio = x / bridge.span;
  return bridge.height * Math.max(0, 1 - ratio * ratio);
}

// Walkable deck elevation at world (x, z); returns 0 on flat quay promenades.
export function bridgeElevation(x, z) {
  for (const bridge of BRIDGES) {
    if (Math.abs(z - bridge.z) <= bridge.width * 0.5 + 0.08 && Math.abs(x) <= bridge.span) {
      return bridgeRise(bridge, x);
    }
  }
  return 0;
}

// Deck slope angle around the Z axis (radians) at (x, z) for aligning ground markers.
export function bridgeSlopeZ(x, z) {
  for (const bridge of BRIDGES) {
    if (Math.abs(z - bridge.z) <= bridge.width * 0.5 + 0.08 && Math.abs(x) < bridge.span) {
      const dydx = (-2 * bridge.height * x) / (bridge.span * bridge.span);
      return Math.atan(dydx);
    }
  }
  return 0;
}

// Authoritative reference spots from the shared district for architectural alignment.
export const LANDMARKS = Object.freeze({
  bakery: Object.freeze({ x: -10.7, z: -5.8, door: [-9.69, -8.89], oven: [-9.98, -4.08], starter: [-7.35, -6.1], label: '面包房' }),
  bookstall: Object.freeze({ x: -10.8, z: -17.0, books: [-9.19, -18.36], counter: [-8.05, -19.53], label: '旧书摊' }),
  flowerShop: Object.freeze({ x: 10.6, z: -15.6, flower: [8.13, -12.64], petals: [6.5, -12.7], cart: [7.8, -14.4], crates: [8, -15.6], label: '花店' }),
  flowerBridge: Object.freeze({ x: 0, z: -8, rail: [-2.05, -8.93], portrait: [-2.1, -7.48], label: '花桥' }),
  cafe: Object.freeze({ x: -10.8, z: 5.35, steps: [-8.52, 2.95], shade: [-6.55, 5.17], label: '河岸咖啡馆' }),
  west10: Object.freeze({ x: -10.5, z: -23.2, homeGino: [-9, -22.3], square: [-7.18, -23.54], label: '西岸 10 号' }),
  east15: Object.freeze({ x: 9.6, z: -2.9, homeAda: [8, -4.3], label: '东岸 15 号' }),
  east17: Object.freeze({ x: 9.8, z: 4.64, homeLuca: [8.2, 1.5], homeSofia: [8.1, 6.8], arcade: [7.6, 2.3], label: '东岸 17 号' }),
});
