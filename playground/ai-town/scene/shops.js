// Single source of truth for FreeBlock 2.0's nine walk-in shops, residences,
// interior work/visit coordinates, and collision geometry.
// Pure ESM module (zero Three.js / DOM dependencies) so both scene/ and sim/map.js
// share exact walls, doorways, and interior furniture footprints.

export const WALL_THICKNESS = 0.36;

// Nine walk-in shops along the west and east embankments (plus Pottery Alley).
// Every front facade sits cleanly behind all existing street PLACES and HOMES
// (west frontX <= -10.6, east frontX >= 9.65) while opening a >=2.1m doorway.
export const SHOPS = Object.freeze([
  Object.freeze({
    id: 'bakery',
    kind: 'employer',
    motif: 'bread',
    frontX: -10.65,
    faceDir: 1,
    z: -5.8,
    width: 9.2,
    depth: 5.4,
    levels: 2,
    groundH: 3.45,
    upperH: 2.7,
    doorZ: -5.8,
    doorWidth: 2.2,
    wallColor: '#e49664',
    accentColor: '#9b3a2b',
    awningColor: '#a83c2c',
    floorStyle: 'terracotta',
    interiorWall: '#f4e4cb',
    gallery: true,
    civico: 16,
    bays: 3,
    balconyBays: [],
    sign: Object.freeze({
      zh: { title: '面包房', sub: '西岸 16 号' },
      en: { title: 'Bakery', sub: '16 West Quay' },
      bg: '#8d3023',
      ink: '#762c14',
      accent: '#ad5624',
    }),
    spots: Object.freeze({
      till: Object.freeze([-12.3, -4.4, '面包店柜台']),
      round: Object.freeze([-13.2, -7.2, '面包店案台']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'oven', x: -14.8, z: -8.4, w: 1.5, d: 2.4 }),
      Object.freeze({ id: 'pastryCase', x: -13.7, z: -3.0, w: 1.1, d: 2.3 }),
      Object.freeze({ id: 'workBench', x: -15.05, z: -5.2, w: 0.95, d: 2.2 }),
    ]),
  }),

  Object.freeze({
    id: 'books',
    kind: 'employer',
    motif: 'books',
    frontX: -10.75,
    faceDir: 1,
    z: -17.0,
    width: 8.1,
    depth: 5.4,
    levels: 2,
    groundH: 3.45,
    upperH: 2.65,
    doorZ: -17.0,
    doorWidth: 2.2,
    wallColor: '#e3b06b',
    accentColor: '#2d5748',
    awningColor: '#2f5d4b',
    floorStyle: 'parquet',
    interiorWall: '#f1e5cf',
    portico: true,
    civico: 12,
    bays: 3,
    balconyBays: [0, 2],
    sign: Object.freeze({
      zh: { title: '旧书摊', sub: '西岸 12 号' },
      en: { title: 'Used Books', sub: '12 West Quay' },
      bg: '#284d3f',
      ink: '#243f53',
      accent: '#265478',
    }),
    spots: Object.freeze({
      print: Object.freeze([-13.1, -15.6, '旧书摊印版台']),
      counter: Object.freeze([-12.6, -18.4, '旧书摊柜台']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'backShelf', x: -15.35, z: -17.0, w: 0.7, d: 6.4 }),
      Object.freeze({ id: 'northShelf', x: -13.6, z: -13.75, w: 2.5, d: 0.65 }),
      Object.freeze({ id: 'catalogDesk', x: -14.0, z: -19.65, w: 1.4, d: 1.15 }),
    ]),
  }),

  Object.freeze({
    id: 'dock',
    kind: 'employer',
    motif: 'flower',
    frontX: 10.55,
    faceDir: -1,
    z: -15.6,
    width: 9.2,
    depth: 5.4,
    levels: 2,
    groundH: 3.4,
    upperH: 2.65,
    doorZ: -15.6,
    doorWidth: 2.2,
    wallColor: '#94b29c',
    accentColor: '#566d4a',
    awningColor: '#5e7647',
    floorStyle: 'stone',
    interiorWall: '#eef1e4',
    civico: 11,
    bays: 3,
    balconyBays: [0, 2],
    sign: Object.freeze({
      zh: { title: '花店', sub: '东岸 11 号' },
      en: { title: 'Florist', sub: '11 East Quay' },
      bg: '#48603c',
      ink: '#862942',
      accent: '#c6425b',
    }),
    spots: Object.freeze({
      crates: Object.freeze([13.2, -17.1, '花店整理台']),
      cart: Object.freeze([12.5, -14.2, '花店花艺台']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'pottingBench', x: 15.05, z: -15.6, w: 0.9, d: 6.6 }),
      Object.freeze({ id: 'crateRack', x: 13.0, z: -19.25, w: 2.6, d: 0.85 }),
      Object.freeze({ id: 'bouquetTable', x: 13.0, z: -12.05, w: 2.4, d: 0.85 }),
    ]),
  }),

  Object.freeze({
    id: 'cafe',
    kind: 'visit',
    motif: 'coffee',
    frontX: -10.75,
    faceDir: 1,
    z: 5.2,
    width: 11.4,
    depth: 5.4,
    levels: 2,
    groundH: 3.45,
    upperH: 2.65,
    doorZ: 5.2,
    doorWidth: 2.2,
    wallColor: '#edd7a7',
    accentColor: '#256158',
    awningColor: '#256158',
    floorStyle: 'checker',
    interiorWall: '#f6ebd4',
    civico: 18,
    bays: 3,
    balconyBays: [0, 2],
    sign: Object.freeze({
      zh: { title: '河岸咖啡馆', sub: '西岸 18 号' },
      en: { title: 'Riverside Café', sub: '18 West Quay' },
      bg: '#21544d',
      ink: '#442620',
      accent: '#944421',
    }),
    spots: Object.freeze({
      cafeIn: Object.freeze([-12.9, 5.2, '河岸咖啡馆内']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'espressoBar', x: -14.9, z: 5.2, w: 1.15, d: 5.8 }),
      Object.freeze({ id: 'northTable', x: -13.0, z: 1.8, w: 1.05, d: 1.05 }),
      Object.freeze({ id: 'southTable', x: -13.0, z: 8.6, w: 1.05, d: 1.05 }),
    ]),
  }),

  Object.freeze({
    id: 'market',
    kind: 'visit',
    motif: 'olive',
    frontX: 9.85,
    faceDir: -1,
    z: 4.65,
    width: 9.1,
    depth: 5.4,
    levels: 3,
    groundH: 3.45,
    upperH: 2.6,
    doorZ: 4.65,
    doorWidth: 2.2,
    wallColor: '#c99368',
    accentColor: '#3a5759',
    awningColor: '#3b5d5e',
    floorStyle: 'terracotta',
    interiorWall: '#f4e6cf',
    portico: true,
    civico: 17,
    bays: 3,
    balconyBays: [1],
    sign: Object.freeze({
      zh: { title: '杂货铺', sub: '东岸 17 号' },
      en: { title: 'Corner Market', sub: '17 East Quay' },
      bg: '#324e50',
      ink: '#1d472b',
      accent: '#527432',
    }),
    spots: Object.freeze({
      marketIn: Object.freeze([12.1, 4.65, '杂货铺内']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'oilShelf', x: 14.3, z: 4.65, w: 0.95, d: 6.2 }),
      Object.freeze({ id: 'produceBin', x: 12.1, z: 1.5, w: 2.2, d: 0.95 }),
      Object.freeze({ id: 'cheeseCounter', x: 12.1, z: 7.8, w: 2.2, d: 0.95 }),
    ]),
  }),

  Object.freeze({
    id: 'inn',
    kind: 'visit',
    motif: 'hotel',
    frontX: 10.4,
    faceDir: -1,
    z: 15.6,
    width: 10.2,
    depth: 5.4,
    levels: 3,
    groundH: 3.55,
    upperH: 2.65,
    doorZ: 15.6,
    doorWidth: 2.2,
    wallColor: '#c29274',
    accentColor: '#2c5049',
    awningColor: '#2c5049',
    floorStyle: 'parquet',
    interiorWall: '#f3e7d3',
    civico: 19,
    bays: 3,
    balconyBays: [0, 2],
    sign: Object.freeze({
      zh: { title: '湖滨旅馆', sub: '东岸 19 号' },
      en: { title: 'Lakeside Inn', sub: '19 East Quay' },
      bg: '#1c4452',
      ink: '#153f65',
      accent: '#267182',
    }),
    spots: Object.freeze({
      innIn: Object.freeze([12.6, 15.6, '湖滨旅馆大堂']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'reception', x: 14.65, z: 15.6, w: 1.1, d: 4.4 }),
      Object.freeze({ id: 'northLounge', x: 13.0, z: 12.1, w: 1.9, d: 1.15 }),
      Object.freeze({ id: 'southLounge', x: 13.0, z: 19.1, w: 1.9, d: 1.15 }),
    ]),
  }),

  Object.freeze({
    id: 'tailor',
    kind: 'visit',
    motif: 'tailor',
    frontX: -10.7,
    faceDir: 1,
    z: 16.5,
    width: 9.0,
    depth: 5.4,
    levels: 3,
    groundH: 3.45,
    upperH: 2.6,
    doorZ: 16.5,
    doorWidth: 2.2,
    wallColor: '#ce6149',
    accentColor: '#355346',
    awningColor: '#6d3138',
    floorStyle: 'parquet',
    interiorWall: '#f7ecda',
    civico: 20,
    bays: 3,
    balconyBays: [0, 2],
    sign: Object.freeze({
      zh: { title: '裁缝铺', sub: '西岸 20 号' },
      en: { title: 'Tailor Shop', sub: '20 West Quay' },
      bg: '#682c34',
      ink: '#58202c',
      accent: '#b43829',
    }),
    spots: Object.freeze({
      tailorIn: Object.freeze([-12.8, 16.5, '裁缝铺内']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'fabricRack', x: -15.2, z: 16.5, w: 0.8, d: 6.0 }),
      Object.freeze({ id: 'cuttingTable', x: -13.2, z: 13.8, w: 1.8, d: 1.15 }),
      Object.freeze({ id: 'fittingStand', x: -13.2, z: 19.2, w: 1.35, d: 1.15 }),
    ]),
  }),

  Object.freeze({
    id: 'tea',
    kind: 'visit',
    motif: 'tea',
    frontX: 11.4,
    faceDir: -1,
    z: -24.5,
    width: 7.8,
    depth: 5.4,
    levels: 3,
    groundH: 3.45,
    upperH: 2.6,
    doorZ: -24.5,
    doorWidth: 2.2,
    wallColor: '#bf745c',
    accentColor: '#436455',
    awningColor: '#42614e',
    floorStyle: 'stone',
    interiorWall: '#f3ead6',
    civico: 9,
    bays: 3,
    balconyBays: [1],
    sign: Object.freeze({
      zh: { title: '河岸茶馆', sub: '东岸 9 号' },
      en: { title: 'Teahouse', sub: '9 East Quay' },
      bg: '#345343',
      ink: '#204434',
      accent: '#5d8a55',
    }),
    spots: Object.freeze({
      teaIn: Object.freeze([13.5, -24.5, '河岸茶馆内']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'teaBar', x: 15.85, z: -24.5, w: 0.9, d: 5.0 }),
      Object.freeze({ id: 'northTeaTable', x: 13.6, z: -27.0, w: 1.35, d: 1.05 }),
      Object.freeze({ id: 'southTeaTable', x: 13.6, z: -22.0, w: 1.35, d: 1.05 }),
    ]),
  }),

  Object.freeze({
    id: 'pottery',
    kind: 'visit',
    motif: 'pottery',
    frontX: 12.2,
    faceDir: -1,
    z: -8.0,
    width: 4.8,
    depth: 5.4,
    levels: 2,
    groundH: 3.45,
    upperH: 2.55,
    doorZ: -8.0,
    doorWidth: 2.1,
    wallColor: '#dfb17e',
    accentColor: '#25537c',
    awningColor: '#28567e',
    floorStyle: 'terracotta',
    interiorWall: '#f2e2ca',
    civico: 13,
    bays: 3,
    balconyBays: [1],
    sign: Object.freeze({
      zh: { title: '陶器坊', sub: '陶器巷 13 号' },
      en: { title: 'Pottery Studio', sub: '13 Pottery Alley' },
      bg: '#234a6e',
      ink: '#193d70',
      accent: '#2259a4',
    }),
    spots: Object.freeze({
      potteryIn: Object.freeze([14.3, -8.0, '陶器坊内']),
    }),
    colliders: Object.freeze([
      Object.freeze({ id: 'kiln', x: 16.55, z: -8.0, w: 1.15, d: 2.1 }),
      Object.freeze({ id: 'northRack', x: 14.6, z: -9.65, w: 2.5, d: 0.6 }),
      Object.freeze({ id: 'wheelBench', x: 14.6, z: -6.35, w: 2.1, d: 0.6 }),
    ]),
  }),
]);

// Dedicated residential townhouses and landmark masonry footprints (non-walk-in).
export const RESIDENCES = Object.freeze([
  Object.freeze({
    id: 'west10',
    frontX: -10.6,
    faceDir: 1,
    z: -23.8,
    width: 5.0,
    depth: 5.2,
    levels: 3,
    groundH: 3.35,
    upperH: 2.65,
    wallColor: '#c78858',
    accentColor: '#36544a',
    civico: 10,
    bays: 2,
    balconyBays: [1],
    residentIds: Object.freeze(['Gino']),
    label: Object.freeze({ zh: '西岸 10 号', en: '10 West Quay' }),
  }),
  Object.freeze({
    id: 'east15',
    frontX: 9.65,
    faceDir: -1,
    z: -2.8,
    width: 5.4,
    depth: 5.0,
    levels: 2,
    groundH: 3.35,
    upperH: 2.65,
    wallColor: '#e4b77d',
    accentColor: '#4e635b',
    civico: 15,
    bays: 2,
    balconyBays: [0, 1],
    residentIds: Object.freeze(['Ada']),
    label: Object.freeze({ zh: '东岸 15 号', en: '15 East Quay' }),
  }),
]);

export const LANDMARK_COLLIDERS = Object.freeze([
  // Bell Tower (Campanile) anchoring the northern square.
  Object.freeze({ id: 'campanile', x: -12.6, z: -28.8, w: 4.2, d: 4.2 }),
  // Raised west and east hillside terraces behind the riverfront buildings
  // so pedestrians always enter shops from the quay doorways.
  Object.freeze({ id: 'westHill', x: -20.5, z: -7.0, w: 7.4, d: 64.0 }),
  Object.freeze({ id: 'eastHill', x: 22.8, z: -7.0, w: 9.6, d: 64.0 }),
]);

// Required Router integration export: 6 employer interior stops + 6 visit shop stops.
export const INTERIORS = Object.freeze(
  Object.fromEntries(SHOPS.flatMap((shop) => Object.entries(shop.spots))),
);

export const VISIT_INTERIOR_IDS = Object.freeze([
  'cafeIn',
  'marketIn',
  'innIn',
  'tailorIn',
  'teaIn',
  'potteryIn',
]);

// Outer bounds [minX, maxX, minZ, maxZ] of a shop footprint.
export function getShopBounds(shop) {
  const minX = shop.faceDir > 0 ? shop.frontX - shop.depth : shop.frontX;
  const maxX = shop.faceDir > 0 ? shop.frontX : shop.frontX + shop.depth;
  const minZ = shop.z - shop.width * 0.5;
  const maxZ = shop.z + shop.width * 0.5;
  return { minX, maxX, minZ, maxZ };
}

// Compute wall segments for a walk-in shop (leaving the front doorway clear).
export function getShopWallSegments(shop) {
  const t = WALL_THICKNESS;
  const { minX, maxX, minZ, maxZ } = getShopBounds(shop);
  const frontCenterX = shop.faceDir > 0 ? maxX - t * 0.5 : minX + t * 0.5;
  const backCenterX = shop.faceDir > 0 ? minX + t * 0.5 : maxX - t * 0.5;
  const centerX = (minX + maxX) * 0.5;

  const doorMinZ = shop.doorZ - shop.doorWidth * 0.5;
  const doorMaxZ = shop.doorZ + shop.doorWidth * 0.5;
  const northLen = Math.max(0.1, doorMinZ - minZ);
  const southLen = Math.max(0.1, maxZ - doorMaxZ);

  return [
    // Front wall north of doorway.
    { role: 'frontNorth', x: frontCenterX, z: minZ + northLen * 0.5, w: t, d: northLen },
    // Front wall south of doorway.
    { role: 'frontSouth', x: frontCenterX, z: doorMaxZ + southLen * 0.5, w: t, d: southLen },
    // Back wall.
    { role: 'back', x: backCenterX, z: shop.z, w: t, d: shop.width },
    // North side wall.
    { role: 'sideNorth', x: centerX, z: minZ + t * 0.5, w: shop.depth, d: t },
    // South side wall.
    { role: 'sideSouth', x: centerX, z: maxZ - t * 0.5, w: shop.depth, d: t },
  ];
}

// Return the shop containing point (x, z), optionally expanding the doorway margin
// so camera cutaway triggers smoothly as a resident steps onto the threshold.
export function getShopAt(x, z, thresholdMargin = 0) {
  for (const shop of SHOPS) {
    const { minX, maxX, minZ, maxZ } = getShopBounds(shop);
    const inZ = z >= minZ && z <= maxZ;
    if (!inZ) continue;
    if (x >= minX && x <= maxX) return shop;
    if (thresholdMargin > 0) {
      const nearDoor = Math.abs(z - shop.doorZ) <= shop.doorWidth * 0.75;
      const distOut = shop.faceDir > 0 ? x - maxX : minX - x;
      if (nearDoor && distOut >= 0 && distOut <= thresholdMargin) return shop;
    }
  }
  return null;
}

// Export all axis-aligned obstacle rectangles { x, z, w, d } for sim/map.js Walkthrough collision.
export function getBuildingColliders() {
  const rects = [];

  for (const shop of SHOPS) {
    for (const seg of getShopWallSegments(shop)) {
      rects.push({ x: seg.x, z: seg.z, w: seg.w, d: seg.d, tag: `${shop.id}:${seg.role}` });
    }
    for (const prop of shop.colliders) {
      rects.push({ x: prop.x, z: prop.z, w: prop.w, d: prop.d, tag: `${shop.id}:${prop.id}` });
    }
  }

  for (const home of RESIDENCES) {
    const centerX = home.frontX - home.faceDir * (home.depth * 0.5);
    rects.push({
      x: centerX,
      z: home.z,
      w: home.depth,
      d: home.width,
      tag: `residence:${home.id}`,
    });
  }

  for (const lm of LANDMARK_COLLIDERS) {
    rects.push({ x: lm.x, z: lm.z, w: lm.w, d: lm.d, tag: `landmark:${lm.id}` });
  }

  return rects;
}
