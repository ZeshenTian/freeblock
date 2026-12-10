import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, Group, InstancedMesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  Object3D, PlaneGeometry, SphereGeometry, Vector2,
} from 'three';
import mercer from './mercer/assets/street-slots.json' with { type: 'json' };
import { createTownTextures, createWindowMaterial } from './town-textures.js';
import { TOWN_THEMES } from './town-themes.js';
import { GRID_DIRECTIONS, GRID_TILE_SIZE, isRoadTile, ROOM_SLOT_IDS, townRandom, validateAndRepairBlueprint } from './world-blueprint.js';

const TILE = GRID_TILE_SIZE;
const ROAD = 8;
const ROAD_Y = -0.16;
const HALF_PI = Math.PI / 2;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const SEMANTICS = ['convenience_store', 'bank_lobby', 'afterglow_bar'];
const SHOP_DIMENSIONS = [[8, 7, 3.4], [11, 9.5, 5.2], [8.5, 9, 3.5]];
const LANDMARKS = { ny_neon_dusk: 'overpass', tokyo_shibuya_rain: 'scramble_jumbo',
  sunlit_coastal: 'coastal_pier', neon_chinatown: 'chinatown_arch' };
const cellId = (x, z) => `${x},${z}`;
const worldCoordinate = (index, size) => (index - (size - 1) / 2) * TILE;

const box = (x, y, z, w, h, d, extra) => ({
  minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2,
  minZ: z - d / 2, maxZ: z + d / 2, ...extra,
});
const position = (x, y, z) => ({ x, y, z });
const roadWidth = tile => tile?.roadWidth ?? ROAD;

function palmFrond() {
  const vertices = [];
  const indices = [];
  for (let step = 0; step <= 18; step++) {
    const t = step / 18;
    const arch = Math.sin(t * Math.PI) * 0.28 - t * t * 0.34;
    const width = (step % 2 ? 0.72 : 1) * Math.sin(t * Math.PI) ** 0.72 * 0.15 + 0.002;
    vertices.push(-width, arch - width * 0.35, t, 0, arch, t, width, arch - width * 0.35, t);
    if (step) {
      const i = step * 3;
      indices.push(i - 3, i - 2, i, i, i - 2, i + 1, i - 2, i - 1, i + 1, i + 1, i - 1, i + 2);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function buildRoadGraph(tiles, random, surfaceY = ROAD_Y) {
  const roads = tiles.filter(tile => isRoadTile(tile.type));
  const nodeByCell = new Map(roads.map(tile => [cellId(tile.gridX, tile.gridZ), tile]));
  const edges = [];
  const nodes = roads.map(tile => {
    const neighbors = GRID_DIRECTIONS.flatMap(([dx, dz]) => {
      const near = nodeByCell.get(cellId(tile.gridX + dx, tile.gridZ + dz));
      return near ? [near.id] : [];
    });
    const node = { id: tile.id, x: tile.x, z: tile.z, neighbors, width: roadWidth(tile) };
    if (neighbors.length >= 3) {
      node.signalOffset = Math.round(random() * 800) / 100;
      node.signalPhase = node.signalOffset >= 4 ? 'east_west' : 'north_south';
    }
    for (const to of neighbors) {
      if (node.id < to) edges.push({ from: node.id, to, length: TILE });
    }
    return node;
  });
  return { nodes, edges, tileSize: TILE, surfaceY };
}

function tileMaterial(material, width, height) {
  material.customProgramCacheKey = () => `town-metric-uv-${width}-${height}`;
  material.onBeforeCompile = shader => {
    shader.uniforms.townTextureMeters = { value: new Vector2(width, height) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      uniform vec2 townTextureMeters;
    `).replace('#include <uv_vertex>', `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 dimensions = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec3 faces = abs(normal);
        vec2 meters = faces.y > 0.55 ? dimensions.xz : vec2(faces.x > 0.55 ? dimensions.z : dimensions.x, dimensions.y);
        vec2 repetitions = max(vec2(1.0), meters / townTextureMeters);
        #ifdef USE_MAP
          vMapUv *= repetitions;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv *= repetitions;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv *= repetitions;
        #endif
        #ifdef USE_BUMPMAP
          vBumpMapUv *= repetitions;
        #endif
        #ifdef USE_CLEARCOAT_ROUGHNESSMAP
          vClearcoatRoughnessMapUv *= repetitions;
        #endif
      #endif
    `);
  };
  return material;
}

function oceanMaterial(normalMap) {
  const side = { value: new Vector2(0, 1) };
  const shoreline = { value: 0 };
  const material = new MeshStandardMaterial({
    color: 0x62bac3, roughness: 0.26, metalness: 0.19, normalMap, normalScale: new Vector2(0.72, 0.89),
  });
  material.userData.setCoast = (east, boundary) => {
    side.value.set(Number(east), Number(!east));
    shoreline.value = boundary;
  };
  material.customProgramCacheKey = () => 'town-sea-surface-v1';
  material.onBeforeCompile = shader => {
    shader.uniforms.coastAxis = side;
    shader.uniforms.coastBoundary = shoreline;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `
      #include <common>
      varying vec2 oceanWorld;
    `).replace('#include <project_vertex>', `
      #include <project_vertex>
      vec4 shorePoint = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        shorePoint = instanceMatrix * shorePoint;
      #endif
      oceanWorld = (modelMatrix * shorePoint).xz;
      #ifdef USE_NORMALMAP
        vNormalMapUv = oceanWorld * 0.09;
      #endif
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec2 oceanWorld;
      uniform vec2 coastAxis;
      uniform float coastBoundary;
    `).replace('#include <map_fragment>', `
      #include <map_fragment>
      float metersOffshore = dot(oceanWorld, coastAxis) - coastBoundary;
      float depth = smoothstep(2.0, 36.0, metersOffshore);
      float front = oceanWorld.x * 0.79 + oceanWorld.y * 1.25;
      float wave = sin(front * 2.4 + sin(oceanWorld.x * 0.35)) * 0.05 + sin(front * 0.65) * 0.033;
      diffuseColor.rgb *= mix(vec3(0.62, 1.13, 0.91), vec3(0.32, 0.69, 0.90), depth) + wave;
    `);
  };
  return material;
}

function createBatches(root, theme, textures) {
  const geometries = {
    box: new BoxGeometry(1, 1, 1), plane: new PlaneGeometry(1, 1), sphere: new SphereGeometry(0.5, 9, 7),
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 10), cone: new ConeGeometry(0.5, 1, 12),
    cabin: new CylinderGeometry(0.46, Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4),
    hipRoof: new ConeGeometry(0.707107, 1, 4, 1, false, Math.PI / 4),
    frond: palmFrond(),
  };
  const isCoastal = theme.windowStyle === 'shutters';
  const standard = options => new MeshStandardMaterial({ roughness: 0.87, ...options });
  const basic = options => new MeshBasicMaterial(options);
  const materials = {
    asphalt: tileMaterial(new MeshPhysicalMaterial({ color: theme.road, roughness: theme.roadRoughness?.dry ?? 0.91,
      map: textures.asphalt, roughnessMap: textures.asphaltRoughness, bumpMap: textures.asphaltRoughness,
      bumpScale: 0.018, clearcoatRoughnessMap: textures.wetAsphaltRoughness }), 7, 7),
    pavement: tileMaterial(standard({ color: theme.sidewalk, map: textures.concrete, roughnessMap: textures.concreteRoughness }), 5.4, 5.4),
    facade: tileMaterial(standard({ map: textures.facade, roughnessMap: textures.facadeRoughness }), 4.2, 4.8),
    trim: standard({ color: theme.trim }),
    shutter: standard({ map: textures.shutters, roughnessMap: textures.shutterRoughness }),
    concrete: tileMaterial(standard({ map: textures.concrete, roughnessMap: textures.concreteRoughness }), 5.4, 5.4),
    fixture: standard({ color: theme.furniture }),
    wood: standard({ color: 0xa17856 }),
    deck: standard({ color: 0xb79a79, map: textures.deck, roughnessMap: textures.concreteRoughness }),
    shrub: standard({ color: theme.foliage }),
    leaf: standard({ color: 0xffffff, side: DoubleSide, roughness: 0.91 }),
    paint: standard({ color: 0xffffff, metalness: 0.48, roughness: 0.28 }),
    red: standard({ color: 0x963c43, roughness: 0.7 }),
    crossing: standard({ color: 0xe2dbd2, map: textures.crossing }),
    centerline: standard({ color: isCoastal ? 0xdfb96a : 0xc6a078 }),
    distantGround: standard({ color: 0xffffff, roughness: 0.97 }),
    skyline: tileMaterial(standard({ map: textures.skyline, emissiveMap: textures.skylineLit, emissive: textures.skylineLit ? 0xf2dacc : 0x000000,
      emissiveIntensity: 0.48, roughness: 0.84 }), 11, 14.2),
    contact: basic({ color: 0x352e37, map: textures.contact, transparent: true, opacity: textures.contact ? 0.51 : 0, depthWrite: false }),
    lampPool: basic({ color: theme.neon[1], map: textures.lampPool, transparent: true, opacity: textures.lampPool && !isCoastal ? 0.21 : 0, depthWrite: false }),
    glow: basic({ color: 0xffffff }),
    signal: basic({ color: 0xffffff }),
    unlit_glass: basic({ color: isCoastal ? 0x608797 : 0x455570 }),
    glass: standard({ color: 0x8ac0d9, transparent: true, opacity: 0.23, roughness: 0.19, metalness: 0.2, depthWrite: false }),
    water: standard({ color: 0x238f9e, roughness: 0.33, metalness: 0.24, roughnessMap: textures.wetAsphaltRoughness }),
    ocean: oceanMaterial(textures.oceanNormal),
    foam: basic({ color: 0xd4f4ee, map: textures.foam, opacity: 0.74, transparent: true, depthWrite: false }),
    screen: basic({ color: textures.landmarkScreen ? 0xffffff : 0x86e8da, map: textures.landmarkScreen }),
    knife: basic({ color: textures.knifeSign ? 0xffffff : theme.neon[0], map: textures.knifeSign, side: DoubleSide }),
    arch: basic({ color: textures.arch ? 0xffffff : 0xf8bf64, map: textures.arch }),
    lantern: basic({ color: textures.lantern ? 0xffffff : 0xff5353, map: textures.lantern }),
    ...Object.fromEntries(theme.windows.map((shade, index) => [`window${index}`, createWindowMaterial(textures.roomAtlas, shade, theme.sky, isCoastal)])),
    ...Object.fromEntries(theme.signs.map((_, index) => [`sign${index}`, basic({ color: textures.signs[index] ? 0xffffff : theme.neon[index % theme.neon.length], map: textures.signs[index] ?? null })])),
  };
  const groups = new Map();
  const transform = new Object3D();
  const color = new Color();
  function add(shape, material, x, y, z, w, h, d, yaw = 0, tint, pitch = 0, roll = 0, parent = root) {
    const key = `${parent === root ? '' : parent.name}/${shape}/${material}`;
    if (!groups.has(key)) groups.set(key, { shape, material, instances: [], parent });
    const group = groups.get(key);
    const index = group.instances.length;
    group.instances.push({ x, y, z, w, h, d, yaw, pitch, roll, tint });
    return { group, index };
  }
  function flush() {
    for (const group of groups.values()) {
      const { shape, material, instances, parent } = group;
      // Three r180 uses a uniform-backed instance buffer on WebGL2 for short batches.
      const mesh = new InstancedMesh(geometries[shape], materials[material], Math.max(instances.length, 1001));
      mesh.count = instances.length;
      mesh.name = `Town · ${shape}/${material}`;
      instances.forEach(({ x, y, z, w, h, d, yaw, pitch, roll, tint }, index) => {
        transform.position.set(x, y, z);
        transform.rotation.set(pitch, yaw, roll, 'YXZ');
        transform.scale.set(w, h, d);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
        if (tint !== undefined) mesh.setColorAt(index, color.set(tint));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.receiveShadow = ['asphalt', 'pavement', 'facade', 'concrete', 'deck', 'water', 'ocean'].includes(material);
      mesh.castShadow = ['facade', 'shrub', 'leaf', 'deck', 'paint'].includes(material);
      parent.add(mesh);
      group.mesh = mesh;
    }
    const instanceCount = [...groups.values()].reduce((sum, entry) => sum + entry.instances.length, 0);
    return { drawCalls: groups.size, instanceCount };
  }
  return { add, flush, geometries, materials, dispose() {
    for (const item of Object.values(geometries)) item.dispose();
    for (const item of Object.values(materials)) item.dispose();
    textures.dispose();
  } };
}

function landmarkBatch(root, id, batch) {
  const group = new Group();
  group.name = id;
  group.userData.landmark = id;
  root.add(group);
  return (shape, material, x, y, z, w, h, d, yaw, tint, pitch, roll) =>
    batch(shape, material, x, y, z, w, h, d, yaw, tint, pitch, roll, group);
}

function beam(add, material, a, b, width, tint) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const flat = Math.hypot(dx, dz);
  add('box', material, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
    width, width, Math.hypot(flat, dy), Math.atan2(dx, dz), tint, -Math.atan2(dy, flat));
}

function streetLight(add, theme, x, z, yaw = 0, explicitY = 0) {
  const lantern = theme.lamp === 'lantern';
  const height = lantern ? 4.1 : 5.8;
  const aim = (distance, y) => [x + Math.sin(yaw) * distance, explicitY + y, z + Math.cos(yaw) * distance];
  add('cylinder', 'fixture', ...aim(0, height / 2), 0.15, height, 0.15);
  add('cylinder', 'fixture', ...aim(0, 0.19), 0.36, 0.38, 0.36);
  add('box', 'fixture', ...aim(0.52, height - 0.1), 0.11, 0.11, 1.1, yaw);
  add('box', 'trim', ...aim(1.03, height - 0.14), 0.58, 0.15, 0.47, yaw);
  add(lantern ? 'sphere' : 'box', 'glow', ...aim(1.03, height - 0.255), 0.43, lantern ? 0.34 : 0.08, 0.39, yaw, theme.neon[1]);
  if (theme.windowStyle !== 'shutters') add('plane', 'lampPool', ...aim(0.8, 0.014), 4.3, 5.3, 1, yaw, undefined, -HALF_PI);
}

function bench(add, x, z, yaw, y = 0) {
  const place = (dx, dy, dz) => [x + Math.cos(yaw) * dx + Math.sin(yaw) * dz, y + dy, z - Math.sin(yaw) * dx + Math.cos(yaw) * dz];
  add('box', 'wood', ...place(0, 0.45, 0), 1.9, 0.13, 0.59, yaw);
  add('box', 'wood', ...place(0, 0.8, -0.28), 1.9, 0.34, 0.09, yaw);
  for (const index of [-0.66, 0.66]) add('box', 'fixture', ...place(index, 0.24, 0), 0.11, 0.48, 0.57, yaw);
}

function registerBench(output, add, x, z, yaw, y = 0, id = `bench-${output.interactables.length}`) {
  bench(add, x, z, yaw, y);
  const point = position(x + Math.sin(yaw) * 0.68, y, z + Math.cos(yaw) * 0.68);
  output.interactables.push({ id, type: 'bench', position: point, point, yaw, seat: position(x, y + 0.52, z) });
}

function registerShop(output, slot) {
  const type = { bank_lobby: 'bank_alarm', afterglow_bar: 'bar_music', convenience_store: 'shop_bell' }[slot.semantic] ?? 'shop_bell';
  output.interactables.push({ id: slot.id, slotId: slot.id, type, position: slot.entryPoint, point: slot.entryPoint,
    yaw: slot.yaw, sign: position(slot.x, slot.y + slot.height + 0.32, slot.z) });
}

function tree(add, x, z, theme, random, y = 0) {
  const height = 3.75 + random() * 1.7;
  add('box', 'trim', x, y + 0.08, z, 1.2, 0.16, 1.2);
  if (theme.windowStyle === 'shutters') {
    const bend = random() * 0.52 - 0.16;
    for (let step = 0; step < 7; step++) {
      const fraction = (step + 0.5) / 7;
      const trunkWidth = 0.29 - fraction * 0.111;
      add('cylinder', 'wood', x + bend * fraction ** 2, y + height * fraction, z, trunkWidth, height / 7 + 0.04,
        trunkWidth, 0, step % 2 ? 0xc7a88c : 0x9a7358, 0, -2 * bend * fraction / height);
    }
    for (let index = 0; index < 12; index++) {
      const yaw = index * Math.PI * 2 / 12 + random() * 0.22;
      const upper = index % 3 === 0;
      add('frond', 'leaf', x + bend, y + height, z, 2.05, 1.75, 1.75 + random() * 0.64, yaw,
        index % 2 ? 0x6e984d : 0x527c41, upper ? -0.36 : 0.17);
    }
  } else {
    add('cylinder', 'wood', x, y + height * 0.34, z, 0.24, height * 0.68, 0.24);
    for (let index = 0; index < 7; index++) {
      const yaw = index * Math.PI * 2 / 7;
      const offset = index === 0 ? 0 : 0.42 + random() * 0.65;
      const cx = x + Math.sin(yaw) * offset;
      const cz = z + Math.cos(yaw) * offset;
      const crownY = y + height - (index ? 0.38 + random() * 0.58 : 0);
      beam(add, 'wood', [x, y + height * 0.59, z], [cx, crownY - 0.42, cz], 0.115);
      add('sphere', 'shrub', cx, crownY, cz, 1.6 + random() * 0.53, 1.48, 1.7, yaw,
        index % 2 ? 0xa6bca2 : 0xe3dfc0);
    }
  }
}

function hydrant(add, x, z, y = 0) {
  add('cylinder', 'red', x, y + 0.31, z, 0.28, 0.62, 0.28);
  add('sphere', 'red', x, y + 0.62, z, 0.29, 0.24, 0.29);
  add('box', 'red', x, y + 0.43, z, 0.51, 0.15, 0.15);
}

function roadTile(tile, graphNode, output, batches, theme, nodes, landmarkRoad) {
  const { groundSurfaces, signalMeshes } = output;
  const { add } = batches;
  const { x, z } = tile;
  const width = graphNode.width;
  const center = width / 2;
  const armLength = TILE / 2 - center;
  const roadCenter = Math.abs(ROAD_Y) + 0.35;
  const street = (material, dx, dz, w, d, y, depth) => {
    add('box', material, x + dx, y - depth / 2, z + dz, w, depth, d);
    groundSurfaces.push(box(x + dx, y - depth / 2, z + dz, w, depth, d, { tileId: tile.id, surface: material === 'asphalt' ? 'road' : 'sidewalk' }));
  };
  street('asphalt', 0, 0, width, width, ROAD_Y, roadCenter);
  const neighbors = new Set(graphNode.neighbors);
  const directions = GRID_DIRECTIONS.map(([dx, dz], index) => {
    const neighborId = cellId(tile.gridX + dx, tile.gridZ + dz);
    const continues = neighbors.has(neighborId);
    const axisEnd = neighbors.size === 1 && neighbors.has(cellId(tile.gridX - dx, tile.gridZ - dz));
    const active = continues || axisEnd;
    const offset = center + armLength / 2;
    const armWidth = continues ? Math.min(width, nodes.get(neighborId).width) : width;
    street(active ? 'asphalt' : 'pavement', dx * offset, dz * offset, dx ? armLength : armWidth, dz ? armLength : armWidth,
      active ? ROAD_Y : 0, active ? roadCenter : 0.35);
    if (active && armWidth < width) for (const side of [-1, 1]) {
      const corner = side * (width + armWidth) / 4;
      const margin = (width - armWidth) / 2;
      street('pavement', dx * offset + dz * corner, dz * offset + dx * corner, dx ? armLength : margin,
        dx ? margin : armLength, 0, 0.35);
    }
    return active ? index : -1;
  }).filter(index => index >= 0);
  for (const [sx, sz] of CORNERS) {
    street('pavement', sx * (center + armLength / 2), sz * (center + armLength / 2), armLength, armLength, 0, 0.35);
  }
  const signaled = graphNode.neighbors.length >= 3;
  const crossing = signaled || graphNode === landmarkRoad;
  const curb = width / 2;
  for (const direction of directions) {
    const [dx, dz] = GRID_DIRECTIONS[direction];
    if (crossing) {
      for (let index = -4; index <= 4; index += 1) {
        add('box', 'crossing', x + dx * 5.55 + dz * index * 0.87, ROAD_Y + 0.006, z + dz * 5.55 + dx * index * 0.87,
          dx ? 1.78 : 0.46, 0.012, dz ? 1.78 : 0.46);
      }
      add('box', 'crossing', x + dx * 7.45 + dz * 1.92, ROAD_Y + 0.008, z + dz * 7.45 - dx * 1.92,
        dx ? 0.15 : 3.72, 0.014, dz ? 0.15 : 3.72);
      continue;
    }
    for (const distance of [3, 6.55]) {
      add('box', 'centerline', x + dx * distance, ROAD_Y + 0.005, z + dz * distance,
        dx ? 1.8 : 0.115, 0.01, dz ? 1.8 : 0.115);
    }
  }
  if (signaled) for (const direction of directions) {
    const [dx, dz] = GRID_DIRECTIONS[direction];
    const sx = x + dx * 5.4 + dz * 5.3;
    const sz = z + dz * 5.4 - dx * 5.3;
    const hue = graphNode.signalPhase === (dx ? 'east_west' : 'north_south');
    const yaw = Math.atan2(-dx, -dz);
    const lens = add('sphere', 'signal', sx - dx * 0.12, 3.35, sz - dz * 0.12, 0.15, 0.15, 0.062, yaw, hue ? 0x64eba5 : 0xf36f6b);
    signalMeshes.push({ nodeId: graphNode.id, axis: dx ? 'east_west' : 'north_south', ...lens, green: hue });
    add('cylinder', 'fixture', sx, 1.65, sz, 0.125, 3.3, 0.125);
    add('box', 'trim', sx, 3.35, sz, 0.29, 0.65, 0.19, yaw);
  }
  if (signaled || tile.gridZ % 2 === 0) {
    streetLight(add, theme, x - 6.55, z - 6.6, HALF_PI);
    streetLight(add, theme, x + 6.55, z + 6.6, -HALF_PI);
    output.lampSpecs.push({ position: position(x - 5.52, 5.3, z - 6.6), color: theme.neon[1] },
      { position: position(x + 5.52, 5.3, z + 6.6), color: theme.neon[1] });
    hydrant(add, x + 6.8, z - 6.55);
  }
  if (crossing) for (const [sx, sz] of CORNERS) {
    add('cylinder', 'fixture', x + sx * (curb + 0.31), 0.38, z + sz * (curb + 0.6), 0.16, 0.76, 0.16);
    add('cylinder', 'glow', x + sx * (curb + 0.31), 0.69, z + sz * (curb + 0.6), 0.174, 0.066, 0.174, 0, 0xeace90);
  }
}

function lotDirection(tile, roadAt) {
  const available = GRID_DIRECTIONS.flatMap(([dx, dz], index) => roadAt(tile.gridX + dx, tile.gridZ + dz) ? [index] : []);
  if (available.includes(tile.rotation)) return tile.rotation;
  if (available.length) return available[0];
  const candidate = { index: 0, distance: Infinity };
  GRID_DIRECTIONS.forEach(([dx, dz], index) => {
    for (let length = 2; length < 8 && length < candidate.distance; length += 1) {
      if (roadAt(tile.gridX + dx * length, tile.gridZ + dz * length)) Object.assign(candidate, { index, distance: length });
    }
  });
  return candidate.index;
}

function clusterPlazas(tiles) {
  const pending = new Map(tiles.filter(tile => tile.type === 'plaza').map(tile => [tile.id, tile]));
  const clusters = [];
  for (const first of pending.values()) {
    pending.delete(first.id);
    const members = [first];
    for (const tile of members) for (const [dx, dz] of GRID_DIRECTIONS) {
      const adjacent = cellId(tile.gridX + dx, tile.gridZ + dz);
      if (!pending.has(adjacent)) continue;
      members.push(pending.get(adjacent));
      pending.delete(adjacent);
    }
    clusters.push(members);
  }
  return clusters;
}

function plaza(members, output, { add }, theme, random) {
  const ids = new Set(members.map(tile => tile.id));
  const minX = Math.min(...members.map(tile => tile.x)) - TILE / 2;
  const maxX = Math.max(...members.map(tile => tile.x)) + TILE / 2;
  const minZ = Math.min(...members.map(tile => tile.z)) - TILE / 2;
  const maxZ = Math.max(...members.map(tile => tile.z)) + TILE / 2;
  const rectangular = (maxX - minX) * (maxZ - minZ) === members.length * TILE ** 2;
  const { x, z } = rectangular ? position((minX + maxX) / 2, 0, (minZ + maxZ) / 2) : members[0];
  const id = `park-${members[0].id}`;
  output.plazaClusters.push({ id, cells: members.map(({ gridX, gridZ }) => ({ gridX, gridZ })),
    bounds: { minX, maxX, minZ, maxZ }, position: position(x, 0, z) });
  const paving = (px, pz, w, d) =>
    add('box', 'concrete', px, 0.004, pz, w, 0.01, d, 0, 0xc4b5a5);
  if (rectangular) paving(x, z, maxX - minX - 0.6, maxZ - minZ - 0.6);
  else for (const tile of members) paving(tile.x, tile.z, TILE - 0.12, TILE - 0.12);
  const fountain = members.length > 1 ? 4.3 : 3.25;
  add('cylinder', 'trim', x, 0.15, z, fountain + 0.3, 0.3, fountain + 0.3);
  add('cylinder', 'concrete', x, 0.3, z, fountain, 0.22, fountain, 0, 0xc5c2af);
  add('cylinder', 'water', x, 0.45, z, fountain - 0.24, 0.09, fountain - 0.24);
  add('cylinder', 'concrete', x, 0.68, z, 0.56, 0.48, 0.56);
  add('cylinder', 'concrete', x, 0.95, z, 1.5, 0.16, 1.5);
  add('cylinder', 'water', x, 1.04, z, 1.3, 0.035, 1.3);
  add('cylinder', 'water', x, 1.31, z, 0.12, 0.53, 0.12);
  for (const [dx, dz] of GRID_DIRECTIONS) beam(add, 'water', [x, 1.46, z], [x + dx * 0.58, 1.09, z + dz * 0.58], 0.045);
  output.buildingColliders.push(box(x, 0.25, z, fountain, 0.5, fountain, { plazaId: id }));
  for (const tile of members) {
    add('box', 'concrete', tile.x, 0.015, tile.z, 2.1, 0.02, TILE, 0, 0xe1c8a8);
    for (const [sx, sz] of CORNERS) {
      const px = tile.x + sx * 4.95;
      const pz = tile.z + sz * 4.95;
      add('box', 'concrete', px, 0.15, pz, 3.2, 0.3, 2.3, 0, 0x87775d);
      add('box', 'trim', px, 0.318, pz, 3.03, 0.036, 2.12);
      for (const step of [-1, 0, 1]) {
        add('sphere', 'shrub', px + step * 0.81, 0.55, pz, 0.87, 0.55, 1.02, 0, 0xd2e3a9);
        add('sphere', 'facade', px + step * 0.81, 0.82, pz - sz * 0.31, 0.28, 0.21, 0.28, 0,
          step % 2 ? 0xc26f7b : 0xfbc683);
      }
      if (sx === sz) tree(add, px, pz, theme, random, 0.31);
      const lx = tile.x + sx * 3.1;
      const lz = tile.z + sz * 4.1;
      add('cylinder', 'fixture', lx, 0.29, lz, 0.16, 0.58, 0.16);
      add('cylinder', 'glow', lx, 0.52, lz, 0.18, 0.12, 0.18, 0, theme.neon[1]);
    }
    for (const [dx, dz] of GRID_DIRECTIONS) {
      if (ids.has(cellId(tile.gridX + dx, tile.gridZ + dz))) continue;
      registerBench(output, add, tile.x + dx * 5.9, tile.z + dz * 5.9, Math.atan2(-dx, -dz));
    }
  }
}

function drawFallbackRoom(slot, output, batches, theme, signIndex) {
  const { position: origin, width, depth, height, yaw, entryWidth, entryHeight } = slot;
  const { geometries, materials } = batches;
  const group = new Group();
  group.name = `Room fallback · ${slot.id}`;
  group.position.set(origin.x, origin.y, origin.z);
  group.rotation.y = yaw;
  slot.fallback = group;
  const byMaterial = new Map();
  const props = (material, x, y, z, w, h, d, collides = false, tint) => {
    if (!byMaterial.has(material)) byMaterial.set(material, []);
    byMaterial.get(material).push({ x, y, z, w, h, d, tint });
    if (!collides) return;
    const wx = origin.x + Math.cos(yaw) * x + Math.sin(yaw) * z;
    const wz = origin.z - Math.sin(yaw) * x + Math.cos(yaw) * z;
    const swap = Math.abs(Math.sin(yaw)) > 0.5;
    output.buildingColliders.push(box(wx, y + origin.y, wz, swap ? d : w, h, swap ? w : d, { slotId: slot.id }));
  };
  const exterior = theme.masonry[signIndex % theme.masonry.length];
  props('concrete', 0, -0.046, -depth / 2, width, 0.092, depth, false, theme.sidewalk);
  props('trim', 0, height + 0.035, -depth / 2, width, 0.15, depth);
  props('facade', 0, height / 2, -depth + 0.08, width, height, 0.19, true, exterior);
  const side = (width - entryWidth) / 2;
  for (const direction of [-1, 1]) {
    props('facade', direction * (width / 2 - 0.09), height / 2, -depth / 2, 0.18, height, depth, true, exterior);
    props('facade', direction * (entryWidth / 2 + side / 2), 0.41, -0.13, side, 0.82, 0.25, true, exterior);
    props('glass', direction * (entryWidth / 2 + side / 2), (entryHeight + 0.82) / 2, -0.18,
      side - 0.15, entryHeight - 0.82, 0.04, true);
    props('trim', direction * (entryWidth / 2 + side / 2), 0.83, -0.11, side - 0.12, 0.10, 0.12);
    props('trim', direction * (entryWidth / 2 + side * 0.65), 1.51, -0.12, 0.08, 1.46, 0.11);
    props('trim', direction * (entryWidth / 2), entryHeight / 2, 0.02, 0.15, entryHeight, 0.18);
  }
  props('facade', 0, (height + entryHeight) / 2, -0.08, width, height - entryHeight, 0.23, true, exterior);
  props('deck', -width * 0.29, 0.44, -depth * 0.53, 2.0, 0.88, 0.78, true);
  props('trim', -width * 0.29, 0.89, -depth * 0.53, 2.08, 0.09, 0.84);
  props('trim', -width * 0.29, 1.08, -depth * 0.53, 0.4, 0.3, 0.23);
  props('wood', width * 0.3, 0.34, -depth * 0.72, 1.62, 0.68, 1.65, true);
  props('facade', width * 0.3, 0.71, -depth * 0.72, 1.68, 0.19, 1.66, false, 0xa05c59);
  props('facade', width * 0.3, 0.99, -depth * 0.815, 1.68, 0.63, 0.18, false, 0xa05c59);
  props('wood', width * 0.3, 0.82, -depth * 0.48, 1.24, 0.08, 0.66, true);
  props('trim', width * 0.3, 0.41, -depth * 0.48, 0.12, 0.82, 0.12);
  const toWorld = (x, y, z) => position(origin.x + Math.cos(yaw) * x + Math.sin(yaw) * z, origin.y + y,
    origin.z - Math.sin(yaw) * x + Math.cos(yaw) * z);
  const boothPoint = toWorld(width * 0.3 - 1.19, 0, -depth * 0.67);
  output.interactables.push({ id: `${slot.id}-booth`, slotId: slot.id, type: 'bench',
    position: boothPoint, point: boothPoint, seat: toWorld(width * 0.3, 0.81, -depth * 0.72), yaw, fallback: group });
  const shelfZ = -depth + 0.43;
  props('wood', -width * 0.16, 1.04, shelfZ, width * 0.55, 2.08, 0.11, true);
  for (const level of [0.41, 0.84, 1.27, 1.70]) {
    props('wood', -width * 0.16, level, shelfZ + 0.14, width * 0.56, 0.07, 0.33);
    for (let column = -6; column <= 3; column++) {
      props('facade', column * width * 0.052, level + 0.15, shelfZ + 0.19, width * 0.041, 0.23, 0.18,
        false, theme.neon[(column + 9 + Math.round(level * 10)) % theme.neon.length]);
    }
  }
  const pendantY = Math.min(height - 0.55, 2.78);
  for (const x of [-width * 0.28, width * 0.28]) {
    props('trim', x, (height + pendantY) / 2, -depth * 0.38, 0.039, height - pendantY, 0.039);
    props('trim', x, pendantY, -depth * 0.38, 0.53, 0.16, 0.41);
    props('glow', x, pendantY - 0.095, -depth * 0.38, 0.44, 0.065, 0.36, false, 0xffdc9b);
    props('lampPool', x, 0.013, -depth * 0.38, 2.7, 0.014, 2.7);
  }
  const dummy = new Object3D();
  const color = new Color();
  for (const [material, entries] of byMaterial) {
    const mesh = new InstancedMesh(geometries.box, materials[material], Math.max(1001, entries.length));
    mesh.count = entries.length;
    entries.forEach((item, index) => {
      dummy.position.set(item.x, item.y, item.z);
      dummy.scale.set(item.w, item.h, item.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      if (item.tint !== undefined) mesh.setColorAt(index, color.set(item.tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.receiveShadow = !materials[material].transparent;
    group.add(mesh);
  }
  output.root.add(group);
  output.roomDrawCalls += byMaterial.size;
}

function building(tile, output, batches, theme, random, slotSpec, roadAt) {
  const { add } = batches;
  const direction = lotDirection(tile, roadAt);
  const [nx, nz] = GRID_DIRECTIONS[direction];
  const yaw = Math.atan2(nx, nz);
  const { x, z } = tile;
  const short = theme.windowStyle === 'shutters';
  const shopIndex = slotSpec ? ROOM_SLOT_IDS.indexOf(slotSpec.id) : -1;
  const authored = SHOP_DIMENSIONS[shopIndex];
  const width = authored?.[0] ?? 8.65 + random() * 3;
  const depth = authored?.[1] ?? 8.5 + random() * 2.7;
  const size = [width, depth];
  if (Math.abs(nx) === 1) size.reverse();
  const facadeY = authored?.[2] ?? 3.1;
  const distance = Math.hypot(x - output.center.x, z - output.center.z);
  const centrality = Math.max(0, 1 - distance / (TILE * output.blueprint.grid.width * 0.62));
  const [low, high] = theme.floors;
  const centralBoost = theme.building?.centerHeight ?? (short ? 1.1 : 1.45);
  const floors = Math.max(1, Math.round(low + (high - low) * (centrality * 0.78 + random() * 0.45)
    + (centralBoost - 1) * centrality * low));
  const floorHeight = short ? 2.68 : 2.85;
  const height = facadeY + floors * floorHeight;
  const colorIndex = Math.floor(random() * theme.masonry.length);
  const tint = theme.masonry[colorIndex];
  const front = 0.501;
  add('plane', 'contact', x, 0.013, z, size[0] + 3.8, size[1] + 3.8, 1, 0, undefined, -HALF_PI);
  const lotPosition = (side, sideways, y, outward) => {
    const [dx, dz] = GRID_DIRECTIONS[side];
    return [x + dx * outward + dz * sideways, y, z + dz * outward - dx * sideways];
  };
  if (slotSpec) {
    const semantic = SEMANTICS[ROOM_SLOT_IDS.indexOf(slotSpec.id)] ?? 'shop';
    const threshold = position(x + nx * depth / 2, 0, z + nz * depth / 2);
    const bounds = box(x, facadeY / 2, z, size[0], facadeY, size[1]);
    const slot = {
      ...slotSpec, semantic, tileId: tile.id, position: threshold, x: threshold.x, y: threshold.y, z: threshold.z, yaw,
      width, depth, height: facadeY, entryWidth: 2.15, entryHeight: 2.3,
      bounds, world: bounds, center: position(x, 0, z), entryPoint: position(threshold.x + nx * 0.95, 0, threshold.z + nz * 0.95),
    };
    output.roomSlots.push(slot);
    output.dryShelters.push({ id: slot.id, ...bounds });
    registerShop(output, slot);
    drawFallbackRoom(slot, output, batches, theme, Math.max(0, ROOM_SLOT_IDS.indexOf(slot.id)));
  } else {
    add('box', 'concrete', ...lotPosition(direction, 0, facadeY / 2, -0.16),
      width, facadeY, depth - 0.32, yaw, tint);
    for (const offset of [-0.38, -0.12, 0.12, 0.38]) {
      add('plane', 'window1', ...lotPosition(direction, width * offset, 1.65, depth / 2 - 0.26), width * 0.17, 1.8, 1, yaw);
    }
    for (const offset of [-0.46, -0.24, 0, 0.24, 0.46]) {
      add('box', 'trim', ...lotPosition(direction, width * offset, facadeY / 2, depth / 2 + 0.035), 0.15, facadeY, 0.36, yaw);
    }
    output.buildingColliders.push(box(x, facadeY / 2, z, size[0], facadeY, size[1], { tileId: tile.id }));
  }
  const stepFloor = floors > 3 && random() < (theme.building?.setbacks ?? 0.7) ? Math.ceil(floors * 0.65) : floors;
  const setback = stepFloor < floors ? 0.63 + random() * 0.35 : 1;
  const stepY = facadeY + stepFloor * floorHeight;
  const body = (bottom, top, factor) =>
    add('box', 'facade', x, (bottom + top) / 2, z, size[0] * factor, top - bottom, size[1] * factor, 0, tint);
  body(facadeY, stepY, 1);
  if (stepFloor < floors) {
    body(stepY, height, setback);
    add('box', 'trim', x, stepY + 0.135, z, size[0] + 0.2, 0.27, size[1] + 0.2);
  }
  output.buildingColliders.push(box(x, (height + facadeY) / 2, z, size[0], height - facadeY, size[1], { tileId: tile.id }));
  add('box', 'trim', x, facadeY + 0.05, z, size[0] + 0.48, 0.18, size[1] + 0.48);
  const roofWidth = size[0] * setback;
  const roofDepth = size[1] * setback;
  add('box', 'concrete', x, height + 0.12, z, roofWidth + 0.4, 0.25, roofDepth + 0.4, 0, tint);
  if (short) {
    add('hipRoof', 'facade', x, height + 0.85, z, roofWidth + 0.7, 1.5, roofDepth + 0.7, 0, 0xb45b49);
    for (const side of [-1, 1]) {
      add('box', 'trim', x, height + 0.22, z + side * (roofDepth / 2 + 0.25), roofWidth + 0.66, 0.15, 0.14);
    }
  } else {
    for (const side of [-1, 1]) {
      add('box', 'trim', x, height + 0.36, z + side * roofDepth / 2, roofWidth + 0.42, 0.38, 0.2);
      add('box', 'trim', x + side * roofWidth / 2, height + 0.36, z, 0.2, 0.38, roofDepth + 0.42);
    }
  }
  const roofUnit = short ? 0.56 : 1.2;
  if (!short) add('box', 'concrete', x + roofWidth * 0.24, height + roofUnit / 2, z - roofDepth * 0.22,
    roofWidth * 0.39, roofUnit, roofDepth * 0.36, 0, tint);
  if (!short && random() > 0.57) {
    add('cylinder', 'wood', x - size[0] * 0.27, height + 1.18, z + size[1] * 0.2, 1.6, 1.7, 1.6);
    add('cone', 'trim', x - size[0] * 0.27, height + 2.06, z + size[1] * 0.2, 1.73, 0.4, 1.73);
    add('box', 'trim', x - size[0] * 0.27, height + 0.27, z + size[1] * 0.2, 0.38, 0.58, 0.38);
  }
  for (let side = 0; side < GRID_DIRECTIONS.length; side += 1) {
    const yawSide = Math.atan2(...GRID_DIRECTIONS[side]);
    const fullFace = side % 2 ? size[1] : size[0];
    const fullOutward = (side % 2 ? size[0] : size[1]) * front;
    const bays = theme.bays[0] + Math.floor(random() * (theme.bays[1] - theme.bays[0] + 1));
    if (!slotSpec && side !== direction) {
      const outward = fullOutward;
      add('box', 'trim', ...lotPosition(side, 0, facadeY - 1.61, outward + 0.045), 1.56, 2.24, 0.16, yawSide);
      for (const offset of [-0.28, 0.28]) add('plane', 'unlit_glass', ...lotPosition(side, offset, facadeY - 1.55, outward + 0.14), 0.46, 1.52, 1, yawSide);
    }
    for (let floor = 0; floor < floors; floor += 1) {
      const tier = floor < stepFloor ? 1 : setback;
      const faceWidth = fullFace * tier;
      const outward = fullOutward * tier;
      const cell = faceWidth / (bays + 0.35);
      const y = facadeY + (floor + 0.52) * floorHeight;
      for (let column = 0; column < bays; column += 1) {
        const across = (column - (bays - 1) / 2) * cell;
        const windowWidth = cell * (short ? 0.51 : 0.68);
        const windowHeight = floorHeight * (short ? 0.6 : 0.67);
        const opening = random() < 0.65;
        const variant = Math.floor(random() * theme.windows.length);
        add('box', 'trim', ...lotPosition(side, across, y, outward + 0.018), windowWidth + 0.17, windowHeight + 0.16, 0.102, yawSide);
        add('plane', opening || short ? `window${variant}` : 'unlit_glass', ...lotPosition(side, across, y, outward + 0.082),
          windowWidth, windowHeight, 1, yawSide);
        add('box', 'concrete', ...lotPosition(side, across, y - windowHeight / 2 - 0.035, outward + 0.12),
          windowWidth + 0.31, 0.106, 0.27, yawSide, tint);
        if (short) for (const edge of [-1, 1]) {
          add('box', 'shutter', ...lotPosition(side, across + edge * windowWidth * 0.69, y, outward + 0.07),
            windowWidth * 0.34, windowHeight + 0.04, 0.105, yawSide, column % 2 ? 0x5d979b : 0x73a171);
        }
      }
      if (floor % 2 === 0) add('box', 'trim', ...lotPosition(side, 0, y + floorHeight * 0.48, outward + 0.05), faceWidth, 0.105, 0.21, yawSide);
      if (side === direction && floor < stepFloor && floor % 2 === 0) {
        const balcony = short || theme.landmark === 'overpass';
        const across = -faceWidth * 0.24;
        const base = y - floorHeight * 0.46;
        add('box', 'trim', ...lotPosition(side, across, base, outward + 0.42), balcony ? 2.45 : 0.81, 0.13, 0.82, yawSide);
        if (balcony) {
          add('box', 'fixture', ...lotPosition(side, across, base + 0.74, outward + 0.78), 2.42, 0.07, 0.071, yawSide);
          for (const bar of [-1, -0.5, 0, 0.5, 1]) {
            add('box', 'fixture', ...lotPosition(side, across + bar, base + 0.37, outward + 0.78), 0.049, 0.74, 0.054, yawSide);
          }
          if (!short && floor + 1 < stepFloor) {
            beam(add, 'fixture', lotPosition(side, across, base, outward + 0.73),
              lotPosition(side, across + 2.28, base + floorHeight, outward + 0.73), 0.072);
          }
        } else {
          add('box', 'concrete', ...lotPosition(side, across, base + 0.26, outward + 0.28), 0.76, 0.45, 0.54, yawSide, 0x8a8b8a);
          for (const vent of [-0.2, 0.2]) add('box', 'trim', ...lotPosition(side, across + vent, base + 0.27, outward + 0.556),
            0.22, 0.23, 0.025, yawSide);
        }
      }
    }
  }
  const signIndex = slotSpec ? Math.max(0, ROOM_SLOT_IDS.indexOf(slotSpec.id)) : 3;
  const faceDistance = depth / 2;
  const signWidth = theme.shopStyle === 'billboard' ? 4.2 : 4.4;
  const signHeight = theme.shopStyle === 'billboard' ? 1.14 : 0.78;
  const signY = slotSpec ? facadeY + 0.32 : 3.05;
  add('box', 'trim', ...lotPosition(direction, 0, signY, faceDistance + 0.17), signWidth + 0.14, signHeight + 0.16, 0.18, yaw);
  add('plane', `sign${signIndex}`, ...lotPosition(direction, 0, signY, faceDistance + 0.275), signWidth, signHeight, 1, yaw);
  if (theme.shopStyle === 'billboard') {
    const standoff = faceDistance + 0.83;
    for (const offset of [-1, 1]) {
      const across = offset * width * 0.37;
      add('box', 'trim', ...lotPosition(direction, across, 5.82, standoff), 0.16, 4.65, 0.92, yaw);
      add('box', 'glow', ...lotPosition(direction, across, 5.82, standoff + 0.471), 0.112, 4.43, 0.024, yaw, theme.neon[(offset + 2) % 3]);
      add('plane', `sign${(signIndex + offset + 4) % 4}`, ...lotPosition(direction, across + offset * 0.087, 6.16, standoff),
        0.72, 1.58, 1, yaw + offset * HALF_PI);
      for (const y of [5.29, 7.45]) add('plane', 'knife',
        ...lotPosition(direction, across + offset * 0.089, y, standoff), 0.72, 1.79, 1, yaw + offset * HALF_PI);
    }
  } else if (theme.shopStyle === 'lanterns') {
    for (const offset of [-1, 1]) {
      const across = offset * width * 0.33;
      add('sphere', 'glow', ...lotPosition(direction, across, 2.7, faceDistance + 0.55), 0.57, 0.64, 0.57, yaw, theme.neon[0]);
      add('box', 'trim', ...lotPosition(direction, across, 3.03, faceDistance + 0.55), 0.07, 0.21, 0.07);
    }
    add('box', 'trim', ...lotPosition(direction, 0, 3.24, faceDistance + 0.46), width, 0.1, 1.08, yaw);
    for (const x of [-0.46, 0.46]) {
      add('box', 'facade', ...lotPosition(direction, x * width, 1.64, faceDistance + 0.73), 0.27, 3.28, 0.29, yaw, 0x853849);
      add('box', 'trim', ...lotPosition(direction, x * width, 0.17, faceDistance + 0.73), 0.35, 0.34, 0.38, yaw);
    }
    add('plane', 'knife', ...lotPosition(direction, width * 0.375, 5.5, faceDistance + 0.91), 0.74, 2.04, 1, yaw + HALF_PI);
  } else {
    const y = facadeY - 0.4;
    for (let stripe = -4; stripe <= 4; stripe++) {
      add('box', 'facade', ...lotPosition(direction, stripe * width / 10, y, faceDistance + 0.49), width / 10,
        0.097, 1.13, yaw, stripe % 2 ? theme.neon[0] : tint, 0.21);
    }
    if (!short && centrality > 0.68) {
      add('plane', 'sign3', ...lotPosition(direction, 0, height + 0.9, (direction % 2 ? roofWidth : roofDepth) / 2 + 0.18),
        roofWidth * 0.61, 0.74, 1, yaw);
    }
  }
  if (slotSpec) {
    const [bx, , bz] = lotPosition(direction, -width / 2 - 1.09, 0, depth / 2 + 0.63);
    registerBench(output, add, bx, bz, yaw);
  }
}

function outerDistrict(output, add, theme, random, boundary) {
  const coastal = theme.windowStyle === 'shutters';
  const size = Math.round(boundary * 2 / TILE);
  const muted = scale => new Color(theme.sidewalk).multiplyScalar(scale);
  const foundation = muted(coastal ? 0.72 : 0.55);
  // Continue the street grid beyond the walkable perimeter and fill the transition with smaller blocks.
  const east = output.coastSide === 'east';
  const south = output.coastSide === 'south';
  const margin = coastal ? 960 : 115;
  const span = boundary * 2 + margin * 2;
  add('box', 'distantGround', east ? -margin / 2 : 0, -0.52, south ? -margin / 2 : 0,
    east ? span - margin : span, 0.6, south ? span - margin : span, 0, foundation);
  for (const [side, [dx, dz]] of GRID_DIRECTIONS.entries()) {
    if (south && side === 2 || east && side === 1) continue;
    const station = (across, distance) => [
      dx * (boundary + distance) + dz * across,
      dz * (boundary + distance) - dx * across,
    ];
    const xSpan = distance => dx ? distance : boundary * 2 + 62;
    const zSpan = distance => dz ? distance : boundary * 2 + 62;
    const [sx, sz] = station(0, 8.3);
    const clipX = east && dz !== 0 ? 31 : 0;
    const clipZ = south && dx !== 0 ? 31 : 0;
    add('box', 'concrete', sx - clipX / 2, -0.19, sz - clipZ / 2,
      xSpan(16.6) - clipX, 0.34, zSpan(16.6) - clipZ, 0, muted(0.88));
    for (let index = -1; index <= size; index += 1) {
      const across = worldCoordinate(index, size);
      if (south && dx && -across * dx > boundary - 7 || east && dz && across * dz > boundary - 7) continue;
      const boundaryTile = output.tiles.find(tile => {
        const edge = dx > 0 ? tile.gridX === size - 1 : dx < 0 ? tile.gridX === 0
          : dz > 0 ? tile.gridZ === size - 1 : tile.gridZ === 0;
        return edge && tile.x * dz - tile.z * dx === across;
      });
      const continues = isRoadTile(boundaryTile?.type);
      if (continues) {
        const [x, z] = station(across, 10.3);
        add('box', 'asphalt', x, -0.16, z, dx ? 20.6 : ROAD, 0.312, dz ? 20.6 : ROAD);
        const [lineX, lineZ] = station(across, 6.1);
        add('box', 'centerline', lineX, -0.002, lineZ, dx ? 2.1 : 0.1, 0.015, dz ? 2.1 : 0.1);
        const [treeX, treeZ] = station(across + 5.9, 3.1);
        tree(add, treeX, treeZ, theme, random);
        continue;
      }
      for (const offset of [-3.35, 3.5]) {
        const [x, z] = station(across + offset, 5.9 + random() * 2.7);
        const height = 3.7 + random() * (coastal ? 3.9 : 9);
        const w = 5.4 + random();
        const d = 6.9 + random() * 2.8;
        const tint = new Color(theme.masonry[(index + side + 5) % theme.masonry.length]).lerp(new Color(theme.skyline[side % 3]), 0.38);
        add('box', 'facade', x, height / 2 - 0.075, z, dx ? d : w, height, dx ? w : d, 0, tint);
        add('box', 'trim', x, height + 0.045, z, dx ? d + 0.5 : w + 0.5, 0.27, dx ? w + 0.5 : d + 0.5);
        if (random() > 0.28) {
          add('box', 'concrete', x + 0.9, height + 0.43, z - 0.55, 2.25, 0.7, 2.15, 0, tint);
        }
        const yaw = Math.atan2(-dx, -dz);
        for (const shift of [-1.7, 0, 1.7]) {
          const frontX = x - dx * (d / 2 + 0.04) + dz * shift;
          const frontZ = z - dz * (d / 2 + 0.04) - dx * shift;
          for (let y = 2.3; y < height - 0.35; y += 2.4) {
            add('plane', 'unlit_glass', frontX, y, frontZ, 0.83, 1.05, 1, yaw);
          }
        }
      }
    }
  }
}

function skyline(add, theme, random, boundary, coastSide) {
  // Separate near massing and distant silhouette so the horizontal boundary reads as a city.
  const coastal = theme.windowStyle === 'shutters';
  for (let side = 0; side < GRID_DIRECTIONS.length; side += 1) {
    if (coastSide === 'south' && side === 2 || coastSide === 'east' && side === 1) continue;
    const [dx, dz] = GRID_DIRECTIONS[side];
    for (let band = 0; band < 2; band += 1) {
      for (let index = -7; index <= 7; index += 1) {
        const across = index * (band ? 13.2 : 10.8) + (random() - 0.5) * 4.1;
        const distance = boundary + 24 + band * 25 + random() * 8.3;
        const x = dx * distance + dz * across;
        const z = dz * distance - dx * across;
        if (coastSide === 'south' && z > boundary - 10 || coastSide === 'east' && x > boundary - 10) continue;
        const height = (coastal ? 5.5 : 9) + random() * (coastal ? 9 : 19) + band * (coastal ? 2 : 7);
        const w = 7.25 + random() * 5.4;
        const d = 8.3 + random() * 5.3;
        const tint = new Color(theme.skyline[(side + index + 9 + band) % theme.skyline.length])
          .lerp(new Color(theme.masonry[(index + 8) % theme.masonry.length]), 0.28);
        const yaw = Math.atan2(dx, dz);
        add('box', 'skyline', x, height / 2 - 0.3, z, w, height + 0.6, d, yaw, tint);
        add('box', 'trim', x, height + 0.05, z, w + 0.16, 0.22, d + 0.16, yaw);
        if (height > 13 && random() < 0.72) {
          const tier = height * (0.13 + random() * 0.17);
          add('box', 'skyline', x, height + tier / 2, z, w * 0.61, tier, d * 0.63, yaw, tint);
          add('box', 'trim', x, height + tier, z, w * 0.64, 0.29, d * 0.66, yaw);
          if (random() < 0.31 && !coastal) {
            const spire = 2.1 + random() * 4;
            add('cylinder', 'trim', x, height + tier + spire / 2, z, 0.17, spire, 0.17);
          }
        } else if (coastal) {
          add('hipRoof', 'facade', x, height + 0.59, z, w + 0.27, 1.16, d + 0.27, yaw, 0xb37d68);
        }
      }
    }
  }
}

function authoredProp(prop, batches, theme, random, output) {
  const { add } = batches;
  const { x, y, z, rotation, type } = prop;
  if (type === 'streetlight' || type === 'lamp') streetLight(add, theme, x, z, rotation, y);
  else if (type === 'bench') registerBench(output, add, x, z, rotation, y, prop.id);
  else if (type === 'hydrant') hydrant(add, x, z, y);
  else if (type === 'tree') tree(add, x, z, theme, random, y);
  else if (type === 'vending_machine') {
    add('box', 'red', x, y + 1.03, z, 1.12, 2.06, 0.78, rotation);
    add('plane', 'sign3', x + Math.sin(rotation) * 0.4, y + 1.38, z + Math.cos(rotation) * 0.4, 0.86, 0.82, 1, rotation);
    output.buildingColliders.push(box(x, y + 1.03, z, 1.12, 2.06, 1.12, { propId: prop.id }));
  } else if (type === 'police_car' || type === 'sports_car') {
    const police = type === 'police_car';
    const paint = police ? 0x8591a6 : 0xb93943;
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const at = (side, height, along) => [x + side * cos + along * sin, y + height, z - side * sin + along * cos];
    add('box', 'trim', ...at(0, 0.39, 0), 1.82, 0.16, 3.84, rotation);
    add('box', 'paint', ...at(0, 0.6, 0), 1.87, 0.36, 3.9, rotation, paint);
    add('cabin', 'glass', ...at(0, 0.98, -0.13), 1.62, 0.44, 2.25, rotation);
    add('box', 'paint', ...at(0, 1.21, -0.13), 1.06, 0.06, 1.48, rotation, paint);
    for (const side of [-1, 1]) {
      add('box', 'glow', ...at(side * 0.63, 0.65, 1.951), 0.48, 0.11, 0.03, rotation, 0xe1d9b5);
      add('box', 'glow', ...at(side * 0.64, 0.65, -1.951), 0.46, 0.1, 0.03, rotation, 0xb02531);
      for (const along of [-1.19, 1.19]) {
        add('cylinder', 'trim', ...at(side * 0.88, 0.33, along), 0.66, 0.17, 0.66, rotation, 0x4b4b50, 0, HALF_PI);
        add('cylinder', 'fixture', ...at(side * 0.97, 0.33, along), 0.37, 0.025, 0.37, rotation, undefined, 0, HALF_PI);
      }
    }
    if (police) for (const edge of [-1, 1]) {
      add('box', 'glow', x + edge * cos * 0.29, y + 1.25, z - edge * sin * 0.29, 0.57, 0.13, 0.19, rotation, edge === 1 ? 0x9acafa : 0xff7477);
    }
    output.buildingColliders.push(box(x, y + 0.65, z, Math.abs(cos) * 1.87 + Math.abs(sin) * 3.9, 1.3,
      Math.abs(sin) * 1.87 + Math.abs(cos) * 3.9, { propId: prop.id }));
  }
}

function streetFurniture(output, batches, theme, nodes, primary, landmarkId) {
  const { add } = batches;
  const candidates = nodes.filter(node => node !== primary || landmarkId !== 'scramble_jumbo');
  const roads = output.groundSurfaces.filter(surface => surface.surface === 'road');
  const clearsRoad = (x, z, w, d) => roads.every(road => x + w / 2 < road.minX ||
    x - w / 2 > road.maxX || z + d / 2 < road.minZ || z - d / 2 > road.maxZ);
  let installedShelter = false;
  for (const [index, node] of candidates.entries()) {
    if (index % 3 !== 0) continue;
    const neighbor = nodes.find(candidate => node.neighbors.includes(candidate.id)) ?? primary;
    const dx = Math.sign(neighbor.x - node.x);
    const dz = Math.sign(neighbor.z - node.z);
    const yaw = Math.atan2(-dz, dx);
    const frame = (across, y, ahead) => [node.x + dz * across + dx * ahead, y, node.z - dx * across + dz * ahead];
    // Place furniture behind the active corner curb and leave at least two meters from the road edge.
    const side = [1, -1].find(sign => {
      const [x, , z] = frame(sign * 6.45, 0, 0);
      return clearsRoad(x, z, dx ? 6.1 : 2.1, dx ? 2.1 : 6.1);
    });
    if (side === undefined) continue;
    const edge = side * 6.9;
    const [x, , z] = frame(edge, 0, 0);
    const facing = yaw + (side < 0 ? Math.PI : 0);
    if (!installedShelter) {
      installedShelter = true;
      add('box', 'trim', ...frame(edge, 2.62, 0), 3.8, 0.16, 1.49, yaw);
      add('box', 'glass', ...frame(edge + side * 0.68, 1.43, 0), 3.66, 2.2, 0.078, yaw);
      for (const ahead of [-1.77, 1.77]) {
        add('box', 'fixture', ...frame(edge + side * 0.65, 1.26, ahead), 0.095, 2.52, 0.115, yaw);
      }
      add('box', 'glow', ...frame(edge, 2.48, 0), 2.57, 0.042, 0.08, yaw, theme.neon[1]);
      registerBench(output, add, x, z, facing);
      output.dryShelters.push(box(x, 1.35, z, dx ? 3.8 : 1.49, 2.7, dx ? 1.49 : 3.8, { id: 'bus-shelter' }));
      const [kx, , kz] = frame(-edge, 0, -1.85);
      if (clearsRoad(kx, kz, dx ? 2.43 : 1.61, dx ? 1.61 : 2.43)) {
        add('box', 'fixture', kx, 0.91, kz, dx ? 2.2 : 1.4, 1.82, dx ? 1.4 : 2.2);
        add('box', 'red', kx, 1.9, kz, dx ? 2.43 : 1.61, 0.19, dx ? 1.61 : 2.43);
        add('plane', 'sign3', ...frame(-edge + side * 0.71, 1.12, -1.85), 1.63, 0.79, 1, facing + Math.PI);
      }
    } else registerBench(output, add, x, z, facing);
    add('cylinder', 'fixture', ...frame(edge, 0.48, 2.35), 0.47, 0.96, 0.47);
    add('cylinder', 'trim', ...frame(edge, 0.96, 2.35), 0.53, 0.07, 0.53);
    add('box', 'facade', ...frame(edge, 0.69, -2.63), 0.62, 1.38, 0.48, yaw, 0x32577f);
    add('box', 'trim', ...frame(edge - side * 0.25, 0.98, -2.63), 0.38, 0.1, 0.08, yaw);
    if (node.neighbors.length >= 3 || index % 2 === 0 && installedShelter && index > 0) continue;
    const carYaw = Math.atan2(dx, dz);
    const parkingSide = [-side, side].find(sign => {
      const [cx, , cz] = frame(sign * 6.06, 0, 3.15);
      return clearsRoad(cx, cz, dx ? 5.35 : 2.25, dx ? 2.25 : 5.35);
    });
    if (parkingSide === undefined) continue;
    const [cx, , cz] = frame(parkingSide * 6.06, 0, 3.15);
    add('box', 'concrete', cx, 0.008, cz, dx ? 5.3 : 2.25, 0.022, dx ? 2.25 : 5.3, 0, 0x9a9292);
    for (const ahead of [0.54, 5.8]) {
      add('box', 'crossing', ...frame(parkingSide * 6.06, 0.024, ahead), 2.2, 0.014, 0.09, carYaw);
    }
    authoredProp({ id: `parking-${node.id}`, type: 'sports_car', x: cx, y: 0.02, z: cz, rotation: carYaw }, batches, theme, () => 0, output);
  }
}

function roadStation(output, primary, id) {
  const nodes = new Map(output.roadGraph.nodes.map(node => [node.id, node]));
  const isGate = id === 'chinatown_arch';
  const score = node => isGate ? node.neighbors.length * TILE * 4 + Math.abs(node.x) + node.z * (1 + Math.sign(node.z))
    : Math.hypot(node.x - primary.x, node.z - primary.z);
  const origin = [...nodes.values()].sort((a, b) => score(a) - score(b))[0];
  const targets = origin.neighbors.map(neighbor => nodes.get(neighbor));
  const target = targets.sort((a, b) => score(a) - score(b))[0];
  const x = (origin.x + target.x) / 2;
  const z = (origin.z + target.z) / 2;
  const dx = Math.sign(target.x - origin.x);
  const dz = Math.sign(target.z - origin.z);
  const yaw = Math.atan2(dx, dz);
  return { x, z, dx, dz, yaw, width: Math.min(origin.width, target.width),
    point: (across, y, along = 0) => [x + dz * across + dx * along, y, z - dx * across + dz * along],
    size: (width, depth) => dx ? [depth, width] : [width, depth] };
}

function support(output, landmark, x, z, w, height, d) {
  landmark.supports.push({ x, z, halfWidth: w / 2, halfDepth: d / 2 });
  output.buildingColliders.push(box(x, height / 2, z, w, height, d, { landmarkId: landmark.id }));
}

function overpass(output, add, station, landmark) {
  const { point, size, yaw } = station;
  const span = 16.4;
  const length = 4.1;
  const deckY = 6.05;
  add('box', 'facade', ...point(0, deckY, 0), span, 0.62, length, yaw, 0x647d77);
  add('box', 'deck', ...point(0, deckY + 0.37, 0), span, 0.13, length, yaw);
  for (const offset of [-1, 1]) {
    const across = offset * (station.width / 2 + 1.75);
    for (const along of [-1.63, 1.63]) {
      const [x, , z] = point(across, 0, along);
      add('box', 'concrete', x, 0.28, z, 0.74, 0.56, 0.74, yaw, 0x8a8b84);
      add('box', 'facade', x, 3.07, z, 0.42, 5.68, 0.42, yaw, 0x66817c);
      add('box', 'fixture', x, 3.12, z, 0.49, 5.36, 0.16, yaw);
      support(output, landmark, x, z, 0.74, 6.0, 0.74);
    }
    const along = offset * 1.94;
    add('box', 'fixture', ...point(0, deckY + 1.47, along), span, 0.17, 0.2, yaw);
    add('box', 'fixture', ...point(0, deckY - 0.33, along), span, 0.28, 0.2, yaw);
    for (const pos of [-8, -6, -4, -2, 0, 2, 4, 6, 8]) {
      add('box', 'fixture', ...point(pos, deckY + 0.65, along), 0.15, 1.73, 0.18, yaw);
      if (pos < 8) beam(add, 'fixture', point(pos, deckY - 0.27, along), point(pos + 2, deckY + 1.46, along), 0.14);
    }
  }
  for (const x of [-4.4, 0, 4.4]) {
    add('box', 'glow', ...point(x, deckY - 0.37), 0.74, 0.07, 0.13, yaw, 0xf5c691);
    const [lx, ly, lz] = point(x, deckY - 0.59);
    output.lampSpecs.push({ position: position(lx, ly, lz), color: 0xffc991 });
  }
  const [w, d] = size(span, length);
  output.dryShelters.push(box(station.x, deckY / 2, station.z, w, deckY, d, { id: landmark.id }));
  landmark.clearance = deckY - 0.4;
}

function chinatown(output, add, station, landmark, theme) {
  const { point, yaw } = station;
  const span = station.width + 3.5;
  const red = 0x991e36;
  const gold = 0xe5a54e;
  for (const side of [-1, 1]) {
    const across = side * span / 2;
    const [x, , z] = point(across, 0);
    add('box', 'concrete', x, 0.29, z, 0.94, 0.58, 0.94, yaw, 0x9a7662);
    add('cylinder', 'facade', x, 3.14, z, 0.66, 5.32, 0.66, yaw, red);
    for (const y of [0.69, 5.52, 5.9]) add('cylinder', 'concrete', x, y, z, 0.76, 0.14, 0.76, 0, gold);
    support(output, landmark, x, z, 0.94, 5.9, 0.94);
  }
  for (const [y, width] of [[6.24, span + 2.42], [7.76, span * 0.62]]) {
    add('box', 'facade', ...point(0, y, 0), width - 0.46, 0.87, 0.82, yaw, red);
    add('box', 'concrete', ...point(0, y + 0.52, 0), width, 0.15, 1.58, yaw, gold);
    add('hipRoof', 'facade', ...point(0, y + 0.91, 0), width - 1.04, 0.78, 1.96, yaw, 0x42666a);
    add('box', 'concrete', ...point(0, y + 1.31, 0), width * 0.67, 0.12, 0.2, yaw, gold);
    for (const side of [-1, 1]) for (const back of [-1, 1]) {
      beam(add, 'concrete', point(side * width * 0.36, y + 0.61, back * 0.77),
        point(side * width * 0.51, y + 0.88, back * 0.79), 0.12, gold);
    }
    if (y < 7) for (const side of [-1, 1]) {
      add('plane', 'arch', ...point(0, y, side * 0.421), width - 1.35, 0.81, 1, yaw + (side < 0 ? Math.PI : 0));
    }
  }
  for (const along of [-5, 5, 11.5]) {
    let previous;
    for (let index = -5; index <= 5; index++) {
      const across = index * 1.01;
      const height = 5.95 + 0.035 * index ** 2;
      const anchor = point(across, height, along);
      if (previous) beam(add, 'fixture', previous, anchor, 0.039);
      previous = anchor;
      add('sphere', 'lantern', ...point(across, height - 0.31, along), 0.56, 0.51, 0.56, yaw);
      add('cylinder', 'concrete', ...point(across, height - 0.58, along), 0.19, 0.06, 0.19, 0, gold);
      add('cylinder', 'red', ...point(across, height - 0.67, along), 0.074, 0.15, 0.074);
      if (index % 4 === 0) {
        const [x, y, z] = anchor;
        output.lampSpecs.push({ position: position(x, y - 0.5, z), color: theme.lanterns[0] });
      }
    }
  }
  landmark.clearance = 5.3;
}

function scramble(output, add, node, landmark, theme) {
  const { x, z, width } = node;
  for (const direction of [-1, 1]) {
    const yaw = direction * Math.PI / 4;
    for (let index = -4; index <= 4; index++) {
      const length = index * 1.02;
      add('box', 'crossing', x + Math.sin(yaw) * length, ROAD_Y + 0.011 + direction * 0.001,
        z + Math.cos(yaw) * length, 1.71, 0.015, 0.52, yaw);
    }
  }
  const corner = [...CORNERS].sort((a, b) => {
    const rank = ([sx, sz]) => output.tiles.some(tile => tile.x === x + sx * TILE && tile.z === z + sz * TILE && tile.type.startsWith('lot_'));
    return Number(rank(b)) - Number(rank(a));
  })[0];
  const [sx, sz] = corner;
  const screenX = x + sx * 7.37;
  const screenZ = z + sz * 7.37;
  const facing = Math.atan2(-sx, -sz);
  add('box', 'trim', screenX, 7.4, screenZ, 7.25, 4.04, 0.49, facing);
  add('plane', 'screen', screenX - sx * 0.184, 7.4, screenZ - sz * 0.184, 6.94, 3.71, 1, facing);
  const mastX = x + sx * 7.42;
  const mastZ = z + sz * 7.42;
  add('box', 'facade', mastX, 2.8, mastZ, 0.54, 5.6, 0.54, facing, 0x646e88);
  support(output, landmark, mastX, mastZ, 0.68, 5.6, 0.68);
  output.lampSpecs.push({ position: position(screenX - sx * 0.49, 6.6, screenZ - sz * 0.49), color: theme.neon[0] });
  for (const [east, south] of CORNERS) {
    for (const xOrZ of [0, 1]) {
      const dx = xOrZ ? east : 0;
      const dz = xOrZ ? 0 : south;
      const railX = x + east * (width / 2 + 0.52) + dx * 1.44;
      const railZ = z + south * (width / 2 + 0.52) + dz * 1.44;
      const railYaw = Math.atan2(dx, dz) + HALF_PI;
      add('box', 'fixture', railX, 0.82, railZ, 1.34, 0.064, 0.069, railYaw);
      for (const side of [-1, 1]) add('cylinder', 'fixture', railX + dx * side * 0.65, 0.44,
        railZ + dz * side * 0.65, 0.082, 0.88, 0.082);
    }
  }
  for (const offset of [-0.6, 0.6]) {
    authoredProp({ id: `scramble-vending-${offset}`, type: 'vending_machine', x: x - sx * (6.8 + offset), y: 0,
      z: z - sz * 7.35, rotation: Math.atan2(sx, sz) }, { add }, theme, () => 0, output);
  }
}

function coast(output, add, theme, random, boundary, landmark) {
  const east = output.coastSide === 'east';
  const frame = (across, y, outward) => east ? [boundary + outward, y, across] : [across, y, boundary + outward];
  const yaw = east ? HALF_PI : 0;
  const board = (across, outward, w, d) => {
    const p = frame(across, -0.09, outward);
    add('box', 'deck', ...p, w, 0.23, d, yaw);
    output.groundSurfaces.push(box(...p, east ? d : w, 0.23, east ? w : d, { surface: 'boardwalk' }));
  };
  const fullWidth = boundary * 2;
  const strip = 5.2;
  const fullDepth = 25;
  if (east) output.walkBounds.maxX += fullDepth;
  else output.walkBounds.maxZ += fullDepth;
  // Extend beyond the camera far plane so the atmosphere fades the water into the horizon.
  add('plane', 'ocean', ...frame(0, -0.72, 910), 2020, 1822, 1, yaw, undefined, -HALF_PI);
  add('box', 'facade', ...frame(0, -0.32, 0.12), fullWidth, 0.84, 0.65, yaw, 0xa9a197);
  for (let across = -boundary + 4; across <= boundary; across += 8) {
    board(across, strip / 2, Math.min(8, boundary - across + 4), strip);
    add('plane', 'foam', ...frame(across, -0.702, strip + 0.35), 8.04, 1.72, 1, yaw, undefined, -HALF_PI);
  }
  for (const side of [-1, 1]) {
    for (let offset = 6; offset <= 173; offset += 12) {
      add('plane', 'foam', ...frame(side * (boundary + offset), -0.702, 0.55), 12.03, 2.25, 1, yaw, undefined, -HALF_PI);
    }
  }
  const pierCount = boundary > 30 ? 3 : 2;
  const centers = Array.from({ length: pierCount }, (_, index) => (index - (pierCount - 1) / 2) * fullWidth / (pierCount + 0.45));
  landmark.piers = centers.map((across, index) => {
    const length = 15 + (index % 2) * 3.3;
    const width = 3.25;
    for (let start = strip; start < strip + length; start += 4) {
      const span = Math.min(4, strip + length - start);
      board(across, start + span / 2, width, span);
    }
    board(across, strip + length - 1.55, width + 1.85, 3.1);
    for (const side of [-1, 1]) for (let step = strip + 1.18; step < strip + length - 3.2; step += 4.5) {
      add('plane', 'foam', ...frame(across + side * (width / 2 + 0.44), -0.701, step), 4.05, 1.1, 1,
        yaw + side * HALF_PI, undefined, -HALF_PI);
    }
    for (const side of [-1, 1]) for (let step = strip + 0.28; step < strip + length - 2.6; step += 2.8) {
      add('cylinder', 'wood', ...frame(across + side * 1.43, -0.44, step), 0.26, 1.64, 0.26);
      add('cylinder', 'wood', ...frame(across + side * 1.43, 0.57, step), 0.14, 1.16, 0.14);
      const next = Math.min(step + 2.8, strip + length - 2.7);
      if (next > step) beam(add, 'wood', frame(across + side * 1.43, 0.94, step),
        frame(across + side * 1.43, 0.94, next), 0.097);
    }
    const [x, , z] = frame(across, 0, strip + length - 0.57);
    registerBench(output, add, x, z, yaw + Math.PI);
    return { position: position(...frame(across, 0, strip + length / 2)), length, width };
  });
  for (let across = -boundary + 2.6; across < boundary - 1.4; across += 6.3) {
    if (centers.some(center => Math.abs(across - center) < 2.68)) continue;
    const [x, , z] = frame(across, 0, 1.02);
    tree(add, x, z, theme, random, 0.025);
    const patio = frame(across + 1.1, 0, 3.62);
    const [px, , pz] = patio;
    add('cylinder', 'wood', px, 1.32, pz, 0.085, 2.64, 0.085);
    add('cone', 'facade', px, 2.41, pz, 2.06, 0.38, 2.06, 0, 0xf2e2c6);
    for (let stripe = 0; stripe < 8; stripe++) {
      const angle = stripe * Math.PI / 4;
      const start = [px, 2.6, pz];
      const end = [px + Math.sin(angle) * 1.035, 2.235, pz + Math.cos(angle) * 1.035];
      beam(add, 'facade', start, end, 0.098, 0xbb5b64);
    }
    add('cylinder', 'deck', px, 0.73, pz, 0.86, 0.09, 0.86);
    for (const side of [-1, 1]) {
      const [cx, , cz] = frame(across + 1.1 + side * 0.77, 0, 3.62);
      add('box', 'wood', cx, 0.49, cz, 0.47, 0.12, 0.52, yaw);
      add('box', 'wood', ...frame(across + 1.1 + side * 0.98, 0.69, 3.62), 0.09, 0.41, 0.52, yaw);
      for (const front of [3.43, 3.81]) add('box', 'fixture', ...frame(across + 1.1 + side * 0.77, 0.24, front), 0.35, 0.47, 0.056, yaw);
    }
  }
  landmark.position = position(...frame(0, 0, strip / 2));
}
function nativeStreet(blueprint, output, batches, theme) {
  const nativeZ = [-32, -22, -12, -2, 8];
  const nodes = nativeZ.map((z, index) => ({
    id: `mercer_${index}`, x: 0, z, neighbors: [index - 1, index + 1].filter(other => other >= 0 && other < nativeZ.length).map(other => `mercer_${other}`),
  }));
  output.roadGraph = { nodes, edges: nodes.slice(1).map((node, index) => ({ from: nodes[index].id, to: node.id, length: node.z - nodes[index].z })), tileSize: 10, surfaceY: ROAD_Y };
  output.roomSlots = mercer.slots.map((entry, index) => {
    const spec = blueprint.roomSlots.find(slot => slot.id === entry.id);
    const { width, depth, height } = entry.dimensions;
    const yaw = entry.rotationEulerRad[1];
    const [x, y, z] = entry.position;
    const min = entry.worldBounds.min;
    const max = entry.worldBounds.max;
    const bounds = { minX: min[0], minY: min[1], minZ: min[2], maxX: max[0], maxY: max[1], maxZ: max[2] };
    const url = spec?.profile === 'procedural' ? undefined : spec?.url ?? `.${entry.moduleUrl}`;
    return { ...spec, id: entry.id, native: true, moduleId: entry.moduleId, url, position: position(x, y, z), x, y, z, yaw, width, depth, height, entryWidth: 2, entryHeight: 2.35,
      center: position((min[0] + max[0]) / 2, y, (min[2] + max[2]) / 2),
      entryPoint: position(x + Math.sin(yaw) * 0.95, y, z + Math.cos(yaw) * 0.95),
      bounds, world: bounds, semantic: SEMANTICS[index] };
  });
  output.dryShelters = [...mercer.dryShelters];
  output.walkBounds = { minX: -19, maxX: 19, minZ: -40, maxZ: 12, minY: ROAD_Y, maxY: 32 };
  output.spawn = { x: -7.39, y: 0, z: 4.4, yaw: 0 };
  output.roomSlots.forEach((slot, index) => {
    registerShop(output, slot);
    drawFallbackRoom(slot, output, batches, theme, index);
    const x = slot.x - Math.sign(slot.x) * 0.11;
    batches.add('plane', `sign${index}`, x, slot.height - 0.48, slot.z, Math.min(4.1, slot.width * 0.64), 0.72, 1, slot.yaw);
    if (theme.shopStyle === 'lanterns') {
      batches.add('sphere', 'glow', slot.x - Math.sign(slot.x) * 0.42, slot.height - 0.86, slot.z - 2.8, 0.44, 0.57, 0.44, slot.yaw, theme.neon[0]);
      batches.add('sphere', 'glow', slot.x - Math.sign(slot.x) * 0.42, slot.height - 0.86, slot.z + 2.8, 0.44, 0.57, 0.44, slot.yaw, theme.neon[1]);
    }
  });
  registerBench(output, batches.add, -6.48, -15.9, HALF_PI, 0, 'mercer-bus-bench');
}

function generatedStreet(blueprint, output, batches, theme, random) {
  const { width, height } = blueprint.grid;
  const { add } = batches;
  const boundary = TILE * width / 2;
  output.groundBounds = { minX: -boundary, maxX: boundary, minZ: -boundary, maxZ: boundary, minY: ROAD_Y, maxY: 38 };
  output.walkBounds = { ...output.groundBounds };
  output.roadGraph = buildRoadGraph(output.tiles, random);
  const nodes = new Map(output.roadGraph.nodes.map(node => [node.id, node]));
  const slotSpecs = new Map(blueprint.roomSlots.map(slot => [slot.id, slot]));
  const landmarkId = theme.landmark ?? LANDMARKS[blueprint.theme];
  const score = node => {
    const intersection = landmarkId === 'scramble_jumbo' ? node.neighbors.length * TILE * 3 : 0;
    return Math.hypot(node.x, node.z) - intersection;
  };
  const primaryRoad = [...nodes.values()].sort((a, b) => score(a) - score(b))[0];
  output.center = primaryRoad;
  if (landmarkId === 'coastal_pier') output.coastSide = blueprint.grid.coastSide ?? 'south';
  for (const tile of output.tiles) {
    if (nodes.has(tile.id)) {
      roadTile(tile, nodes.get(tile.id), output, batches, theme, nodes,
        landmarkId === 'scramble_jumbo' ? primaryRoad : undefined);
      continue;
    }
    add('box', 'pavement', tile.x, -0.172, tile.z, TILE, 0.344, TILE);
    output.groundSurfaces.push(box(tile.x, -0.172, tile.z, TILE, 0.344, TILE, { tileId: tile.id, surface: 'sidewalk' }));
    if (tile.type !== 'plaza') building(tile, output, batches, theme, random, slotSpecs.get(tile.slotId), (x, z) => nodes.has(cellId(x, z)));
  }
  for (const members of clusterPlazas(output.tiles)) plaza(members, output, batches, theme, random);
  const addLandmark = landmarkBatch(output.root, landmarkId, add);
  const landmark = { id: landmarkId, position: position(primaryRoad.x, 0, primaryRoad.z), supports: [] };
  if (landmarkId === 'coastal_pier') {
    batches.materials.ocean.userData.setCoast(output.coastSide === 'east', boundary);
    coast(output, addLandmark, theme, random, boundary, landmark);
  }
  else if (landmarkId === 'scramble_jumbo') scramble(output, addLandmark, primaryRoad, landmark, theme);
  else {
    const station = roadStation(output, primaryRoad, landmarkId);
    landmark.position = position(station.x, 0, station.z);
    if (landmarkId === 'overpass') overpass(output, addLandmark, station, landmark);
    else chinatown(output, addLandmark, station, landmark, theme);
  }
  output.landmarks.push(landmark);
  streetFurniture(output, batches, theme, output.roadGraph.nodes, primaryRoad, landmarkId);
  output.spawn = { x: primaryRoad.x - 6.45, y: 0, z: primaryRoad.z + 6.45, yaw: 0 };
  outerDistrict(output, add, theme, random, boundary);
  skyline(add, theme, random, boundary, output.coastSide);
}

export function generateTown(raw, options = {}) {
  const { blueprint, warnings } = validateAndRepairBlueprint(raw);
  const theme = TOWN_THEMES[blueprint.theme];
  const random = townRandom(blueprint.meta.seed);
  const root = new Group();
  root.name = `Generated town · ${blueprint.theme}/${blueprint.meta.seed}`;
  const textures = createTownTextures(theme, blueprint.meta.seed, options.language ?? options.lang);
  const batches = createBatches(root, theme, textures);
  const tiles = blueprint.grid.tiles.map(tile => ({
    ...tile, id: cellId(tile.x, tile.z), gridX: tile.x, gridZ: tile.z,
    x: worldCoordinate(tile.x, blueprint.grid.width), z: worldCoordinate(tile.z, blueprint.grid.height),
  }));
  const output = { root, blueprint, warnings, tiles, roomSlots: [], dryShelters: [], buildingColliders: [],
    groundSurfaces: [], signalMeshes: [], roomDrawCalls: 0, landmarks: [], plazaClusters: [], interactables: [], lampSpecs: [] };
  if (blueprint.baseLayout === 'mercer_flagship') nativeStreet(blueprint, output, batches, theme);
  else generatedStreet(blueprint, output, batches, theme, random);
  for (const prop of blueprint.props) authoredProp(prop, batches, theme, random, output);
  const { drawCalls, instanceCount } = batches.flush();
  output.spawn = { ...output.spawn, ...blueprint.spawns.player };
  const layout = JSON.stringify([blueprint.meta.seed, blueprint.baseLayout, tiles, output.roadGraph.nodes, output.roomSlots.map(slot => [slot.id, slot.position, slot.yaw])]);
  let hash = 2166136261;
  for (const character of layout) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  output.stats = {
    layoutHash: (hash >>> 0).toString(16).padStart(8, '0'), drawCallEstimate: drawCalls + output.roomDrawCalls,
    instances: instanceCount, tileCount: tiles.length, roomCount: output.roomSlots.length,
    intersectionCount: output.roadGraph.nodes.filter(node => node.neighbors.length >= 3).length,
  };
  const signalColor = new Color();
  output.setSurfaceWeather = ({ wetness = theme.wetness ?? 0, daylight } = {}) => {
    const road = batches.materials.asphalt;
    const roughnessMap = wetness > 0.35 ? textures.wetAsphaltRoughness : textures.asphaltRoughness;
    if ((road.roughnessMap === null) !== (roughnessMap === null) || (road.clearcoat > 0) !== (wetness > 0)) {
      road.needsUpdate = true;
    }
    road.roughnessMap = roughnessMap;
    road.roughness = (theme.roadRoughness?.dry ?? 0.91) * (1 - wetness) + (theme.roadRoughness?.wet ?? 0.32) * wetness;
    road.color.set(theme.road).multiplyScalar(1 - wetness * 0.25);
    road.metalness = wetness * 0.19;
    road.clearcoat = wetness * 0.81;
    road.clearcoatRoughness = 0.48 - wetness * 0.24;
    road.envMapIntensity = 1 + wetness * 0.22;
    batches.materials.lampPool.opacity = textures.lampPool ? (1 - (daylight ?? 0)) * 0.25 : 0;
    if (daylight !== undefined) {
      batches.materials.skyline.emissiveIntensity = 0.78 * (1 - daylight);
      for (let index = 0; index < theme.windows.length; index++) {
        batches.materials[`window${index}`].userData.setDaylight?.(daylight);
      }
    }
  };
  output.setSurfaceWeather({ daylight: theme.windowStyle === 'shutters' ? 1 : 0 });
  output.updateSignals = signalMap => {
    for (const signal of output.signalMeshes) {
      const axis = signalMap instanceof Map ? signalMap.get(signal.nodeId) : signalMap?.[signal.nodeId];
      if (!axis) continue;
      const green = signal.axis === axis;
      if (green === signal.green) continue;
      signal.green = green;
      const { mesh } = signal.group;
      mesh.setColorAt(signal.index, signalColor.set(green ? 0x64eba5 : 0xf36f6b));
      mesh.instanceColor.needsUpdate = true;
    }
  };
  let disposed = false;
  output.dispose = () => {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    root.traverse(item => {
      if (item.isInstancedMesh) item.dispose();
    });
    root.clear();
    batches.dispose();
  };
  return output;
}
