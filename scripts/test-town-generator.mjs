import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORLD_SCALES,
  SCALE_SHOP_COUNTS,
  WORLD_TIMES,
  WORLD_WEATHERS_KIND,
  GRID_DIRECTIONS,
  ROOM_SLOT_IDS,
  THEME_DEFAULT_SHOP_IDS,
  defaultShopUrlForSlot,
  isRoadTile,
  splitWeatherPreset,
  composeWeatherPreset,
  validateAndRepairBlueprint,
  encodeBlueprintToHash,
  decodeBlueprintFromHash,
} from '../client/world/world-blueprint.js';
import { TOWN_THEMES, TOWN_THEME_IDS } from '../client/world/town-themes.js';
import * as worldCatalogModule from '../client/world/world-catalog.js';
const { loadWorldCatalog } = worldCatalogModule;
import { generateTown } from '../client/world/town-generator.js';
import { createRoadTrafficGraph } from '../client/world/road-traffic-graph.js';
import { composeLightingParameters } from '../src/studio-lighting.js';

for (const scale of WORLD_SCALES)
  for (const theme of TOWN_THEME_IDS) {
    test(`reproducible buildings and connected roads · ${scale} · ${theme}`, () => {
      const { blueprint } = validateAndRepairBlueprint({ seed: 42, scale, theme });
      const a = generateTown(blueprint),
        b = generateTown(blueprint);
      try {
        assert.deepEqual(a.buildingColliders, b.buildingColliders);
        assert.deepEqual(a.roadGraph, b.roadGraph);
        const nodes = new Map(a.roadGraph.nodes.map((n) => [n.id, n]));
        const visited = new Set(),
          queue = [...nodes.keys()].slice(0, 1);
        while (queue.length) {
          const id = queue.pop();
          if (visited.has(id)) continue;
          visited.add(id);
          queue.push(...nodes.get(id).neighbors);
        }
        assert.equal(visited.size, nodes.size);
        assert.ok(nodes.size > 1 && a.stats.drawCallEstimate < 180);
        assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(blueprint)), blueprint);
      } finally {
        a.dispose();
        b.dispose();
      }
    });
  }
test('repair oversized and malformed imports, preserve edited hash', () => {
  const { blueprint, warnings } = validateAndRepairBlueprint({
    scale: '99x99',
    presetId: '../invalid-preset',
    meta: { seed: NaN },
    props: [{ type: 'bench', x: 9999, z: -9999 }],
    roomSlots: [{ id: 'slot_bank_lobby', profile: 'baked_room', url: 'invalid:' }],
  });
  assert.ok(warnings.length >= 2);
  assert.equal(blueprint.scale, 'town_3x3');
  assert.equal(blueprint.presetId, undefined);
  assert.ok(Math.abs(blueprint.props[0].x) < 100);
  assert.deepEqual(decodeBlueprintFromHash('#bp=' + encodeBlueprintToHash(blueprint)), blueprint);
  assert.equal(decodeBlueprintFromHash('broken'), null);
});
test('seeds change the road topology while all streets and shop frontages remain connected', () => {
  assert.equal(validateAndRepairBlueprint({}).blueprint.theme, 'sunlit_coastal');
  const signatures = new Set();
  for (const seed of [42, 73, 314]) {
    const { blueprint, warnings } = validateAndRepairBlueprint({ seed, scale: 'town_3x3' });
    assert.deepEqual(warnings, []);
    const roads = blueprint.grid.tiles.filter(tile => isRoadTile(tile.type));
    signatures.add(roads.map(tile => `${tile.x},${tile.z}:${tile.type}`).sort().join('|'));
    const visited = new Set([roads[0]]);
    for (const tile of visited) {
      for (const [dx, dz] of GRID_DIRECTIONS) {
        const neighbor = roads.find(road => road.x === tile.x + dx && road.z === tile.z + dz);
        if (neighbor) visited.add(neighbor);
      }
    }
    assert.equal(visited.size, roads.length);
    for (const tile of blueprint.grid.tiles.filter(tile => tile.type === 'lot_shop')) {
      const [dx, dz] = GRID_DIRECTIONS[tile.rotation];
      assert.ok(roads.some(road => road.x === tile.x + dx && road.z === tile.z + dz), tile.slotId);
    }
  }
  assert.equal(signatures.size, 3);
});
test('loop roads enclose one merged park across 2×1 or 2×2 cells', () => {
  for (const [seed, count] of [[42, 4], [3, 2]]) {
    const town = generateTown({ seed, scale: 'district_2x2', archetype: 'loop_park' });
    try {
      const park = town.plazaClusters.find(cluster => cluster.cells.length === count);
      assert.ok(park, `seed ${seed}`);
      const cells = new Map(town.blueprint.grid.tiles.map(tile => [`${tile.x},${tile.z}`, tile]));
      for (const { gridX, gridZ } of park.cells) {
        assert.equal(cells.get(`${gridX},${gridZ}`).type, 'plaza');
        for (const [dx, dz] of GRID_DIRECTIONS) {
          const neighbor = cells.get(`${gridX + dx},${gridZ + dz}`);
          assert.ok(neighbor?.type === 'plaza' || isRoadTile(neighbor?.type));
        }
      }
      assert.equal(town.plazaClusters.length, 1);
    } finally {
      town.dispose();
    }
  }
});
test('the coastal plan turns the boardwalk towards either open shore', () => {
  for (const coastSide of ['south', 'east']) {
    const { blueprint } = validateAndRepairBlueprint({
      scale: 'district_2x2', theme: 'sunlit_coastal', archetype: 'coastal_strip', grid: { coastSide },
    });
    assert.equal(blueprint.grid.coastSide, coastSide);
    const axis = coastSide === 'south' ? 'z' : 'x';
    const last = blueprint.grid.width - 1;
    assert.equal(blueprint.grid.tiles.filter(tile => tile[axis] === last && tile.type === 'plaza').length, 5);
    assert.equal(blueprint.grid.tiles.filter(tile => tile[axis] === last - 1 && isRoadTile(tile.type)).length, 5);
    assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(blueprint)), blueprint);
  }
});
test('Theme-aware room defaults bind verified local GLBs across all cities and allow procedural replacement', async () => {
  const { open } = await import('node:fs/promises');
  const { rooms } = await loadWorldCatalog();
  const byUrl = new Map(rooms.filter(r => r.url).map(r => [r.url, r]));
  for (const theme of TOWN_THEME_IDS) {
    const { blueprint } = validateAndRepairBlueprint({ seed: 42, theme });
    assert.equal(blueprint.roomSlots.length, 3);
    assert.equal(THEME_DEFAULT_SHOP_IDS[theme].length, 3);
    for (const id of ROOM_SLOT_IDS) {
      const expectedUrl = defaultShopUrlForSlot(id, theme);
      assert.ok(expectedUrl && byUrl.has(expectedUrl), `${theme}/${id}`);
      assert.deepEqual(blueprint.roomSlots.find(slot => slot.id === id), { id, profile: 'mercer_shop', url: expectedUrl });
      const file = await open(new URL(expectedUrl, new URL('../public/', import.meta.url)));
      try {
        const { buffer } = await file.read(Buffer.alloc(4), 0, 4, 0);
        assert.equal(buffer.toString(), 'glTF');
      } finally {
        await file.close();
      }
    }
  }
  const { blueprint } = validateAndRepairBlueprint({ seed: 42 });
  const result = validateAndRepairBlueprint({
    ...blueprint,
    roomSlots: blueprint.roomSlots.slice(0, 2).map(({ id, url }, index) => ({
      id, profile: 'procedural', url: index ? 'invalid:' : url,
    })),
  }).blueprint;
  for (const { id } of blueprint.roomSlots.slice(0, 2)) {
    assert.deepEqual(result.roomSlots.find(slot => slot.id === id), { id, profile: 'procedural' });
  }
  assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(result)), result);
});
test('compact pre-upgrade share links retain their original tile placements and shop profiles', () => {
  const hash = '1.16.0.2.0';
  const old = decodeBlueprintFromHash(hash);
  assert.equal(old.theme, 'ny_neon_dusk');
  assert.deepEqual(old.grid.tiles.filter(tile => tile.type === 'lot_shop'), [
    { x: 4, z: 0, type: 'lot_shop', rotation: 0, slotId: 'slot_bank_lobby' },
    { x: 0, z: 2, type: 'lot_shop', rotation: 0, slotId: 'slot_convenience_store' },
    { x: 4, z: 2, type: 'lot_shop', rotation: 0, slotId: 'slot_afterglow_bar' },
  ]);
  assert.ok(old.roomSlots.every(slot => slot.profile === 'procedural' && !slot.url));
  const delta = { n: '旧版蓝图', r: [{ id: 'slot_bank_lobby', profile: 'baked_room', url: './worlds/handmade.glb' }] };
  const edited = decodeBlueprintFromHash(`#bp=${hash}.${Buffer.from(JSON.stringify(delta)).toString('base64url')}`);
  assert.equal(edited.meta.name, '旧版蓝图');
  assert.deepEqual(edited.roomSlots[0], delta.r[0]);
  assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(edited)), edited);
});
test('both world catalogs load locally and recover from invalid browser responses', async () => {
  const { open } = await import('node:fs/promises');
  const { rooms, presets, warnings } = await loadWorldCatalog();
  assert.deepEqual(warnings, []);
  assert.deepEqual(presets.map(preset => preset.id), [
    'ny_overpass_dusk', 'shibuya_scramble_rain', 'coastal_boardwalk_sun', 'chinatown_arch_neon',
  ]);
  assert.deepEqual(rooms.map(room => room.label.en), [
    '24/7 Store', 'Bank Lobby', 'Afterglow Bar',
    'Corner Cafe', 'Ramen Shop', 'Retro Arcade',
    '24h Laundromat', 'Barber Shop', 'Antique Shop',
    'Procedural Shop',
  ]);
  for (const room of rooms) {
    assert.ok(room.label.en && room.label.zh);
    if (room.url) {
      const file = await open(new URL(room.url, new URL('../public/', import.meta.url)));
      try {
        const { buffer } = await file.read(Buffer.alloc(4), 0, 4, 0);
        assert.equal(buffer.toString(), 'glTF', `${room.id} must be a valid GLB`);
      } finally {
        await file.close();
      }
    }
  }
  for (const entry of [...rooms, ...presets]) {
    assert.doesNotMatch(JSON.stringify([entry.label, entry.description]), /mercer|默瑟/i);
  }
  for (const preset of presets) {
    assert.equal(preset.blueprint.presetId, preset.id);
    assert.equal(preset.heroCamera.position.length, 3);
    assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(preset.blueprint)), preset.blueprint);
  }
  (await loadWorldCatalog()).rooms[0].label.en = 'Local change';
  assert.deepEqual((await loadWorldCatalog()).rooms, rooms);
  const requested = [];
  const extra = {
    id: 'author_room', label: { en: 'Author Room', zh: '自制房间' }, profile: 'baked_room',
    url: './worlds/assets/author/room.glb', defaultSlot: 'slot_convenience_store',
    footprintHint: { width: 5, depth: 6 }, description: 'A demo entry.',
  };
  const fallback = await loadWorldCatalog({
    fetcher: async url => {
      requested.push(url);
      if (url.endsWith('/room-catalog.json')) {
        return { ok: true, json: async () => [extra, { ...extra, id: 'broken', url: '../private.glb' }] };
      }
      return { ok: false, status: 503 };
    },
  });
  assert.deepEqual(requested.sort(), ['./worlds/room-catalog.json', './worlds/scene-presets.json']);
  assert.deepEqual(fallback.rooms, [...rooms, extra]);
  assert.deepEqual(fallback.presets, presets);
  assert.equal(fallback.warnings.length, 2);
});
test('preset landmarks preserve two-way lanes and leave pedestrian clearance alongside them', async () => {
  const { presets } = await loadWorldCatalog();
  for (const preset of presets.filter(entry => entry.blueprint.baseLayout === 'generated')) {
    const town = generateTown(preset.blueprint);
    try {
      const landmark = town.landmarks.find(entry => entry.id === TOWN_THEMES[preset.blueprint.theme].landmark);
      assert.ok(landmark, preset.id);
      const lanes = town.groundSurfaces.filter(surface => surface.surface === 'road');
      const pedestrianClearance = 1.25;
      for (const support of landmark.supports) {
        for (const lane of lanes) {
          const gapX = Math.max(lane.minX - support.x, support.x - lane.maxX) - support.halfWidth;
          const gapZ = Math.max(lane.minZ - support.z, support.z - lane.maxZ) - support.halfDepth;
          assert.ok(Math.max(gapX, gapZ) >= pedestrianClearance - 1e-6, `${preset.id}: road or sidewalk blocked by a landmark support`);
        }
      }
      if (landmark.id === 'overpass') assert.ok(town.dryShelters.length, 'An overpass shelters the street from rain.');
    } finally {
      town.dispose();
    }
  }
});
test('two-way traffic keeps clearing intersections after multiple complete cycles', () => {
  const town = generateTown(validateAndRepairBlueprint({ scale: 'town_3x3', seed: 42 }).blueprint);
  const traffic = createRoadTrafficGraph(town.roadGraph, { count: 6 });
  try {
    for (let n = 0; n < 240; n++) traffic.step(0.25);
    const a = traffic.stats();
    for (let n = 0; n < 240; n++) traffic.step(0.25);
    const b = traffic.stats();
    assert.equal(b.cars.length, 6);
    for (let i = 0; i < a.cars.length; i++) assert.ok(b.cars[i].crossings > a.cars[i].crossings);
  } finally {
    traffic.dispose();
    town.dispose();
  }
});

test('reject a malformed replacement without tearing down the playable room', async () => {
  const [{ Group, Mesh, BoxGeometry, MeshBasicMaterial }, { createRoomSlotAdapter }, { readFile }] =
    await Promise.all([
      import('three'),
      import('../client/world/room-slot-adapter.js'),
      import('node:fs/promises'),
    ]);
  const root = new Group(),
    fallback = new Group();
  const id = 'slot_convenience_store';
  const surface = new Mesh(new BoxGeometry(4, 0.12, 4), new MeshBasicMaterial());
  const back = new Mesh(new BoxGeometry(4, 3, 0.12), new MeshBasicMaterial());
  back.position.set(0, 1.5, -2);
  const model = new Group();
  model.add(surface, back);
  const adapter = createRoomSlotAdapter({
    root,
    roomSlots: [{ id, position: { x: 0, y: 0, z: 0 }, width: 8, depth: 8, fallback }],
    loader: {
      async parseAsync() {
        return { scene: model, scenes: [model] };
      },
    },
  });
  const bytes = await readFile(
    new URL('../public/worlds/assets/mercer/mod_convenience_store.glb', import.meta.url),
  );
  const room = await adapter.attach(id, bytes, 'baked_room');
  try {
    assert.equal(fallback.visible, false);
    await assert.rejects(adapter.attach(id, new Uint8Array(30), 'baked_room'));
    assert.equal(adapter.get(id), room);
    assert.equal(root.children.length, 1);
  } finally {
    adapter.dispose();
    assert.equal(root.children.length, 0);
    assert.equal(fallback.visible, true);
  }
});

test('steering eases in and returns to center with either keyboard layout', async () => {
  const { driveAxis, createPlayerVehicle } = await import('../client/world/player-vehicle.js');
  const { Scene } = await import('three');
  const axis = keys => driveAxis(new Set(keys), 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight');
  assert.equal(axis(['KeyA', 'ArrowLeft']), 1);
  assert.equal(axis(['ArrowLeft', 'KeyD']), 0);
  assert.equal(axis(['ArrowRight']), -1);
  const car = createPlayerVehicle({ scene: new Scene(), start: { x: 0, z: 0 }, floorAt: () => 0, blocked: () => false });
  try {
    car.toggle(car.position);
    car.tick(.05, { steer: 1, throttle: 1 });
    const first = car.steerCurrent;
    assert.ok(first > 0 && first < 1 && car.yaw > 0);
    car.tick(.05, { steer: 0 });
    assert.ok(car.steerCurrent > 0 && car.steerCurrent < first);
  } finally { car.dispose(); }
});

test('the chase camera holds a manual angle until moving and idle, then recenters gradually', async () => {
  const { recenterDriveYaw } = await import('../client/world/drive-camera.js');
  assert.equal(recenterDriveYaw(-1, 4, 2200, .1), -1);
  assert.equal(recenterDriveYaw(-1, .8, 3000, .1), -1);
  const eased = recenterDriveYaw(-1, 4, 3000, .1);
  assert.ok(eased > -1 && eased < -.9);
  assert.equal(recenterDriveYaw(eased, 4, 0, .1), eased);
});

test('four scales produce distinct road topologies and exact 3/4/6/9 shop counts across all themes', () => {
  assert.deepEqual(SCALE_SHOP_COUNTS, {
    single_street: 3,
    crossroads: 4,
    district_2x2: 6,
    town_3x3: 9,
  });
  assert.equal('WORLD_PRESET_SLOTS_MIN' in worldCatalogModule, false);
  const expectedSizes = { single_street: 3, crossroads: 5, district_2x2: 5, town_3x3: 7 };

  for (const theme of TOWN_THEME_IDS) {
    const roadSignatures = new Set();
    for (const scale of WORLD_SCALES) {
      const { blueprint, warnings } = validateAndRepairBlueprint({ seed: 42, scale, theme, archetype: 'auto' });
      assert.deepEqual(warnings, [], `${theme}/${scale}`);
      assert.equal(blueprint.grid.width, expectedSizes[scale]);
      assert.equal(blueprint.grid.height, expectedSizes[scale]);

      const expectedShops = SCALE_SHOP_COUNTS[scale];
      const shopTiles = blueprint.grid.tiles.filter(t => t.type === 'lot_shop');
      assert.equal(shopTiles.length, expectedShops, `${theme}/${scale} lot_shop count`);
      assert.equal(blueprint.roomSlots.length, expectedShops, `${theme}/${scale} roomSlots count`);

      for (let i = 0; i < expectedShops; i++) {
        const slot = blueprint.roomSlots[i];
        assert.equal(slot.profile, 'mercer_shop');
        assert.ok(slot.url.endsWith('.glb'));
        if (i >= 3) assert.equal(slot.id, `slot_shop_${i + 1}`);
      }

      const roads = blueprint.grid.tiles.filter(t => isRoadTile(t.type));
      const signature = `${blueprint.grid.width}:${roads.map(t => `${t.x},${t.z}:${t.type}`).sort().join('|')}`;
      roadSignatures.add(signature);

      // Verify single connected road component
      const visited = new Set([`${roads[0].x},${roads[0].z}`]);
      const queue = [roads[0]];
      while (queue.length) {
        const cur = queue.shift();
        for (const [dx, dz] of GRID_DIRECTIONS) {
          const k = `${cur.x + dx},${cur.z + dz}`;
          const nb = roads.find(r => r.x === cur.x + dx && r.z === cur.z + dz);
          if (nb && !visited.has(k)) {
            visited.add(k);
            queue.push(nb);
          }
        }
      }
      assert.equal(visited.size, roads.length, `${theme}/${scale} roads connected`);

      // Verify every lot_shop faces an adjacent road
      for (const shop of shopTiles) {
        const [dx, dz] = GRID_DIRECTIONS[shop.rotation];
        assert.ok(roads.some(r => r.x === shop.x + dx && r.z === shop.z + dz), `${theme}/${scale}/${shop.slotId}`);
      }

      if (theme !== 'sunlit_coastal') {
        if (scale === 'single_street') {
          assert.deepEqual(roads.map(r => [r.x, r.z]), [[1, 0], [1, 1], [1, 2]]);
          assert.equal(blueprint.grid.tiles.filter(t => t.type === 'plaza').length, 1);
          assert.equal(blueprint.grid.tiles.filter(t => t.type === 'lot_building').length, 2);
        } else if (scale === 'crossroads') {
          assert.equal(roads.length, 9);
          assert.equal(blueprint.grid.tiles.find(t => t.x === 2 && t.z === 2)?.type, 'road_cross');
        } else if (scale === 'district_2x2') {
          assert.equal(blueprint.grid.tiles.find(t => t.x === 2 && t.z === 2)?.type, 'plaza');
          const boundaryRoads = roads.filter(r => r.x === 0 || r.x === 4 || r.z === 0 || r.z === 4);
          assert.ok(boundaryRoads.length >= 2);
        } else if (scale === 'town_3x3') {
          assert.ok(roads.filter(r => r.type === 'road_cross' || r.type === 'road_t').length >= 4);
        }
      } else {
        assert.ok(['south', 'east'].includes(blueprint.grid.coastSide));
      }

      const town = generateTown(blueprint);
      try {
        assert.equal(town.roomSlots.length, expectedShops);
        assert.ok(town.stats.drawCallEstimate < 220);
      } finally {
        town.dispose();
      }
    }
    assert.equal(roadSignatures.size, 4, `${theme} must have 4 distinct road signatures across scales`);
  }
});

test('orthogonal timeOfDay x weather 12 combinations round-trip losslessly and map legacy presets', () => {
  assert.deepEqual(WORLD_TIMES, ['day', 'dusk', 'night']);
  assert.deepEqual(WORLD_WEATHERS_KIND, ['clear', 'overcast', 'rain', 'snow']);

  const legacyCases = [
    ['day_clear', 'day', 'clear'],
    ['sunny_day', 'day', 'clear'],
    ['overcast_day', 'day', 'overcast'],
    ['golden_afternoon', 'dusk', 'clear'],
    ['dusk_wet', 'dusk', 'rain'],
    ['night_rain', 'night', 'rain'],
    ['neon_blaze', 'night', 'clear'],
    ['full_moon', 'night', 'clear'],
    ['snow_blizzard', 'day', 'snow'],
    ['snow_storm', 'day', 'snow'],
    ['winter_snow', 'day', 'snow'],
  ];
  for (const [preset, expectedTime, expectedWeather] of legacyCases) {
    assert.deepEqual(splitWeatherPreset(preset), { timeOfDay: expectedTime, weather: expectedWeather });
    const { blueprint, warnings } = validateAndRepairBlueprint({ weatherPreset: preset });
    assert.deepEqual(warnings, []);
    assert.equal(blueprint.timeOfDay, expectedTime);
    assert.equal(blueprint.weather, expectedWeather);
  }

  for (const timeOfDay of WORLD_TIMES) {
    for (const weather of WORLD_WEATHERS_KIND) {
      const composed = composeWeatherPreset(timeOfDay, weather);
      assert.deepEqual(splitWeatherPreset(composed), { timeOfDay, weather });
      const { blueprint, warnings } = validateAndRepairBlueprint({
        seed: 73,
        scale: 'crossroads',
        theme: 'tokyo_shibuya_rain',
        timeOfDay,
        weather,
      });
      assert.deepEqual(warnings, []);
      assert.equal(blueprint.timeOfDay, timeOfDay);
      assert.equal(blueprint.weather, weather);
      assert.equal(blueprint.weatherPreset, composed);
      const encoded = encodeBlueprintToHash(blueprint);
      const decoded = decodeBlueprintFromHash(encoded);
      assert.deepEqual(decoded, blueprint);
    }
  }

  // Legacy v1 and v2 crossroads (3x3) share links remain compatible through generateTown & re-encoding
  const legacyV1Cross = decodeBlueprintFromHash('1.16.0.1.0');
  assert.equal(legacyV1Cross.grid.width, 3);
  assert.equal(legacyV1Cross.roomSlots.length, 3);
  assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(legacyV1Cross)), legacyV1Cross);
  const legacyTown = generateTown(legacyV1Cross);
  try {
    assert.deepEqual(legacyTown.warnings, []);
    assert.equal(legacyTown.roomSlots.length, 3);
  } finally {
    legacyTown.dispose();
  }
  const v2Delta = Buffer.from(JSON.stringify({ v: 2, w: 'night_rain' })).toString('base64url');
  const legacyV2Cross = decodeBlueprintFromHash(`1.16.0.1.1.${v2Delta}`);
  assert.equal(legacyV2Cross.grid.width, 3);
  assert.equal(legacyV2Cross.roomSlots.length, 3);
  assert.equal(legacyV2Cross.timeOfDay, 'night');
  assert.equal(legacyV2Cross.weather, 'rain');
  assert.deepEqual(decodeBlueprintFromHash(encodeBlueprintToHash(legacyV2Cross)), legacyV2Cross);

  // Changing seed produces varied shop layouts across every scale
  for (const scale of WORLD_SCALES) {
    const layouts = new Set();
    for (const seed of [11, 42, 73, 314, 909]) {
      const { blueprint } = validateAndRepairBlueprint({ seed, scale, theme: 'ny_neon_dusk' });
      layouts.add(JSON.stringify(blueprint.grid.tiles.filter(t => t.type === 'lot_shop')));
    }
    assert.ok(layouts.size >= 3, `${scale} should vary shop layouts across seeds`);
  }
});

test('New York and Shibuya diverge strongly in architecture, streetscape and props under identical conditions', () => {
  const ny = generateTown({ seed: 42, scale: 'crossroads', theme: 'ny_neon_dusk', timeOfDay: 'dusk', weather: 'clear' });
  const shibuya = generateTown({ seed: 42, scale: 'crossroads', theme: 'tokyo_shibuya_rain', timeOfDay: 'dusk', weather: 'clear' });
  try {
    assert.deepEqual(TOWN_THEMES.ny_neon_dusk.masonry, [0xb5533e, 0x984838, 0xc99672, 0x865645]);
    assert.deepEqual(TOWN_THEMES.tokyo_shibuya_rain.masonry, [0xd4dde8, 0xc3cfde, 0xe2e7f0, 0xaab8cc]);
    assert.equal(TOWN_THEMES.ny_neon_dusk.windowStyle, 'brick');
    assert.equal(TOWN_THEMES.tokyo_shibuya_rain.windowStyle, 'curtain');
    assert.equal(TOWN_THEMES.ny_neon_dusk.doubleYellowCenterline, true);
    assert.equal(TOWN_THEMES.tokyo_shibuya_rain.doubleYellowCenterline, false);

    assert.ok(ny.themeStats.fireEscapes >= 6, 'NY must build wrought-iron exterior fire escapes');
    assert.ok(ny.themeStats.waterTowers >= 4, 'NY must build rooftop wooden barrel water towers');
    assert.ok(ny.themeStats.yellowTaxis >= 1, 'NY must spawn yellow taxi cabs');
    assert.ok(ny.themeStats.subwayEntrances >= 1, 'NY must build street-corner subway entrance');
    assert.equal(ny.themeStats.curtainTowers, 0);
    assert.equal(ny.themeStats.verticalNeonBlades, 0);
    assert.equal(ny.landmarks[0]?.id, 'overpass');

    assert.ok(shibuya.themeStats.curtainTowers >= 8, 'Shibuya must build silver-glass curtain wall towers');
    assert.ok(shibuya.themeStats.shibuyaRotundas >= 1, 'Shibuya must build 109 cylindrical corner tower');
    assert.ok(shibuya.themeStats.verticalNeonBlades >= 20, 'Shibuya must mount multi-story Japanese vertical neon blades');
    assert.ok(shibuya.themeStats.rooftopBillboards >= 3, 'Shibuya must mount rooftop ad frames');
    assert.ok(shibuya.themeStats.vendingMachines >= 3, 'Shibuya must place glowing vending machine clusters');
    assert.equal(shibuya.themeStats.fireEscapes, 0);
    assert.equal(shibuya.themeStats.waterTowers, 0);
    assert.equal(shibuya.themeStats.yellowTaxis, 0);
    assert.equal(shibuya.landmarks[0]?.id, 'scramble_jumbo');
  } finally {
    ny.dispose();
    shibuya.dispose();
  }
});

test('orthogonal lighting table, snowCover accumulation/restoration, and 9-shop procedural differentiation', () => {
  // 12 combinations orthogonal lighting metrics
  const dayClear = composeLightingParameters('tokyo_shibuya_rain', { timeOfDay: 'day', weather: 'clear' });
  const dayOvercast = composeLightingParameters('sunlit_coastal', { timeOfDay: 'day', weather: 'overcast' });
  const duskRain = composeLightingParameters('neon_chinatown', { timeOfDay: 'dusk', weather: 'rain' });
  const nightSnow = composeLightingParameters('ny_neon_dusk', { timeOfDay: 'night', weather: 'snow' });

  assert.equal(dayClear.daylight, 1.0);
  assert.equal(dayClear.lamps, 0);
  assert.equal(dayClear.wetness, 0);
  assert.equal(dayClear.snowCover, 0);
  assert.equal(dayClear.precipitation, 'none');

  assert.equal(dayOvercast.cloud, 0.86);
  assert.equal(dayOvercast.wetness, 0.14);
  assert.ok(dayOvercast.direct < dayClear.direct);
  assert.ok(dayOvercast.ambient > dayClear.ambient);

  assert.equal(duskRain.daylight, 0.36);
  assert.equal(duskRain.lamps, 48);
  assert.equal(duskRain.wetness, 0.92);
  assert.equal(duskRain.precipitation, 'rain');
  assert.ok(duskRain.particles > 0);

  assert.equal(nightSnow.daylight, 0.06);
  assert.equal(nightSnow.lamps, 94);
  assert.equal(nightSnow.wetness, 0.32);
  assert.equal(nightSnow.snowCover, 1);
  assert.equal(nightSnow.precipitation, 'snow');

  // Legacy string compatibility
  const legacyDuskWet = composeLightingParameters('ny_neon_dusk', 'dusk_wet');
  assert.equal(legacyDuskWet.timeOfDay, 'dusk');
  assert.equal(legacyDuskWet.weather, 'rain');

  // Snow accumulation whitens surfaces and restores 100% cleanly on clear/rain
  const town = generateTown({ seed: 42, scale: 'town_3x3', theme: 'ny_neon_dusk' });
  try {
    assert.equal(town.roomSlots.length, 9);
    assert.ok(town.stats.drawCallEstimate < 220, `expected < 220 draw calls, got ${town.stats.drawCallEstimate}`);
    const proceduralFascias = new Set(town.roomSlots.slice(3).map(s => s.proceduralStyle?.fascia));
    assert.equal(proceduralFascias.size, 6, 'procedural shops #4..#9 must each have distinct fascia colors');

    town.setSurfaceWeather({ wetness: 0, daylight: 1, snowCover: 0 });
    const dryBaseline = town.getSurfaceWeather();
    town.setSurfaceWeather({ wetness: 0.32, daylight: 0.06, snowCover: 1 });
    const snowyState = town.getSurfaceWeather();
    assert.equal(snowyState.snowCover, 1);
    assert.notEqual(snowyState.pavementColor, dryBaseline.pavementColor);
    assert.notEqual(snowyState.roofColor, dryBaseline.roofColor);
    assert.notEqual(snowyState.roadColor, dryBaseline.roadColor);

    // Restore back to dry clear day
    town.setSurfaceWeather({ wetness: 0, daylight: 1, snowCover: 0 });
    const restored = town.getSurfaceWeather();
    assert.deepEqual(restored, dryBaseline);
  } finally {
    town.dispose();
  }
});

test('regional waterfront and lantern market landmarks generate at town scale', () => {
  for (const theme of ['sunlit_coastal','neon_chinatown']) {
    const town = generateTown({ seed:42, scale:'town_3x3', theme });
    try {
      assert.equal(new Set(town.roomSlots.map(slot => slot.url)).size, 9);
      const landmark = town.root.getObjectByName(TOWN_THEMES[theme].landmark);
      if (theme === 'sunlit_coastal') {
        assert.ok(town.groundSurfaces.some(s => s.surface === 'sand'));
        assert.ok(landmark.getObjectByName('Town · hipRoof/facade'));
        assert.ok(town.lampSpecs.some(l => l.color === 0xffc07b));
      } else {
        for (let i = 0; i < 4; i++) assert.ok(landmark.getObjectByName('Town · plane/knife' + i));
        assert.ok(landmark.getObjectByName('Town · sphere/lantern').count >= 60);
      }
    } finally { town.dispose(); }
  }
});

test('parallel shop loading reports each settled slot even when one GLB fails', async () => {
  const { loadTownRooms } = await import('../src/studio-world.js');
  const slots = ['a','b','c'].map(id => ({id, url:id+'.glb', profile:'mercer_shop'}));
  const pending = new Map(), events = [], warnings = [];
  const result = loadTownRooms(slots, {attach(id) {
    return new Promise((resolve,reject) => pending.set(id, {resolve,reject}));
  }}, {warn:w => warnings.push(w), onRoomProgress:e => events.push(e)});
  assert.equal(pending.size, 3);
  pending.get('c').resolve();
  pending.get('b').reject(Error('invalid shop'));
  pending.get('a').resolve();
  await result;
  assert.deepEqual(events.map(e => [e.loaded,e.total,e.slotId]), [[0,3,null],[1,3,'c'],[2,3,'b'],[3,3,'a']]);
  assert.equal(warnings.length, 1);
});
