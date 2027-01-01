import * as THREE from 'three';
import { mountMercer } from './mercer.js';
import {
  RESIDENCES,
  SHOPS,
  WALL_THICKNESS,
  getShopAt,
  getShopBounds,
  getShopWallSegments,
} from './shops.js';
import {
  createCivicoTexture,
  createEnamelSignTexture,
  createLandmarkPlaqueTexture,
} from './signs.js';

// Procedural 3D river-town environment adapted from dd6a63f4's architectural style:
// layered masonry riverbanks, animated canal, arched Flower Bridge + South Bridge,
// nine walk-in shops with open doorways & furnished interiors, cutaway upper stories,
// detailed residences, bilingual enamel signboards, trees, streetlamps, and boats.

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvasTexture(width, height, draw, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) texture.repeat.set(repeatX, repeatY);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createInteriorFloorTexture(style) {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      const rand = mulberry32(style.length * 913 + 77);
      if (style === 'checker') {
        const cells = 8;
        const s = w / cells;
        for (let r = 0; r < cells; r++) {
          for (let c = 0; c < cells; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#f1e4c9' : '#4a6e64';
            ctx.fillRect(c * s, r * s, s, s);
          }
        }
      } else if (style === 'parquet') {
        ctx.fillStyle = '#9c6e46';
        ctx.fillRect(0, 0, w, h);
        const rows = 10;
        const rh = h / rows;
        const tones = ['#b98556', '#aa7749', '#c29060', '#a47044'];
        for (let r = 0; r < rows; r++) {
          let x = -(r % 2) * 32;
          while (x < w) {
            const bw = 64;
            ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
            ctx.fillRect(x + 1, r * rh + 1, bw - 2, rh - 2);
            x += bw;
          }
        }
      } else if (style === 'stone') {
        ctx.fillStyle = '#b4aa97';
        ctx.fillRect(0, 0, w, h);
        const cells = 6;
        const s = w / cells;
        const tones = ['#d7ceb9', '#cfc5af', '#ddd5c2', '#c8beaa'];
        for (let r = 0; r < cells; r++) {
          for (let c = 0; c < cells; c++) {
            ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
            ctx.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);
          }
        }
      } else {
        // Warm terracotta clay tiles.
        ctx.fillStyle = '#9d5a40';
        ctx.fillRect(0, 0, w, h);
        const cells = 6;
        const s = w / cells;
        const tones = ['#c87b56', '#d38760', '#bf714c', '#cf825b'];
        for (let r = 0; r < cells; r++) {
          for (let c = 0; c < cells; c++) {
            ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
            ctx.fillRect(c * s + 2, r * s + 2, s - 4, s - 4);
          }
        }
      }
    },
    { repeatX: 2, repeatY: 3 },
  );
}

export function buildWorld(scene) {
  const disposables = {
    geometries: new Set(),
    materials: new Set(),
    textures: new Set(),
  };

  const trackGeo = (g) => {
    disposables.geometries.add(g);
    return g;
  };
  const trackMat = (m) => {
    disposables.materials.add(m);
    return m;
  };
  const trackTex = (t) => {
    disposables.textures.add(t);
    return t;
  };

  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const sphereGeo = trackGeo(new THREE.SphereGeometry(0.5, 12, 10));
  const cylGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.5, 1, 10));



  const floorTextures = {
    terracotta: trackTex(createInteriorFloorTexture('terracotta')),
    parquet: trackTex(createInteriorFloorTexture('parquet')),
    stone: trackTex(createInteriorFloorTexture('stone')),
    checker: trackTex(createInteriorFloorTexture('checker')),
  };

  const matCache = new Map();
  const stdMat = (color, opts = {}) => {
    const key = JSON.stringify([
      color,
      opts.roughness ?? 0.84,
      opts.metalness ?? 0.04,
      opts.emissive ?? 0,
      opts.emissiveIntensity ?? 0,
      opts.map?.uuid ?? '',
      opts.transparent ?? false,
      opts.opacity ?? 1,
    ]);
    if (!matCache.has(key)) {
      matCache.set(
        key,
        trackMat(
          new THREE.MeshStandardMaterial({
            color,
            roughness: opts.roughness ?? 0.84,
            metalness: opts.metalness ?? 0.04,
            emissive: opts.emissive ?? 0x000000,
            emissiveIntensity: opts.emissiveIntensity ?? 0,
            map: opts.map ?? null,
            transparent: Boolean(opts.transparent),
            opacity: opts.opacity ?? 1,
          }),
        ),
      );
    }
    return matCache.get(key);
  };

  // Batch helper for static outdoor decorative meshes using InstancedMesh.
  const batches = new Map();
  const dummy = new THREE.Object3D();
  function pushInstance(geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    if (!batches.has(geo)) batches.set(geo, []);
    batches.get(geo).push([new THREE.Color(color), dummy.matrix.clone()]);
  }
  const slab = (...a) => pushInstance(boxGeo, ...a);
  const blob = (...a) => pushInstance(sphereGeo, ...a);
  const rod = (...a) => pushInstance(cylGeo, ...a);

  // Direct mesh helper for special materials (glass, metallic, transparent).
  function addMesh(parent, geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, matOpts = {}) {
    const mesh = new THREE.Mesh(geo, stdMat(color, matOpts));
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = matOpts.castShadow ?? true;
    mesh.receiveShadow = matOpts.receiveShadow ?? true;
    parent.add(mesh);
    return mesh;
  }

  // Per-group instanced batcher so cutaway shop floors/roofs & residences stay low draw-call.
  const localBatchMat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0.03 }));
  function createGroupBatcher(parent) {
    const lists = new Map();
    const mDummy = new THREE.Object3D();
    function push(geo, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
      mDummy.position.set(x, y, z);
      mDummy.rotation.set(rx, ry, rz);
      mDummy.scale.set(sx, sy, sz);
      mDummy.updateMatrix();
      if (!lists.has(geo)) lists.set(geo, []);
      lists.get(geo).push([new THREE.Color(color), mDummy.matrix.clone()]);
    }
    return {
      box: (...a) => push(boxGeo, ...a),
      sphere: (...a) => push(sphereGeo, ...a),
      cyl: (...a) => push(cylGeo, ...a),
      flush() {
        for (const [geo, items] of lists.entries()) {
          const mesh = new THREE.InstancedMesh(geo, localBatchMat, items.length);
          for (let i = 0; i < items.length; i++) {
            mesh.setMatrixAt(i, items[i][1]);
            mesh.setColorAt(i, items[i][0]);
          }
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          parent.add(mesh);
        }
        lists.clear();
      },
    };
  }

  const rand = mulberry32(2027);
  const worldGroup = new THREE.Group();
  worldGroup.name = 'fb2-world';
  scene.add(worldGroup);
  const releaseStreet = mountMercer(worldGroup, disposables);
  for(const side of [-1,1]){
    slab('#bcb8ad',side*25,-.095,0,40.8,.14,104);
  }
  slab('#414449',0,-.115,0,9.2,.14,104);

  const windowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#34585c',
      roughness: 0.25,
      metalness: 0.18,
      emissive: new THREE.Color('#ffbe66'),
      emissiveIntensity: 0.14,
    }),
  );

  // Transparent shopfront glass so interior rooms are legible from the street.
  const clearGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#d8f1f0',
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );

  const lanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff6d8',
      roughness: 0.35,
      emissive: new THREE.Color('#ffbe5c'),
      emissiveIntensity: 0.55,
    }),
  );

  const emberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ff9642',
      roughness: 0.4,
      emissive: new THREE.Color('#ff6b22'),
      emissiveIntensity: 1.15,
    }),
  );

  // Track bilingual sign meshes so setLanguage('zh' | 'en') updates all plaques cleanly.
  const bilingualSigns = [];
  let currentLang = 'zh';

  function addBilingualSign(parent, x, y, z, rotY, w, h, texturesByLang) {
    trackTex(texturesByLang.zh);
    trackTex(texturesByLang.en);
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: texturesByLang[currentLang] || texturesByLang.zh,
        roughness: 0.55,
        metalness: 0.06,
      }),
    );
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    bilingualSigns.push({ mat, textures: texturesByLang });
    return mesh;
  }

  function addStaticSign(parent, x, y, z, rotY, w, h, tex) {
    trackTex(tex);
    const mat = trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    const mesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    parent.add(mesh);
    return mesh;
  }

  function planter(x, y, z, along = false, yaw = 0, batcher = null) {
    if (batcher) {
      batcher.box('#bf6541', x, y + 0.12, z, along ? 0.36 : 1.04, 0.24, along ? 1.04 : 0.36, 0, yaw, 0);
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      for (let i = 0; i < 6; i++) {
        const u = (i / 5 - 0.5) * 0.76;
        const lx = along ? 0 : u;
        const lz = along ? u : 0;
        const px = x + lx * cosY + lz * sinY;
        const pz = z - lx * sinY + lz * cosY;
        batcher.sphere(i % 2 ? '#477239' : '#6c8d3f', px, y + 0.27, pz, 0.26, 0.24, 0.25);
        batcher.sphere(['#f4a2b3', '#cf3342', '#fff0be', '#f08b55'][i % 4], px, y + 0.38, pz, 0.13, 0.12, 0.13);
      }
      return;
    }
    slab('#bf6541', x, y + 0.12, z, along ? 0.36 : 1.08, 0.24, along ? 1.08 : 0.36, 0, yaw, 0);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    for (let i = 0; i < 10; i++) {
      const u = (rand() - 0.5) * 0.88;
      const v = (rand() - 0.5) * 0.24;
      const lx = along ? v : u;
      const lz = along ? u : v;
      const px = x + lx * cosY + lz * sinY;
      const pz = z - lx * sinY + lz * cosY;
      blob(i % 2 ? '#477239' : '#6c8d3f', px, y + 0.27, pz, 0.26, 0.24, 0.25);
      blob(['#f4a2b3', '#cf3342', '#fff0be', '#f08b55'][i % 4], px, y + 0.37 + rand() * 0.08, pz, 0.13, 0.12, 0.13);
    }
  }

  // 3. ARCHITECTURAL HELPERS (upper stories, bakery gallery, roofs, cutaway shops, residences)
  function buildRoof(parent, batch, x, y, z, width, depth) {
    batch.box('#45454a',x,y,z,depth+.42,.24,width+.35);
    batch.box('#78746d',x,y+.14,z,depth+.24,.09,width+.18);
    for(const side of [-1,1]){
      batch.box('#57504a',x+side*depth/2,y+.28,z,.17,.35,width);
      batch.box('#57504a',x,y+.28,z+side*width/2,depth,.35,.17);
    }
    for(const dz of [-.85,.85]){
      batch.box('#b7b6ac',x,y+.51,z+dz,1.2,.68,1.38);
      batch.cyl('#41434a',x,y+.87,z+dz,.88,.08,.88);
    }
  }

  // Bakery upper wooden gallery / loggia adapted from dd6a63f4's contrada.js bakeryGallery.
  function buildBakeryGallery(parent, batch, shop, groundH, upperH, signTextures) {
    const { frontX, faceDir, z, width, bays, wallColor } = shop;
    const galDepth = 1.08;
    const baySpan = width / bays;
    const deckX = frontX + faceDir * (galDepth * 0.5);

    batch.box('#d2b895', deckX, groundH + 0.08, z, galDepth + 0.2, 0.18, width + 0.16);
    batch.box('#8b5736', deckX, groundH - 0.05, z, galDepth + 0.08, 0.1, width + 0.06);
    for (let i = 0; i <= bays; i++) {
      const pz = z - width * 0.5 + i * baySpan;
      batch.box('#7c4d34', frontX + faceDir * 0.48, groundH - 0.28, pz, 0.82, 0.14, 0.14, 0, 0, faceDir * 0.42);
      batch.box(wallColor, frontX + faceDir * galDepth, groundH + upperH * 0.5, pz, 0.22, upperH, 0.24);
    }

    const railX = frontX + faceDir * galDepth;
    batch.box(wallColor, railX, groundH + 0.48, z, 0.2, 0.72, width);
    batch.box('#e6cfa8', railX, groundH + 0.86, z, 0.28, 0.09, width + 0.08);
    batch.box(wallColor, railX, groundH + upperH - 0.28, z, 0.22, 0.56, width);
    batch.box(
      '#c86442',
      frontX + faceDir * (galDepth * 0.55),
      groundH + upperH + 0.12,
      z,
      galDepth + 0.42,
      0.14,
      width + 0.34,
      0,
      0,
      -faceDir * 0.14,
    );

    for (let i = 0; i < bays; i++) {
      const bz = z - width * 0.5 + (i + 0.5) * baySpan;
      batch.box('#885f41', frontX + faceDir * 0.05, groundH + 1.32, bz, 0.12, 2.25, 1.35);
      const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.85, 1.05)), windowMat);
      pane.position.set(frontX + faceDir * 0.1, groundH + 1.36, bz);
      parent.add(pane);
      if (i === 0) planter(railX - faceDir * 0.04, groundH + 0.9, bz, true, 0, batch);
    }

    // Prominent enamel signboard mounted on the front face of the upper gallery balustrade
    // so the bakery name reads clearly from aerial overview (hidden automatically on cutaway).
    if (signTextures) {
      const rotY = faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      addBilingualSign(parent, railX + faceDir * 0.15, groundH + 0.46, z, rotY, 3.6, 0.98, signTextures);
    }
  }

  function buildUpperStories(parent, batch, cfg, signTextures = null) {
    const {
      frontX,
      faceDir,
      z,
      width,
      depth,
      levels,
      groundH,
      upperH,
      wallColor,
      accentColor,
      bays,
      balconyBays = [],
      gallery = false,
    } = cfg;
    const trimColor = '#f7ebd2';
    const upperLevels = Math.max(1, levels - 1);
    const upperTotalH = upperLevels * upperH;
    const centerX = frontX - faceDir * (depth * 0.5);

    batch.box('#e8dac0', centerX, groundH - 0.08, z, depth - 0.08, 0.18, width - 0.08);
    batch.box(trimColor, frontX + faceDir * 0.08, groundH + 0.05, z, 0.24, 0.18, width + 0.14);
    const masonry = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(depth,upperTotalH,width)),stdMat(wallColor));
    masonry.name='mercer-masonry';
    masonry.position.set(centerX,groundH+upperTotalH*.5,z);
    masonry.castShadow=masonry.receiveShadow=true;
    parent.add(masonry);
    batch.box(trimColor, frontX + faceDir * 0.16, groundH + upperTotalH - 0.06, z, 0.38, 0.2, width + 0.24);

    const drainZ = z + width * 0.5 - 0.16;
    batch.cyl('#5c6a66', frontX + faceDir * 0.08, groundH + upperTotalH * 0.5, drainZ, 0.08, upperTotalH, 0.08);

    if (gallery) {
      buildBakeryGallery(parent, batch, cfg, groundH, upperH, signTextures);
    } else {
      const baySpan = width / bays;
      for (let lv = 0; lv < upperLevels; lv++) {
        const wy = groundH + lv * upperH + 1.44;
        for (let i = 0; i < bays; i++) {
          const bz = z - width * 0.5 + (i + 0.5) * baySpan;
          batch.box(trimColor, frontX + faceDir * 0.08, wy, bz, 0.18, 1.62, 1.22);
          const upPane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.4, 0.94)), windowMat);
          upPane.position.set(frontX + faceDir * 0.14, wy, bz);
          parent.add(upPane);
          batch.box(trimColor, frontX + faceDir * 0.18, wy, bz, 0.06, 1.4, 0.055);
          batch.box(trimColor, frontX + faceDir * 0.2, wy - 0.76, bz, 0.34, 0.12, 1.36);

          for (const s of [-1, 1]) {
            batch.box(
              accentColor,
              frontX + faceDir * 0.18,
              wy,
              bz + s * 0.7,
              0.08,
              1.48,
              0.34,
              0,
              -faceDir * s * 0.34,
              0,
            );
          }

          if (lv === 0 && balconyBays.includes(i)) {
            const bx = frontX + faceDir * 0.44;
            batch.box(trimColor, bx, wy - 0.84, bz, 0.72, 0.12, 1.62);
            batch.box('#294046', frontX + faceDir * 0.76, wy - 0.42, bz, 0.06, 0.74, 1.58);
            planter(frontX + faceDir * 0.62, wy - 0.78, bz, true, 0, batch);
          }
        }
      }
    }

    buildRoof(parent, batch, centerX, groundH + upperTotalH, z, width, depth);
  }

  // Open wooden display shelf helper so books, fabrics, bottles, and pottery stand out in 3D.
  function buildOpenShelf(batch, { x, z, w, d, h, levels = 3, faceAxis = 'x', faceSign = 1, wood = '#6f482f' }) {
    const thick = 0.08;
    if (faceAxis === 'x') {
      // Back panel recessed toward -faceSign; shelves extend across w.
      batch.box(wood, x - faceSign * (w * 0.5 - thick * 0.5), h * 0.5, z, thick, h, d);
      for (const s of [-1, 1]) {
        batch.box(wood, x, h * 0.5, z + s * (d * 0.5 - thick * 0.5), w, h, thick);
      }
      for (let i = 0; i <= levels; i++) {
        const sy = 0.16 + (i * (h - 0.24)) / levels;
        batch.box('#89593a', x, sy, z, w - 0.04, 0.06, d - 0.04);
      }
    } else {
      // Back panel recessed toward -faceSign along Z.
      batch.box(wood, x, h * 0.5, z - faceSign * (d * 0.5 - thick * 0.5), w, h, thick);
      for (const s of [-1, 1]) {
        batch.box(wood, x + s * (w * 0.5 - thick * 0.5), h * 0.5, z, thick, h, d);
      }
      for (let i = 0; i <= levels; i++) {
        const sy = 0.16 + (i * (h - 0.24)) / levels;
        batch.box('#89593a', x, sy, z, w - 0.04, 0.06, d - 0.04);
      }
    }
  }

  // Furnish each of the 9 walk-in shop interiors aligned strictly with shop.colliders.
  function populateShopInterior(group, batch, shop) {
    const byId = Object.fromEntries(shop.colliders.map((c) => [c.id, c]));
    const dir = shop.faceDir;

    const { minX, maxX } = getShopBounds(shop);
    const midX = (minX + maxX) * 0.5;
    for (const dz of shop.width >= 8 ? [-1.8, 1.8] : [0]) {
      batch.cyl('#293e44', midX, shop.groundH - 0.42, shop.z + dz, 0.035, 0.62, 0.035);
      const shade = new THREE.Mesh(coneGeo, stdMat(shop.accentColor, { roughness: 0.65 }));
      shade.scale.set(0.46, 0.22, 0.46);
      shade.position.set(midX, shop.groundH - 0.72, shop.z + dz);
      group.add(shade);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), lanternMat);
      bulb.position.set(midX, shop.groundH - 0.82, shop.z + dz);
      group.add(bulb);
    }

    addMesh(
      group,
      boxGeo,
      '#ffe5b4',
      midX,
      0.022,
      shop.z,
      shop.depth * 0.58,
      0.008,
      shop.width * 0.58,
      0,
      0,
      0,
      { transparent: true, opacity: 0.14, castShadow: false, receiveShadow: false },
    );

    if (shop.id === 'bakery') {
      const oven = byId.oven;
      batch.box('#b96444', oven.x, 0.72, oven.z, oven.w - 0.1, 1.44, oven.d - 0.1);
      batch.sphere('#c87653', oven.x, 1.56, oven.z, oven.w - 0.12, 0.96, oven.d - 0.25);
      batch.cyl('#8b4731', oven.x - 0.18, 2.35, oven.z, 0.34, 1.35, 0.34);
      const fire = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.72)), emberMat);
      fire.position.set(oven.x + oven.w * 0.46, 0.94, oven.z);
      group.add(fire);

      const pCase = byId.pastryCase;
      batch.box('#8e5736', pCase.x, 0.45, pCase.z, pCase.w - 0.08, 0.9, pCase.d - 0.08);
      batch.box('#f2e4ca', pCase.x, 0.93, pCase.z, pCase.w, 0.08, pCase.d);
      const glassTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pCase.w * 0.85, 0.44, pCase.d * 0.9)), clearGlassMat);
      glassTop.position.set(pCase.x, 1.18, pCase.z);
      group.add(glassTop);
      for (let i = 0; i < 6; i++) {
        batch.sphere(i % 2 ? '#e6a044' : '#d68635', pCase.x, 1.04, pCase.z - 0.85 + i * 0.34, 0.34, 0.18, 0.24);
      }

      const bench = byId.workBench;
      batch.box('#a47047', bench.x, 0.44, bench.z, bench.w - 0.06, 0.88, bench.d - 0.08);
      batch.box('#f5e7cb', bench.x, 0.9, bench.z, bench.w, 0.06, bench.d);
      batch.sphere('#f8f0dc', bench.x, 1.0, bench.z - 0.45, 0.38, 0.18, 0.38);
      batch.cyl('#e6d3ad', bench.x, 0.28, bench.z + 0.6, 0.38, 0.56, 0.38);
    } else if (shop.id === 'books') {
      const back = byId.backShelf;
      buildOpenShelf(batch, { x: back.x, z: back.z, w: back.w - 0.06, d: back.d - 0.08, h: 2.35, levels: 4, faceAxis: 'x', faceSign: 1 });
      const bookCols = ['#b64538', '#3c6878', '#d7a549', '#527850', '#8d4f6a', '#e8d7b2'];
      for (let row = 0; row < 4; row++) {
        const ry = 0.35 + row * 0.53;
        for (let b = 0; b < 18; b++) {
          const bz = back.z - 2.8 + b * 0.325;
          batch.box(bookCols[(b + row * 2) % bookCols.length], back.x + 0.12, ry, bz, 0.28, 0.32 + ((b + row) % 3) * 0.04, 0.18);
        }
      }
      const north = byId.northShelf;
      buildOpenShelf(batch, { x: north.x, z: north.z, w: north.w - 0.08, d: north.d - 0.06, h: 1.95, levels: 3, faceAxis: 'z', faceSign: -1 });
      for (let row = 0; row < 3; row++) {
        for (let b = 0; b < 7; b++) {
          batch.box(bookCols[(b + row) % bookCols.length], north.x - 0.94 + b * 0.31, 0.36 + row * 0.57, north.z - 0.06, 0.18, 0.34, 0.26);
        }
      }
      const desk = byId.catalogDesk;
      batch.box('#7d4d30', desk.x, 0.42, desk.z, desk.w - 0.08, 0.84, desk.d - 0.08);
      batch.box('#f2e3c2', desk.x + 0.15, 0.87, desk.z - 0.1, 0.54, 0.06, 0.42);
      batch.cyl('#35604d', desk.x - 0.25, 1.04, desk.z + 0.2, 0.22, 0.32, 0.22);
    } else if (shop.id === 'dock') {
      const palette = ['#e85b6d', '#f5c749', '#f6a8bd', '#a078d4', '#fff2cc', '#e87842'];
      const bench = byId.pottingBench;
      batch.box('#7e5638', bench.x, 0.44, bench.z, bench.w - 0.08, 0.88, bench.d - 0.1);
      for (let i = 0; i < 9; i++) {
        const fz = bench.z - 2.6 + i * 0.65;
        batch.cyl('#8fa39d', bench.x - 0.06, 1.02, fz, 0.28, 0.3, 0.28);
        batch.sphere('#49763c', bench.x - 0.06, 1.24, fz, 0.42, 0.3, 0.42);
        batch.sphere(palette[i % palette.length], bench.x - 0.06, 1.38, fz, 0.26, 0.22, 0.26);
      }
      for (const prop of [byId.crateRack, byId.bouquetTable]) {
        batch.box('#94633e', prop.x, 0.36, prop.z, prop.w - 0.1, 0.72, prop.d - 0.08);
        for (let i = 0; i < 4; i++) {
          const fx = prop.x - 0.78 + i * 0.52;
          batch.sphere('#4e7c40', fx, 0.86, prop.z, 0.42, 0.3, 0.42);
          batch.sphere(palette[(i + 2) % palette.length], fx, 1.02, prop.z, 0.24, 0.2, 0.24);
        }
      }
    } else if (shop.id === 'cafe') {
      const bar = byId.espressoBar;
      batch.box('#6a432b', bar.x, 0.52, bar.z, bar.w - 0.08, 1.04, bar.d - 0.1);
      batch.box('#f4e7cf', bar.x, 1.07, bar.z, bar.w, 0.08, bar.d);
      addMesh(group, boxGeo, '#b67d3d', bar.x - 0.12, 1.38, bar.z - 0.5, 0.58, 0.56, 0.92, 0, 0, 0, { roughness: 0.28, metalness: 0.55 });
      addMesh(group, cylGeo, '#d7a252', bar.x + 0.12, 1.48, bar.z - 0.5, 0.14, 0.26, 0.14, 0, 0, 0, { roughness: 0.25, metalness: 0.6 });
      addMesh(group, sphereGeo, '#f4efe2', bar.x, 1.24, bar.z + 1.1, 0.42, 0.32, 0.42, 0, 0, 0, { transparent: true, opacity: 0.45 });
      batch.sphere('#d88836', bar.x, 1.16, bar.z + 1.1, 0.24, 0.14, 0.24);
      for (const tbl of [byId.northTable, byId.southTable]) {
        batch.cyl('#294046', tbl.x, 0.38, tbl.z, 0.1, 0.76, 0.1);
        batch.cyl('#f7ecd6', tbl.x, 0.78, tbl.z, 0.88, 0.06, 0.88);
        batch.cyl('#fffdf6', tbl.x + 0.16, 0.86, tbl.z - 0.12, 0.11, 0.1, 0.11);
        for (const s of [-0.56, 0.56]) {
          batch.box('#8a5534', tbl.x, 0.44, tbl.z + s, 0.36, 0.06, 0.36);
          batch.cyl('#294046', tbl.x, 0.22, tbl.z + s, 0.28, 0.44, 0.28);
        }
      }
    } else if (shop.id === 'market') {
      const shelf = byId.oilShelf;
      buildOpenShelf(batch, { x: shelf.x, z: shelf.z, w: shelf.w - 0.08, d: shelf.d - 0.1, h: 2.2, levels: 3, faceAxis: 'x', faceSign: -1 });
      for (let i = 0; i < 10; i++) {
        const iz = shelf.z - 2.5 + i * 0.55;
        batch.cyl(i % 2 ? '#4d763c' : '#c69334', shelf.x - 0.08, 0.42, iz, 0.18, 0.4, 0.18);
        batch.cyl(i % 3 ? '#b84232' : '#e6c978', shelf.x - 0.08, 1.08, iz, 0.2, 0.34, 0.2);
        batch.sphere(i % 2 ? '#e2963b' : '#6f9c45', shelf.x - 0.08, 1.72, iz, 0.26, 0.24, 0.26);
      }
      const bin = byId.produceBin;
      batch.box('#98663f', bin.x, 0.38, bin.z, bin.w - 0.08, 0.76, bin.d - 0.08);
      for (let i = 0; i < 6; i++) {
        const bx = bin.x - 0.78 + i * 0.31;
        batch.sphere(i % 2 ? '#e4832c' : '#ecc83c', bx, 0.84, bin.z, 0.24, 0.22, 0.24);
      }
      const cheese = byId.cheeseCounter;
      batch.box('#8c5c38', cheese.x, 0.44, cheese.z, cheese.w - 0.08, 0.88, cheese.d - 0.08);
      batch.box('#f2e4c7', cheese.x, 0.9, cheese.z, cheese.w, 0.07, cheese.d);
      batch.cyl('#ebc258', cheese.x - 0.42, 1.02, cheese.z, 0.46, 0.2, 0.46);
      batch.cyl('#d9a443', cheese.x + 0.38, 1.0, cheese.z, 0.38, 0.18, 0.38);
    } else if (shop.id === 'inn') {
      batch.box('#8e3832', midX - 0.2, 0.025, shop.z, 2.2, 0.02, 4.6);
      batch.box('#e4bc72', midX - 0.2, 0.028, shop.z, 1.9, 0.02, 4.2);
      batch.box('#983d36', midX - 0.2, 0.031, shop.z, 1.65, 0.02, 3.85);

      const rec = byId.reception;
      batch.box('#623c26', rec.x, 0.54, rec.z, rec.w - 0.08, 1.08, rec.d - 0.1);
      batch.box('#e9d3ad', rec.x, 1.1, rec.z, rec.w, 0.08, rec.d);
      addMesh(group, sphereGeo, '#e2b64e', rec.x - 0.18, 1.18, rec.z - 0.4, 0.14, 0.12, 0.14, 0, 0, 0, { metalness: 0.6, roughness: 0.25 });
      batch.box('#294856', rec.x - 0.14, 1.16, rec.z + 0.35, 0.32, 0.05, 0.44);
      batch.box('#4c2f1f', maxX - 0.44, 1.75, rec.z, 0.14, 1.1, 2.2);

      for (const l of [byId.northLounge, byId.southLounge]) {
        batch.box('#325a54', l.x, 0.34, l.z, l.w - 0.16, 0.44, l.d - 0.16);
        batch.box('#2a4d48', l.x + 0.24, 0.68, l.z, 0.32, 0.52, l.d - 0.18);
        batch.box('#e6c88a', l.x - 0.55, 0.28, l.z, 0.48, 0.36, 0.62);
      }
    } else if (shop.id === 'tailor') {
      const rack = byId.fabricRack;
      buildOpenShelf(batch, { x: rack.x, z: rack.z, w: rack.w - 0.08, d: rack.d - 0.1, h: 2.28, levels: 3, faceAxis: 'x', faceSign: 1 });
      const boltCols = ['#b53b3c', '#2d5372', '#dfa33e', '#f2e5c6', '#3b6d54', '#7f4c76'];
      for (let row = 0; row < 3; row++) {
        const by = 0.36 + row * 0.68;
        for (let i = 0; i < 6; i++) {
          const bz = rack.z - 2.35 + i * 0.94;
          batch.cyl(boltCols[(i + row * 2) % boltCols.length], rack.x + 0.1, by, bz, 0.28, 0.74, 0.28, Math.PI * 0.5, 0, 0);
        }
      }
      const cut = byId.cuttingTable;
      batch.box('#8b5c3b', cut.x, 0.44, cut.z, cut.w - 0.08, 0.88, cut.d - 0.08);
      batch.box('#ead8b8', cut.x, 0.9, cut.z, cut.w, 0.06, cut.d);
      batch.box('#b94442', cut.x + 0.1, 0.95, cut.z, 0.95, 0.03, 0.72);
      batch.sphere('#c93c46', cut.x - 0.55, 0.98, cut.z + 0.28, 0.16, 0.14, 0.16);

      const stand = byId.fittingStand;
      batch.cyl('#7c5134', stand.x, 0.12, stand.z, 0.95, 0.24, 0.95);
      batch.cyl('#3f3028', stand.x, 0.56, stand.z, 0.07, 0.72, 0.07);
      batch.sphere('#ece0c4', stand.x, 1.15, stand.z, 0.36, 0.56, 0.28);
      batch.box('#d79e4a', stand.x + 0.04, 1.15, stand.z, 0.38, 0.08, 0.3);
      batch.sphere('#5b3f2b', stand.x, 1.54, stand.z, 0.12, 0.16, 0.12);
    } else if (shop.id === 'tea') {
      const bar = byId.teaBar;
      batch.box('#5b3d2b', bar.x, 0.46, bar.z, bar.w - 0.08, 0.92, bar.d - 0.1);
      buildOpenShelf(batch, { x: bar.x + 0.18, z: bar.z, w: 0.44, d: bar.d - 0.4, h: 2.25, levels: 3, faceAxis: 'x', faceSign: -1, wood: '#5b3d2b' });
      for (let i = 0; i < 8; i++) {
        const tz = bar.z - 1.9 + i * 0.54;
        batch.sphere(i % 2 ? '#8db49e' : '#b86844', bar.x + 0.12, 1.08, tz, 0.24, 0.18, 0.24);
        batch.sphere(i % 3 ? '#d8b46a' : '#8db49e', bar.x + 0.12, 1.72, tz, 0.22, 0.18, 0.22);
      }
      for (const tbl of [byId.northTeaTable, byId.southTeaTable]) {
        batch.box('#6d472e', tbl.x, 0.24, tbl.z, tbl.w - 0.12, 0.44, tbl.d - 0.12);
        batch.box('#456a52', tbl.x, 0.49, tbl.z, 0.52, 0.04, 0.42);
        batch.sphere('#94bca4', tbl.x, 0.58, tbl.z, 0.18, 0.14, 0.18);
        for (const dz of [-0.56, 0.56]) {
          batch.cyl('#c99352', tbl.x, 0.08, tbl.z + dz, 0.42, 0.14, 0.42);
        }
      }
    } else if (shop.id === 'pottery') {
      const kiln = byId.kiln;
      batch.box('#a8593c', kiln.x, 0.72, kiln.z, kiln.w - 0.08, 1.44, kiln.d - 0.1);
      batch.sphere('#b96747', kiln.x, 1.52, kiln.z, kiln.w - 0.1, 0.9, kiln.d - 0.2);
      const glow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.46, 0.68)), emberMat);
      glow.position.set(kiln.x - kiln.w * 0.44, 0.88, kiln.z);
      group.add(glow);

      const rack = byId.northRack;
      buildOpenShelf(batch, { x: rack.x, z: rack.z, w: rack.w - 0.08, d: rack.d - 0.06, h: 1.78, levels: 3, faceAxis: 'z', faceSign: 1 });
      for (let i = 0; i < 6; i++) {
        const px = rack.x - 0.95 + i * 0.38;
        const col = i % 3 === 0 ? '#2f659c' : i % 2 ? '#c96c45' : '#e8d7b6';
        batch.cyl(col, px, 0.42, rack.z + 0.06, 0.22, 0.38, 0.22);
        batch.sphere(col, px, 0.96, rack.z + 0.06, 0.26, 0.32, 0.26);
        batch.cyl(col, px, 1.48, rack.z + 0.06, 0.2, 0.34, 0.2);
      }

      const wheel = byId.wheelBench;
      batch.box('#85583a', wheel.x, 0.38, wheel.z, wheel.w - 0.08, 0.76, wheel.d - 0.08);
      batch.cyl('#7d8286', wheel.x - 0.38, 0.8, wheel.z, 0.46, 0.08, 0.46);
      batch.cyl('#b96c48', wheel.x - 0.38, 0.98, wheel.z, 0.22, 0.3, 0.22);
      batch.box('#c69a74', wheel.x + 0.45, 0.88, wheel.z, 0.38, 0.22, 0.34);
    }

    const matX = shop.frontX - dir * 0.65;
    batch.box(shop.accentColor, matX, 0.022, shop.doorZ, 0.62, 0.02, 1.42);
  }

  // Build all 9 walk-in shops with open doorways, glazed display windows, interiors & cutaway roofs.
  const shopCutaways = new Map();

  function buildWalkInShop(shop) {
    const shopRoot = new THREE.Group();
    shopRoot.name = `shop-${shop.id}`;
    worldGroup.add(shopRoot);

    const groundGroup = new THREE.Group();
    groundGroup.name = `shop-ground-${shop.id}`;
    shopRoot.add(groundGroup);

    const upperGroup = new THREE.Group();
    upperGroup.name = `shop-upper-${shop.id}`;
    shopRoot.add(upperGroup);

    const gBatch = createGroupBatcher(groundGroup);
    const uBatch = createGroupBatcher(upperGroup);

    const { minX, maxX } = getShopBounds(shop);
    const centerX = (minX + maxX) * 0.5;
    const h = shop.groundH;
    const dir = shop.faceDir;
    const trimColor = '#f7ebd2';

    const floorTex = floorTextures[shop.floorStyle] || floorTextures.terracotta;
    const floorMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(shop.depth - 0.12, 0.04, shop.width - 0.12)),
      stdMat('#ffffff', { map: floorTex, roughness: 0.85 }),
    );
    floorMesh.position.set(centerX, 0.015, shop.z);
    floorMesh.receiveShadow = true;
    groundGroup.add(floorMesh);

    gBatch.box('#e7d6b8', shop.frontX, 0.03, shop.doorZ, WALL_THICKNESS + 0.18, 0.06, shop.doorWidth + 0.24);

    for (const seg of getShopWallSegments(shop)) {
      if (seg.role === 'frontNorth' || seg.role === 'frontSouth') {
        const winSpan = Math.max(0.4, seg.d - 0.68);
        const pierD = (seg.d - winSpan) * 0.5;

        gBatch.box(shop.wallColor, seg.x, 0.36, seg.z, seg.w, 0.72, seg.d);
        gBatch.box(shop.wallColor, seg.x, 2.48 + (h - 2.48) * 0.5, seg.z, seg.w, h - 2.48, seg.d);
        gBatch.box(shop.wallColor, seg.x, 1.6, seg.z - seg.d * 0.5 + pierD * 0.5, seg.w, 1.76, pierD);
        gBatch.box(shop.wallColor, seg.x, 1.6, seg.z + seg.d * 0.5 - pierD * 0.5, seg.w, 1.76, pierD);

        gBatch.box(trimColor, shop.frontX + dir * 0.06, 0.74, seg.z, 0.28, 0.1, winSpan + 0.16);
        gBatch.box(shop.accentColor, shop.frontX + dir * 0.02, 2.48, seg.z, 0.24, 0.12, winSpan + 0.16);
        const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.68, winSpan)), clearGlassMat);
        glass.position.set(seg.x, 1.6, seg.z);
        groundGroup.add(glass);
        gBatch.box(trimColor, shop.frontX + dir * 0.02, 1.6, seg.z, 0.08, 1.68, 0.06);
      } else {
        gBatch.box(shop.wallColor, seg.x, h * 0.5, seg.z, seg.w, h, seg.d);
        if (seg.role === 'back') {
          gBatch.box(shop.interiorWall, seg.x + dir * (seg.w * 0.5 + 0.015), h * 0.48, seg.z, 0.03, h - 0.16, seg.d - 0.55);
        } else {
          const innerSign = seg.role === 'sideNorth' ? 1 : -1;
          gBatch.box(shop.interiorWall, seg.x, h * 0.48, seg.z + innerSign * (seg.d * 0.5 + 0.015), seg.w - 0.55, h - 0.16, 0.03);
        }
      }
    }

    const doorHeadH = 2.48;
    const frontWallX = dir > 0 ? maxX - WALL_THICKNESS * 0.5 : minX + WALL_THICKNESS * 0.5;
    gBatch.box(shop.wallColor, frontWallX, doorHeadH + (h - doorHeadH) * 0.5, shop.doorZ, WALL_THICKNESS, h - doorHeadH, shop.doorWidth + 0.04);
    for (const s of [-1, 1]) {
      const jz = shop.doorZ + s * (shop.doorWidth * 0.5 + 0.07);
      gBatch.box(shop.accentColor, shop.frontX + dir * 0.06, doorHeadH * 0.5, jz, 0.22, doorHeadH, 0.16);
      gBatch.box('#6c432d', shop.frontX - dir * 0.52, 1.12, shop.doorZ + s * (shop.doorWidth * 0.5 - 0.06), 0.74, 2.24, 0.07);
    }
    gBatch.box(trimColor, shop.frontX + dir * 0.09, doorHeadH + 0.08, shop.doorZ, 0.28, 0.18, shop.doorWidth + 0.44);
    const trans = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.26, shop.doorWidth - 0.24)), lanternMat);
    trans.position.set(shop.frontX + dir * 0.04, doorHeadH + 0.32, shop.doorZ);
    groundGroup.add(trans);

    if (shop.awningColor) {
      const stripes = Math.max(8, Math.round(shop.width * 1.8));
      const sw = (shop.width - 0.4) / stripes;
      for (let s = 0; s < stripes; s++) {
        const sz = shop.z - (shop.width - 0.4) * 0.5 + (s + 0.5) * sw;
        const col = s % 2 === 0 ? shop.awningColor : '#fff2d2';
        uBatch.box(col, shop.frontX + dir * 0.74, 2.9, sz, 1.4, 0.08, sw + 0.01, 0, 0, -dir * 0.24);
        uBatch.box(col, shop.frontX + dir * 1.38, 2.66, sz, 0.06, 0.18, sw + 0.01);
      }
    }

    const rotY = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    const signW = Math.min(3.85, shop.width * 0.56);
    const signTextures = {
      zh: createEnamelSignTexture({
        title: shop.sign.zh.title,
        subtitle: shop.sign.zh.sub,
        motif: shop.motif,
        bg: shop.sign.bg,
        ink: shop.sign.ink,
        accent: shop.sign.accent,
      }),
      en: createEnamelSignTexture({
        title: shop.sign.en.title,
        subtitle: shop.sign.en.sub,
        motif: shop.motif,
        bg: shop.sign.bg,
        ink: shop.sign.ink,
        accent: shop.sign.accent,
      }),
    };
    addBilingualSign(groundGroup, shop.frontX + dir * 0.26, h + 0.02, shop.z, rotY, signW, 1.04, signTextures);

    // Mount civico house plaque cleanly on the solid masonry south corner pier (never over glass).
    if (shop.civico) {
      addStaticSign(
        groundGroup,
        shop.frontX + dir * 0.06,
        2.12,
        shop.z + shop.width * 0.5 - 0.26,
        rotY,
        0.38,
        0.31,
        createCivicoTexture(shop.civico),
      );
    }

    populateShopInterior(groundGroup, gBatch, shop);
    buildUpperStories(upperGroup, uBatch, shop, shop.gallery ? signTextures : null);

    gBatch.flush();
    uBatch.flush();

    shopCutaways.set(shop.id, { shop, upperGroup, openBlend: 0 });
  }

  for (const shop of SHOPS) buildWalkInShop(shop);

  // 4. DEDICATED RESIDENCES (West 10 Gino's Home & East 15 Ada's Home)
  function buildResidence(home) {
    const resGroup = new THREE.Group();
    resGroup.name = `residence-${home.id}`;
    worldGroup.add(resGroup);
    const rBatch = createGroupBatcher(resGroup);

    const { frontX, faceDir, z, width, depth, groundH, wallColor, accentColor, bays, civico } = home;
    const centerX = frontX - faceDir * (depth * 0.5);
    const trimColor = '#f7ebd2';

    rBatch.box(wallColor, centerX, groundH * 0.5, z, depth, groundH, width);
    rBatch.box('#dfd0b6', frontX + faceDir * 0.06, 0.24, z, 0.16, 0.48, width + 0.08);
    for (const s of [-1, 1]) {
      for (let q = 0; q < 5; q++) {
        rBatch.box(
          '#efe0c3',
          frontX + faceDir * 0.06,
          0.66 + q * 0.52,
          z + s * (width * 0.5 - 0.14),
          0.14,
          0.32,
          q % 2 ? 0.32 : 0.22,
        );
      }
    }

    const baySpan = width / bays;
    for (let i = 0; i < bays; i++) {
      const bz = z - width * 0.5 + (i + 0.5) * baySpan;
      const isDoor = i === 0;
      rBatch.box(trimColor, frontX + faceDir * 0.07, 1.32, bz, 0.2, 2.48, baySpan * 0.64);
      if (isDoor) {
        rBatch.box('#69412b', frontX + faceDir * 0.13, 1.18, bz, 0.12, 2.22, baySpan * 0.46);
        rBatch.box('#dfd0b6', frontX + faceDir * 0.28, 0.08, bz, 0.48, 0.16, baySpan * 0.68);
        const trans = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.32, baySpan * 0.42)), lanternMat);
        trans.position.set(frontX + faceDir * 0.16, 2.1, bz);
        resGroup.add(trans);
        rBatch.sphere('#e7bc62', frontX + faceDir * 0.22, 1.36, bz, 0.1, 0.1, 0.1);
        rBatch.cyl('#be6440', frontX + faceDir * 0.34, 0.22, bz + baySpan * 0.36, 0.32, 0.36, 0.32);
        rBatch.sphere('#4c7a40', frontX + faceDir * 0.34, 0.54, bz + baySpan * 0.36, 0.44, 0.42, 0.44);
      } else {
        const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.56, baySpan * 0.48)), windowMat);
        pane.position.set(frontX + faceDir * 0.14, 1.52, bz);
        resGroup.add(pane);
        rBatch.box(trimColor, frontX + faceDir * 0.18, 1.52, bz, 0.06, 1.56, 0.055);
        rBatch.box(trimColor, frontX + faceDir * 0.2, 0.72, bz, 0.28, 0.12, baySpan * 0.58);
        for (const s of [-1, 1]) {
          rBatch.box(accentColor, frontX + faceDir * 0.17, 1.52, bz + s * 0.62, 0.08, 1.54, 0.3, 0, -faceDir * s * 0.34, 0);
        }
      }
    }

    if (civico) {
      const rotY = faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      addStaticSign(
        resGroup,
        frontX + faceDir * 0.2,
        2.44,
        z + width * 0.36,
        rotY,
        0.44,
        0.36,
        createCivicoTexture(civico),
      );
    }

    buildUpperStories(resGroup, rBatch, home);
    rBatch.flush();
  }

  for (const home of RESIDENCES) buildResidence(home);

  // Bell Tower / Campanile landmark anchoring the northern clocktower square (z = -28.8).
  {
    const tx = -12.6;
    const tz = -28.8;
    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 13.5, 4.2)), stdMat('#e4c89b', { roughness: 0.88 }));
    tower.position.set(tx, 6.75, tz);
    tower.castShadow = true;
    tower.receiveShadow = true;
    worldGroup.add(tower);
    slab('#f6ead2', tx, 10.6, tz, 4.5, 0.28, 4.5);
    slab('#273d47', tx + 2.12, 8.8, tz, 0.08, 1.35, 1.35);
    blob('#fff6dc', tx + 2.16, 8.8, tz, 0.14, 1.15, 1.15);
    const spire = new THREE.Mesh(coneGeo, stdMat('#b45235', { roughness: 0.8 }));
    spire.scale.set(5.4, 3.6, 5.4);
    spire.position.set(tx, 15.2, tz);
    spire.rotation.y = Math.PI * 0.25;
    spire.castShadow = true;
    worldGroup.add(spire);
  }

  // Pottery Alley entrance terracotta jars framing the walk to Pottery Studio (clear of alley [10.6,-8]).
  for (const [px, pz, s] of [
    [11.35, -10.25, 0.48],
    [11.65, -9.8, 0.36],
    [11.1, -5.85, 0.44],
  ]) {
    rod('#be613d', px, s * 0.65, pz, s, s * 1.25, s);
    rod('#a54b2d', px, s * 1.28, pz, s * 0.64, s * 0.16, s * 0.64);
  }

  // 5. SIGNATURE OUTDOOR STREET PROPS (clear of all doorways and walk paths)
  // Bakery outdoor bread rack tucked neatly beside the north display window (clear of doorway z=-5.8).
  {
    slab('#8b5435', -10.24, 0.68, -2.55, 0.46, 0.09, 1.45);
    slab('#8b5435', -10.24, 1.1, -2.55, 0.4, 0.08, 1.35);
    for (let k = 0; k < 4; k++) {
      blob('#e8a347', -10.2, 0.8, -3.0 + k * 0.3, 0.26, 0.15, 0.2);
      blob('#d88937', -10.2, 1.2, -2.92 + k * 0.28, 0.23, 0.14, 0.18);
    }
    // Compact outdoor starter oven tucked cleanly beside bakery south window (z = -8.1, clear of door [-9.69,-8.89]).
    slab('#c87653', -10.16, 0.44, -7.85, 0.72, 0.88, 0.72);
    blob('#b85d3c', -10.16, 0.96, -7.85, 0.74, 0.56, 0.74);
    rod('#7c402c', -10.16, 1.42, -7.85, 0.14, 0.62, 0.14);
    const ember = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.22, 0.28)), emberMat);
    ember.position.set(-9.8, 0.8, -7.85);
    worldGroup.add(ember);
  }

  // Used Bookstall outdoor tiered bookcases flanking the open doorway (z = -14.4 and -19.5).
  {
    for (const bz of [-14.4, -19.6]) {
      slab('#7d4d31', -10.22, 0.44, bz, 0.56, 0.88, 1.44);
      slab('#98613d', -10.1, 0.9, bz, 0.62, 0.08, 1.5, 0, 0, -0.18);
      for (let b = 0; b < 6; b++) {
        const col = ['#b64538', '#3c6878', '#d7a549', '#527850', '#8d4f6a', '#e8d7b2'][b % 6];
        slab(col, -10.08, 1.04, bz - 0.54 + b * 0.21, 0.2, 0.24, 0.13, 0, 0.06 * ((b % 3) - 1), 0);
      }
    }
    // Bell-tower stone bench beside bench [-9.2, -12.26].
    slab('#dfd0b6', -9.95, 0.28, -12.3, 0.62, 0.12, 2.1);
    slab('#bfa98a', -9.95, 0.14, -13.1, 0.52, 0.28, 0.18);
    slab('#bfa98a', -9.95, 0.14, -11.5, 0.52, 0.28, 0.18);
  }

  // Hero Flower Cart (花车) at [7.32, -13.55] — landmark beside flower [8.13,-12.64] and petals [6.5,-12.7].
  {
    const cx = 7.32;
    const cz = -13.55;
    slab('#8d5836', cx, 0.56, cz, 1.02, 0.22, 1.68);
    slab('#a66c44', cx, 0.74, cz, 1.08, 0.12, 1.74);
    slab('#78482b', cx, 0.56, cz + 1.12, 0.08, 0.08, 0.68);
    for (const sx of [-0.56, 0.56]) {
      const wheel = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.32, 0.045, 8, 18)),
        stdMat('#6c4227', { roughness: 0.8 }),
      );
      wheel.rotation.y = Math.PI * 0.5;
      wheel.position.set(cx + sx, 0.34, cz - 0.12);
      wheel.castShadow = true;
      worldGroup.add(wheel);
      rod('#6c4227', cx + sx, 0.34, cz - 0.12, 0.05, 0.62, 0.05);
      rod('#6c4227', cx + sx, 0.34, cz - 0.12, 0.05, 0.62, 0.05, Math.PI * 0.5, 0, 0);
    }
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.74, 0.74]) {
        rod('#7b4c2f', cx + sx, 1.38, cz + sz, 0.055, 1.48, 0.055);
      }
    }
    for (let s = 0; s < 6; s++) {
      const sz = cz - 0.72 + s * 0.288;
      const col = s % 2 ? '#fff4d6' : '#587846';
      slab(col, cx - 0.28, 2.16, sz, 0.66, 0.07, 0.29, 0, 0, 0.24);
      slab(col, cx + 0.28, 2.16, sz, 0.66, 0.07, 0.29, 0, 0, -0.24);
    }
    const flowerPalette = ['#e85b6d', '#f5c749', '#f6a8bd', '#a078d4', '#fff2cc', '#e87842'];
    for (let i = 0; i < 6; i++) {
      const fx = cx + (i % 2 ? 0.24 : -0.24);
      const fz = cz - 0.5 + Math.floor(i / 2) * 0.48;
      rod('#9d7b5e', fx, 0.88, fz, 0.26, 0.28, 0.26);
      blob('#49763c', fx, 1.05, fz, 0.34, 0.24, 0.34);
      for (let p = 0; p < 4; p++) {
        blob(
          flowerPalette[(i + p) % flowerPalette.length],
          fx + Math.cos(p * 1.6) * 0.1,
          1.16 + (p % 2) * 0.06,
          fz + Math.sin(p * 1.6) * 0.1,
          0.16,
          0.15,
          0.16,
        );
      }
    }
  }

  // Café outdoor bistro tables flanking the café doorway (clear of doorway z=5.2 and steps [-8.52,2.95]).
  for (const tz of [1.2, 8.2]) {
    rod('#2b4046', -9.4, 0.38, tz, 0.07, 0.76, 0.07);
    rod('#f4e8ce', -9.4, 0.77, tz, 0.76, 0.06, 0.76);
    for (const dz of [-0.6, 0.6]) {
      slab('#8d5b3b', -9.4, 0.44, tz + dz, 0.38, 0.06, 0.38);
      rod('#2b4046', -9.4, 0.22, tz + dz, 0.3, 0.44, 0.3);
    }
  }

  // Vintage riverside streetlamps along both promenades.
  const lampSpots = [
    [-5.55, -14.0],
    [-5.55, -2.1],
    [-6.1, 10.2],
    [-6.1, 18.8],
    [5.45, -14.5],
    [5.45, -2.2],
    [5.55, 8.8],
    [5.8, 18.2],
  ];
  for (const [lx, lz] of lampSpots) {
    rod('#24393f', lx, 1.55, lz, 0.085, 3.1, 0.085);
    rod('#2e474e', lx, 0.24, lz, 0.24, 0.48, 0.24);
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), lanternMat);
    bulb.position.set(lx, 3.22, lz);
    worldGroup.add(bulb);
    const cap = new THREE.Mesh(coneGeo, stdMat('#24393f', { roughness: 0.6, metalness: 0.3 }));
    cap.scale.set(0.38, 0.2, 0.38);
    cap.position.set(lx, 3.42, lz);
    worldGroup.add(cap);
  }

  // 6. TREES & HILLSIDE SKYLINE (with camera-occlusion canopy ducking)
  const treeList = [];
  function addTree(x, z, scale = 1.0, kind = 'sycamore') {
    const startBall = batches.get(sphereGeo)?.length ?? 0;
    const startRod = batches.get(cylGeo)?.length ?? 0;

    if (kind === 'cypress') {
      rod('#6a452d', x, 0.9 * scale, z, 0.2 * scale, 1.8 * scale, 0.2 * scale);
      for (let i = 0; i < 6; i++) {
        const y = 1.6 + i * 0.68;
        const r = (1.15 - i * 0.14) * scale;
        blob(i % 2 ? '#345e3d' : '#426e44', x, y * scale, z, r, 1.05 * scale, r);
      }
    } else {
      rod('#7c4e31', x, 1.15 * scale, z, 0.24 * scale, 2.3 * scale, 0.24 * scale, 0, 0, -0.06);
      for (let a = 0; a < 7; a++) {
        const u = Math.sin(a * 2.35);
        const v = Math.cos(a * 2.35);
        rod(
          '#7c4e31',
          x + u * 0.38 * scale,
          2.22 * scale,
          z + v * 0.38 * scale,
          0.11 * scale,
          1.45 * scale,
          0.11 * scale,
          v * 0.58,
          0,
          -u * 0.58,
        );
        for (let j = 0; j < 4; j++) {
          const hNorm = rand();
          const rad = (0.45 + rand() * 0.78) * scale;
          blob(
            ['#3d7244', '#558943', '#6f9c45', '#88aa4d'][Math.floor(hNorm * 4)],
            x + u * rad,
            (2.85 + hNorm * 0.95) * scale,
            z + v * rad,
            (1.0 + rand() * 0.45) * scale,
            (0.84 + rand() * 0.52) * scale,
            (1.0 + rand() * 0.45) * scale,
          );
        }
      }
    }

    treeList.push({
      x,
      z,
      scale: 1,
      startBall,
      endBall: batches.get(sphereGeo)?.length ?? startBall,
      startRod,
      endRod: batches.get(cylGeo)?.length ?? startRod,
    });
  }

  addTree(-5.75, 7.85, 1.08, 'sycamore');
  addTree(-5.9, -13.1, 0.92, 'sycamore');
  addTree(-6.2, -25.4, 1.0, 'sycamore');
  addTree(-6.0, 14.2, 0.95, 'sycamore');
  addTree(5.85, -19.8, 0.94, 'sycamore');
  addTree(6.2, 10.6, 1.02, 'sycamore');


  // Flush static outdoor instanced batches into WebGL.
  let foliageMesh = null;
  let branchMesh = null;
  for (const [geo, instances] of batches.entries()) {
    const mat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0.03 }));
    const mesh = new THREE.InstancedMesh(geo, mat, instances.length);
    for (let i = 0; i < instances.length; i++) {
      mesh.setMatrixAt(i, instances[i][1]);
      mesh.setColorAt(i, instances[i][0]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
    if (geo === sphereGeo) foliageMesh = mesh;
    if (geo === cylGeo) branchMesh = mesh;
  }

  const tmpMatrix = new THREE.Matrix4();
  let forcedCutawayShopId = null;

  function setLanguage(lang) {
    const next = lang === 'en' ? 'en' : 'zh';
    if (next === currentLang) return;
    currentLang = next;
    for (const item of bilingualSigns) {
      item.mat.map = item.textures[currentLang] || item.textures.zh;
      item.mat.needsUpdate = true;
    }
  }

  function setForcedCutaway(shopId) {
    forcedCutawayShopId = shopId ?? null;
  }

  function getActiveCutaways() {
    const open = [];
    for (const [id, entry] of shopCutaways.entries()) {
      if (!entry.upperGroup.visible) open.push(id);
    }
    return open;
  }

  function update(elapsed, timeMinutes, focusTarget, cameraAzimuth, selectedTarget = null) {
    const duskFactor = THREE.MathUtils.smoothstep(timeMinutes, 16 * 60 + 30, 19 * 60 + 30);
    const dawnFactor = 1 - THREE.MathUtils.smoothstep(timeMinutes, 7 * 60, 8 * 60 + 30);
    const glow = Math.max(duskFactor, dawnFactor * 0.45);
    windowMat.emissiveIntensity = 0.1 + glow * 0.72;
    lanternMat.emissiveIntensity = 0.48 + glow * 1.35;
    emberMat.emissiveIntensity = 1.05 + 0.25 * Math.sin(elapsed * 6.5) + glow * 0.5;

    // Automatic roof & upper-story cutaway when following or inspecting a resident inside a shop.
    const activeIds = new Set();
    if (forcedCutawayShopId) activeIds.add(forcedCutawayShopId);
    if (focusTarget) {
      const s = getShopAt(focusTarget.x, focusTarget.z, 1.8);
      if (s) activeIds.add(s.id);
    }
    if (selectedTarget) {
      const s = getShopAt(selectedTarget.x, selectedTarget.z, 0.5);
      if (s) activeIds.add(s.id);
    }
    for (const [id, entry] of shopCutaways.entries()) {
      const wantOpen = activeIds.has(id);
      entry.upperGroup.visible = !wantOpen;
    }

    // Duck foreground tree canopies when obstructing close focus targets.
    for (const tree of treeList) {
      let desiredScale = 1;
      if (focusTarget) {
        const dx = tree.x - focusTarget.x;
        const dz = tree.z - focusTarget.z;
        const side = dx * Math.cos(cameraAzimuth) - dz * Math.sin(cameraAzimuth);
        const along = dx * Math.sin(cameraAzimuth) + dz * Math.cos(cameraAzimuth);
        const occlude =
          (1 - THREE.MathUtils.smoothstep(Math.abs(side), 1.0, 2.3)) *
          THREE.MathUtils.smoothstep(along, 0.2, 1.4) *
          (1 - THREE.MathUtils.smoothstep(along, 4.2, 6.2));
        desiredScale = 1 - 0.72 * occlude;
      }
      if (Math.abs(tree.scale - desiredScale) < 0.008) continue;
      tree.scale = desiredScale;

      const pairs = [
        [foliageMesh, sphereGeo, tree.startBall, tree.endBall],
        [branchMesh, cylGeo, tree.startRod, tree.endRod],
      ];
      for (const [mesh, geo, lo, hi] of pairs) {
        if (!mesh || lo >= hi) continue;
        const list = batches.get(geo);
        for (let i = lo; i < hi; i++) {
          tmpMatrix.copy(list[i][1]);
          const e = tmpMatrix.elements;
          for (const idx of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[idx] *= desiredScale;
          e[12] = tree.x + (e[12] - tree.x) * desiredScale;
          e[13] *= desiredScale;
          e[14] = tree.z + (e[14] - tree.z) * desiredScale;
          mesh.setMatrixAt(i, tmpMatrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }

  function dispose() {
    releaseStreet();
    scene.remove(worldGroup);
    for (const geo of disposables.geometries) geo.dispose();
    for (const mat of disposables.materials) mat.dispose();
    for (const tex of disposables.textures) tex.dispose();
  }

  return {
    update,
    setLanguage,
    getLanguage: () => currentLang,
    setForcedCutaway,
    getActiveCutaways,
    dispose,
  };
}
