import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry,
} from 'three';
import mercer from './mercer/assets/street-slots.json' with { type: 'json' };
import { createTownTextures, createWindowMaterial } from './town-textures.js';
import { TOWN_THEMES } from './town-themes.js';
import { GRID_DIRECTIONS, GRID_TILE_SIZE, isRoadTile, ROOM_SLOT_IDS, townRandom, validateAndRepairBlueprint } from './world-blueprint.js';

const TILE = GRID_TILE_SIZE;
const ROAD = 8.8;
const ROAD_Y = -0.16;
const HALF_PI = Math.PI / 2;
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const SEMANTICS = ['convenience_store', 'bank_lobby', 'afterglow_bar'];
const cellId = (x, z) => `${x},${z}`;
const worldCoordinate = (index, size) => (index - (size - 1) / 2) * TILE;

const box = (x, y, z, w, h, d, extra) => ({
  minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2,
  minZ: z - d / 2, maxZ: z + d / 2, ...extra,
});
const position = (x, y, z) => ({ x, y, z });

function buildRoadGraph(tiles, random, surfaceY = ROAD_Y) {
  const roads = tiles.filter(tile => isRoadTile(tile.type));
  const nodeByCell = new Map(roads.map(tile => [cellId(tile.gridX, tile.gridZ), tile]));
  const edges = [];
  const nodes = roads.map(tile => {
    const neighbors = GRID_DIRECTIONS.flatMap(([dx, dz]) => {
      const near = nodeByCell.get(cellId(tile.gridX + dx, tile.gridZ + dz));
      return near ? [near.id] : [];
    });
    const node = { id: tile.id, x: tile.x, z: tile.z, neighbors };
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

function createBatches(root, theme, textures) {
  const geometries = {
    box: new BoxGeometry(1, 1, 1), plane: new PlaneGeometry(1, 1), sphere: new SphereGeometry(0.5, 9, 7),
    cylinder: new CylinderGeometry(0.5, 0.5, 1, 8), cone: new ConeGeometry(0.5, 1, 8),
  };
  const isCoastal = theme.windowStyle === 'shutters';
  const standard = options => new MeshStandardMaterial({ roughness: 0.87, ...options });
  const basic = options => new MeshBasicMaterial(options);
  const materials = {
    asphalt: standard({ color: theme.road, roughness: isCoastal ? 0.98 : 0.76, map: textures.asphalt, roughnessMap: textures.asphaltRoughness }),
    pavement: standard({ color: theme.sidewalk, map: textures.concrete, roughnessMap: textures.concreteRoughness }),
    facade: standard({ map: textures.facade, roughnessMap: textures.facadeRoughness }),
    trim: standard({ color: theme.trim }),
    shutter: standard({ map: textures.shutters, roughnessMap: textures.shutterRoughness }),
    concrete: standard({ map: textures.concrete, roughnessMap: textures.concreteRoughness }),
    fixture: standard({ color: theme.furniture }),
    wood: standard({ color: 0xa17856 }),
    shrub: standard({ color: theme.foliage }),
    red: standard({ color: 0x963c43, roughness: 0.7 }),
    crossing: standard({ color: 0xe2dbd2, map: textures.crossing }),
    centerline: standard({ color: isCoastal ? 0xdfb96a : 0xc6a078 }),
    skyline: basic({ color: 0xffffff }),
    contact: basic({ color: 0x352e37, map: textures.contact, transparent: true, opacity: textures.contact ? 0.51 : 0, depthWrite: false }),
    lampPool: basic({ color: theme.neon[1], map: textures.lampPool, transparent: true, opacity: textures.lampPool && !isCoastal ? 0.21 : 0, depthWrite: false }),
    glow: basic({ color: 0xffffff }),
    signal: basic({ color: 0xffffff }),
    unlit_glass: basic({ color: isCoastal ? 0x608797 : 0x455570 }),
    ...Object.fromEntries(theme.windows.map((shade, index) => [`window${index}`, createWindowMaterial(textures.roomAtlas, shade, theme.sky, isCoastal)])),
    ...Object.fromEntries(theme.signs.map((_, index) => [`sign${index}`, basic({ color: textures.signs[index] ? 0xffffff : theme.neon[index % theme.neon.length], map: textures.signs[index] ?? null })])),
  };
  const groups = new Map();
  const transform = new Object3D();
  const color = new Color();
  function add(shape, material, x, y, z, w, h, d, yaw = 0, tint, pitch = 0, roll = 0) {
    const key = `${shape}/${material}`;
    if (!groups.has(key)) groups.set(key, { shape, material, instances: [] });
    const group = groups.get(key);
    const index = group.instances.length;
    group.instances.push({ x, y, z, w, h, d, yaw, pitch, roll, tint });
    return { group, index };
  }
  function flush() {
    for (const group of groups.values()) {
      const { shape, material, instances } = group;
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
      mesh.receiveShadow = ['asphalt', 'pavement', 'facade'].includes(material);
      root.add(mesh);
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

function tree(add, x, z, theme, random, y = 0) {
  const height = 3.75 + random() * 1.7;
  add('cylinder', 'wood', x, y + height * 0.35, z, 0.24, height * 0.7, 0.24);
  add('box', 'trim', x, y + 0.08, z, 1.2, 0.16, 1.2);
  if (theme.windowStyle === 'shutters') {
    for (let index = 0; index < 5; index += 1) {
      const yaw = index * (Math.PI * 2 / 5);
      add('sphere', 'shrub', x + Math.sin(yaw) * 0.85, y + height - 0.28, z + Math.cos(yaw) * 0.85, 0.47, 0.24, 2.5, yaw, undefined, 0.24);
    }
  } else {
    add('sphere', 'shrub', x, y + height - 0.55, z, 2.45, 2.1, 2.16);
    add('sphere', 'shrub', x - 0.64, y + height - 0.35, z + 0.36, 1.8, 1.88, 1.85);
    add('sphere', 'shrub', x + 0.49, y + height - 0.49, z - 0.45, 1.85, 1.75, 1.7);
  }
}

function hydrant(add, x, z, y = 0) {
  add('cylinder', 'red', x, y + 0.31, z, 0.28, 0.62, 0.28);
  add('sphere', 'red', x, y + 0.62, z, 0.29, 0.24, 0.29);
  add('box', 'red', x, y + 0.43, z, 0.51, 0.15, 0.15);
}

function roadTile(tile, graphNode, output, batches, theme) {
  const { groundSurfaces, signalMeshes } = output;
  const { add } = batches;
  const { x, z } = tile;
  const center = ROAD / 2;
  const armLength = TILE / 2 - center;
  const roadCenter = Math.abs(ROAD_Y) + 0.35;
  const street = (material, dx, dz, w, d, y, depth) => {
    add('box', material, x + dx, y - depth / 2, z + dz, w, depth, d);
    groundSurfaces.push(box(x + dx, y - depth / 2, z + dz, w, depth, d, { tileId: tile.id, surface: material === 'asphalt' ? 'road' : 'sidewalk' }));
  };
  street('asphalt', 0, 0, ROAD, ROAD, ROAD_Y, roadCenter);
  const neighbors = new Set(graphNode.neighbors);
  const directions = GRID_DIRECTIONS.map(([dx, dz], index) => {
    const continues = neighbors.has(cellId(tile.gridX + dx, tile.gridZ + dz));
    const axisEnd = neighbors.size === 1 && neighbors.has(cellId(tile.gridX - dx, tile.gridZ - dz));
    const active = continues || axisEnd;
    const offset = center + armLength / 2;
    street(active ? 'asphalt' : 'pavement', dx * offset, dz * offset, dx ? armLength : ROAD, dz ? armLength : ROAD,
      active ? ROAD_Y : 0, active ? roadCenter : 0.35);
    return active ? index : -1;
  }).filter(index => index >= 0);
  for (const [sx, sz] of CORNERS) {
    street('pavement', sx * (center + armLength / 2), sz * (center + armLength / 2), armLength, armLength, 0, 0.35);
  }
  const signaled = graphNode.neighbors.length >= 3;
  for (const direction of directions) {
    const [dx, dz] = GRID_DIRECTIONS[direction];
    if (signaled) {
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
    hydrant(add, x + 6.8, z - 6.55);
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

function plaza(tile, output, batches, theme, random) {
  const { x, z } = tile;
  const { add } = batches;
  add('box', 'concrete', x, 0.008, z, 13.75, 0.02, 13.75, 0, theme.sidewalk);
  add('cylinder', 'trim', x, 0.23, z, 3, 0.46, 3);
  add('cylinder', 'concrete', x, 0.48, z, 2.83, 0.22, 2.83, 0, theme.sidewalk);
  add('cylinder', 'glow', x, 0.6, z, 2.55, 0.018, 2.55, 0, theme.windows[1]);
  add('cylinder', 'trim', x, 0.72, z, 0.4, 0.25, 0.4);
  output.buildingColliders.push(box(x, 0.32, z, 2.8, 0.64, 2.8, { tileId: tile.id }));
  for (const [sx, sz] of CORNERS) tree(add, x + sx * 5.2, z + sz * 5.2, theme, random);
  bench(add, x - 4.1, z, HALF_PI);
  bench(add, x + 4.1, z, -HALF_PI);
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
    props('unlit_glass', direction * (entryWidth / 2 + side / 2), 1.51, -0.16, side - 0.04, 1.4, 0.12, true);
    props('trim', direction * (entryWidth / 2), entryHeight / 2, 0.02, 0.15, entryHeight, 0.18);
  }
  props('facade', 0, (height + entryHeight) / 2, -0.08, width, height - entryHeight, 0.23, true, exterior);
  props('wood', -width * 0.29, 0.44, -depth * 0.53, 2.0, 0.88, 0.78, true);
  props('wood', width * 0.25, 0.38, -depth * 0.72, 1.58, 0.76, 1.31, true);
  props('trim', -width * 0.29, 0.89, -depth * 0.53, 2.08, 0.09, 0.84);
  props('glow', 0, height - 0.14, -depth * 0.54, 1.6, 0.06, 0.55, false, theme.windows[signIndex % theme.windows.length]);
  if (theme.shopStyle === 'awning') {
    for (let stripe = -3; stripe <= 3; stripe += 1) {
      props('facade', stripe * 0.65, height - 0.37, 0.57, 0.65, 0.12, 1.23, false, stripe % 2 ? exterior : theme.trim);
    }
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
  const width = 9.2 + random() * 2.25;
  const depth = 9.0 + random() * 2.1;
  const size = [width, depth];
  if (Math.abs(nx) === 1) size.reverse();
  const facadeY = slotSpec ? 3.4 : 2.8;
  const floors = theme.floors[0] + Math.floor(random() * (theme.floors[1] - theme.floors[0] + 1));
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
    drawFallbackRoom(slot, output, batches, theme, Math.max(0, ROOM_SLOT_IDS.indexOf(slot.id)));
  } else {
    add('box', 'concrete', x, (facadeY + 0.04) / 2, z, size[0] + 0.09, facadeY + 0.04, size[1] + 0.09, 0, tint);
    output.buildingColliders.push(box(x, facadeY / 2, z, size[0], facadeY, size[1], { tileId: tile.id }));
  }
  add('box', 'facade', x, (height + facadeY) / 2, z, size[0], height - facadeY, size[1], 0, tint);
  output.buildingColliders.push(box(x, (height + facadeY) / 2, z, size[0], height - facadeY, size[1], { tileId: tile.id }));
  add('box', 'trim', x, facadeY + 0.05, z, size[0] + 0.48, 0.18, size[1] + 0.48);
  add('box', 'concrete', x, height + 0.12, z, size[0] + 0.57, 0.25, size[1] + 0.57, 0, tint);
  add('box', 'trim', x, height + 0.26, z, size[0] + 0.72, 0.17, size[1] + 0.72);
  const roofUnit = short ? 0.56 : 1.2;
  add('box', 'concrete', x + size[0] * 0.24, height + roofUnit / 2, z - size[1] * 0.22, size[0] * 0.39, roofUnit, size[1] * 0.36, 0, tint);
  if (!short && random() > 0.57) {
    add('cylinder', 'wood', x - size[0] * 0.27, height + 1.18, z + size[1] * 0.2, 1.6, 1.7, 1.6);
    add('cone', 'trim', x - size[0] * 0.27, height + 2.06, z + size[1] * 0.2, 1.73, 0.4, 1.73);
    add('box', 'trim', x - size[0] * 0.27, height + 0.27, z + size[1] * 0.2, 0.38, 0.58, 0.38);
  }
  for (let side = 0; side < GRID_DIRECTIONS.length; side += 1) {
    const yawSide = Math.atan2(...GRID_DIRECTIONS[side]);
    const faceWidth = side % 2 ? size[1] : size[0];
    const outward = (side % 2 ? size[0] : size[1]) * front;
    const bays = theme.bays[0] + Math.floor(random() * (theme.bays[1] - theme.bays[0] + 1));
    const cell = faceWidth / (bays + 0.35);
    if (!slotSpec || side !== direction) {
      add('box', 'trim', ...lotPosition(side, 0, facadeY - 1.61, outward + 0.045), 1.56, 2.24, 0.16, yawSide);
      for (const offset of [-0.28, 0.28]) add('plane', 'unlit_glass', ...lotPosition(side, offset, facadeY - 1.55, outward + 0.14), 0.46, 1.52, 1, yawSide);
    }
    for (let floor = 0; floor < floors; floor += 1) {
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
    }
  } else if (theme.shopStyle === 'lanterns') {
    for (const offset of [-1, 1]) {
      const across = offset * width * 0.33;
      add('sphere', 'glow', ...lotPosition(direction, across, 2.7, faceDistance + 0.55), 0.57, 0.64, 0.57, yaw, theme.neon[0]);
      add('box', 'trim', ...lotPosition(direction, across, 3.03, faceDistance + 0.55), 0.07, 0.21, 0.07);
    }
    add('box', 'trim', ...lotPosition(direction, 0, 3.24, faceDistance + 0.46), width, 0.1, 1.08, yaw);
  }
  if (slotSpec) {
    const [bx, , bz] = lotPosition(direction, -width / 2 - 1.09, 0, depth / 2 + 0.63);
    bench(add, bx, bz, yaw);
  }
}

function outerDistrict(output, add, theme, random, boundary) {
  const coastal = theme.windowStyle === 'shutters';
  const size = Math.round(boundary * 2 / TILE);
  const muted = scale => new Color(theme.sidewalk).multiplyScalar(scale);
  const foundation = muted(coastal ? 0.72 : 0.55);
  // Continue the street grid beyond the walkable perimeter and fill the transition with smaller blocks.
  add('box', 'skyline', 0, -0.51, 0, boundary * 2 + 192, 0.6, boundary * 2 + 192, 0, foundation);
  for (const [side, [dx, dz]] of GRID_DIRECTIONS.entries()) {
    const shore = coastal && side === 2;
    const station = (across, distance) => [
      dx * (boundary + distance) + dz * across,
      dz * (boundary + distance) - dx * across,
    ];
    const xSpan = distance => dx ? distance : boundary * 2 + 62;
    const zSpan = distance => dz ? distance : boundary * 2 + 62;
    if (shore) {
      const [sx, sz] = station(0, 27.5);
      add('box', 'skyline', sx, -0.29, sz, xSpan(43), 0.1, zSpan(43), 0, 0x78a9ac);
      const [px, pz] = station(0, 3.1);
      add('box', 'pavement', px, -0.175, pz, xSpan(6.2), 0.35, zSpan(6.2));
      for (let index = -size - 2; index <= size + 2; index += 1) {
        const [x, z] = station(index * 7.7, 4.7);
        tree(add, x, z, theme, random);
        const [pierX, pierZ] = station(index * 7.7 + 1, 8.6);
        if (index % 3 === 0) add('box', 'wood', pierX, -0.07, pierZ, 2.35, 0.26, 6.25);
      }
      continue;
    }
    const [sx, sz] = station(0, 8.3);
    add('box', 'concrete', sx, -0.19, sz, xSpan(16.6), 0.34, zSpan(16.6), 0, muted(0.88));
    for (let index = -1; index <= size; index += 1) {
      const across = worldCoordinate(index, size);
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
          add('box', 'concrete', x + 0.9, height + 0.51, z - 0.55, 2.25, 0.7, 2.15, 0, tint);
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

function skyline(add, theme, random, boundary) {
  // Separate near massing and distant silhouette so the horizontal boundary reads as a city.
  for (let side = 0; side < GRID_DIRECTIONS.length; side += 1) {
    const [dx, dz] = GRID_DIRECTIONS[side];
    for (let band = 0; band < 2; band += 1) {
      if (theme.windowStyle === 'shutters' && side === 2 && band === 0) continue;
      for (let index = -7; index <= 7; index += 1) {
        const across = index * (band ? 13.2 : 10.8);
        const distance = boundary + 14 + band * 22 + random() * 4.5;
        const x = dx * distance + dz * across;
        const z = dz * distance - dx * across;
        const coastal = theme.windowStyle === 'shutters';
        const height = (coastal ? 6 : 10) + random() * (coastal ? 9 : 25) + band * 4;
        const w = 8.8 + random() * 5.1;
        const d = 10 + random() * 5;
        const tint = theme.skyline[(side + index + 9 + band) % theme.skyline.length];
        add('box', 'skyline', x, height / 2 - 2, z, dx ? d : w, height + 4, dx ? w : d, 0, tint);
        if (random() < 0.58) add('box', 'skyline', x, height - 0.8, z, w * 0.63, 2.5, d * 0.65, 0, tint);
        if (!coastal && !band) {
          const viewZ = z - dz * (dx ? w : d) * 0.5 - dz * 0.035;
          const viewX = x - dx * (dx ? d : w) * 0.5 - dx * 0.035;
          for (let level = 0; level < 6; level += 1) for (let acrossWindow = -2; acrossWindow < 3; acrossWindow += 1) {
            if (random() < 0.17) add('box', 'glow', viewX + dz * acrossWindow * 1.65, 4 + level * 1.42, viewZ - dx * acrossWindow * 1.65,
              dx ? 0.045 : 0.53, 0.28, dz ? 0.045 : 0.53, 0, theme.windows[(side + level) % theme.windows.length]);
          }
        }
      }
    }
  }
}

function authoredProp(prop, batches, theme, random, output) {
  const { add } = batches;
  const { x, y, z, rotation, type } = prop;
  if (type === 'streetlight' || type === 'lamp') streetLight(add, theme, x, z, rotation, y);
  else if (type === 'bench') bench(add, x, z, rotation, y);
  else if (type === 'hydrant') hydrant(add, x, z, y);
  else if (type === 'tree') tree(add, x, z, theme, random, y);
  else if (type === 'vending_machine') {
    add('box', 'red', x, y + 1.03, z, 1.12, 2.06, 0.78, rotation);
    add('plane', 'sign3', x + Math.sin(rotation) * 0.4, y + 1.38, z + Math.cos(rotation) * 0.4, 0.86, 0.82, 1, rotation);
    output.buildingColliders.push(box(x, y + 1.03, z, 1.12, 2.06, 1.12, { propId: prop.id }));
  } else if (type === 'police_car' || type === 'sports_car') {
    const police = type === 'police_car';
    add('box', 'facade', x, y + 0.59, z, 1.87, 0.55, 3.9, rotation, police ? 0x8591a6 : 0xdd545d);
    add('box', 'unlit_glass', x, y + 0.99, z, 1.52, 0.4, 2.12, rotation);
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    for (const px of [-0.83, 0.83]) for (const pz of [-1.19, 1.19]) {
      add('cylinder', 'trim', x + px * cos + pz * sin, y + 0.32, z - px * sin + pz * cos, 0.69, 0.19, 0.69, rotation, undefined, 0, HALF_PI);
    }
    if (police) for (const edge of [-1, 1]) {
      add('box', 'glow', x + edge * cos * 0.29, y + 1.25, z - edge * sin * 0.29, 0.57, 0.13, 0.19, rotation, edge === 1 ? 0x9acafa : 0xff7477);
    }
    output.buildingColliders.push(box(x, y + 0.65, z, Math.abs(cos) * 1.87 + Math.abs(sin) * 3.9, 1.3,
      Math.abs(sin) * 1.87 + Math.abs(cos) * 3.9, { propId: prop.id }));
  }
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
    const url = spec?.url ?? `.${entry.moduleUrl}`;
    return { ...spec, id: entry.id, native: true, moduleId: entry.moduleId, url, position: position(x, y, z), x, y, z, yaw, width, depth, height, entryWidth: 2, entryHeight: 2.35,
      center: position((min[0] + max[0]) / 2, y, (min[2] + max[2]) / 2), entryPoint: position(x + Math.sin(yaw) * 0.95, y, z),
      bounds, world: bounds, semantic: SEMANTICS[index] };
  });
  output.dryShelters = [...mercer.dryShelters];
  output.walkBounds = { minX: -19, maxX: 19, minZ: -40, maxZ: 12, minY: ROAD_Y, maxY: 32 };
  output.spawn = { x: -7.39, y: 0, z: 4.4, yaw: 0 };
  output.roomSlots.forEach((slot, index) => {
    const x = slot.x - Math.sign(slot.x) * 0.11;
    batches.add('plane', `sign${index}`, x, slot.height - 0.48, slot.z, Math.min(4.1, slot.width * 0.64), 0.72, 1, slot.yaw);
    if (theme.shopStyle === 'lanterns') {
      batches.add('sphere', 'glow', slot.x - Math.sign(slot.x) * 0.42, slot.height - 0.86, slot.z - 2.8, 0.44, 0.57, 0.44, slot.yaw, theme.neon[0]);
      batches.add('sphere', 'glow', slot.x - Math.sign(slot.x) * 0.42, slot.height - 0.86, slot.z + 2.8, 0.44, 0.57, 0.44, slot.yaw, theme.neon[1]);
    }
  });
}

function generatedStreet(blueprint, output, batches, theme, random) {
  const { width, height } = blueprint.grid;
  const { add } = batches;
  const boundary = TILE * width / 2;
  output.walkBounds = { minX: -boundary, maxX: boundary, minZ: -boundary, maxZ: boundary, minY: ROAD_Y, maxY: 38 };
  output.roadGraph = buildRoadGraph(output.tiles, random);
  const nodes = new Map(output.roadGraph.nodes.map(node => [node.id, node]));
  const slotSpecs = new Map(blueprint.roomSlots.map(slot => [slot.id, slot]));
  const primaryRoad = output.roadGraph.nodes.find(node => node.x === 0 && node.z === 0) ?? output.roadGraph.nodes[0];
  for (const tile of output.tiles) {
    if (nodes.has(tile.id)) {
      roadTile(tile, nodes.get(tile.id), output, batches, theme);
      continue;
    }
    add('box', 'pavement', tile.x, -0.172, tile.z, TILE, 0.344, TILE);
    output.groundSurfaces.push(box(tile.x, -0.172, tile.z, TILE, 0.344, TILE, { tileId: tile.id, surface: 'sidewalk' }));
    if (tile.type === 'plaza') plaza(tile, output, batches, theme, random);
    else building(tile, output, batches, theme, random, slotSpecs.get(tile.slotId), (x, z) => nodes.has(cellId(x, z)));
  }
  output.spawn = { x: primaryRoad.x - 6.45, y: 0, z: primaryRoad.z + 6.45, yaw: 0 };
  outerDistrict(output, add, theme, random, boundary);
  skyline(add, theme, random, boundary);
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
  const output = { root, blueprint, warnings, tiles, roomSlots: [], dryShelters: [], buildingColliders: [], groundSurfaces: [], signalMeshes: [], roomDrawCalls: 0 };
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
