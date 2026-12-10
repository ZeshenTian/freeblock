import { TOWN_THEMES, TOWN_THEME_IDS } from './town-themes.js';

export const WORLD_BLUEPRINT_SCHEMA = 'world.blueprint.v1';
export const GRID_TILE_SIZE = 16;
export const WORLD_SCALES = Object.freeze(['single_street', 'crossroads', 'district_2x2', 'town_3x3']);
export const TILE_TYPES = Object.freeze(['road_straight', 'road_cross', 'road_t', 'road_corner', 'plaza', 'lot_shop', 'lot_building']);
export const GRID_DIRECTIONS = Object.freeze([[0, -1], [1, 0], [0, 1], [-1, 0]]);
export const ROOM_SLOT_IDS = Object.freeze(['slot_convenience_store', 'slot_bank_lobby', 'slot_afterglow_bar']);
const WORLD_WEATHERS = ['dusk_wet', 'golden_afternoon', 'day_clear', 'night_rain', 'overcast_day', 'sunny_day', 'full_moon', 'neon_blaze', 'snow_storm', 'snow_blizzard', 'blizzard'];
const GRID_SIZES = [3, 3, 5, 7];
const DEFAULT_SEED = 42;
const OPEN_ROOM = 'procedural';
const BASE_LAYOUTS = ['generated', 'mercer_flagship'];
const PROP_TYPES = ['streetlight', 'lamp', 'bench', 'vending_machine', 'police_car', 'sports_car', 'hydrant', 'tree', 'npc_spawn'];
const MAX_COLLECTION = 64;
const MAX_HASH_LENGTH = 32 * 1024 * 1024;
export const EMBEDDED_GLB_PREFIX = 'data:model/gltf-binary;base64,';
export const MAX_ROOM_URL = EMBEDDED_GLB_PREFIX.length + Math.ceil(4000000 / 3) * 4;

const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
const record = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const list = value => Array.isArray(value) ? value : [];
const text = (value, limit = 90) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
const number = (value, fallback) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const key = (x, z) => `${x},${z}`;
export const isRoadTile = type => typeof type === 'string' && type.startsWith('road_');

export function townRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let hash = Math.imul(state ^ state >>> 15, 1 | state);
    hash ^= hash + Math.imul(hash ^ hash >>> 7, 61 | hash);
    return ((hash ^ hash >>> 14) >>> 0) / 4294967296;
  };
}

function normalizeRoads(tiles) {
  const byCell = new Map(tiles.map(tile => [key(tile.x, tile.z), tile]));
  for (const tile of tiles.filter(tile => isRoadTile(tile.type))) {
    const arms = GRID_DIRECTIONS.map(([dx, dz]) => isRoadTile(byCell.get(key(tile.x + dx, tile.z + dz))?.type));
    const count = arms.filter(Boolean).length;
    const directions = arms.flatMap((active, index) => active ? [index] : []);
    if (count === 4) Object.assign(tile, { type: 'road_cross', rotation: 0 });
    else if (count === 3) Object.assign(tile, { type: 'road_t', rotation: arms.indexOf(false) });
    else if (count === 2 && (directions[1] - directions[0]) % 2) {
      Object.assign(tile, { type: 'road_corner', rotation: directions[0] === 0 && directions[1] === 3 ? 3 : directions[0] });
    } else {
      Object.assign(tile, { type: 'road_straight', rotation: (directions[0] ?? tile.rotation) % 2 });
    }
  }
}

function roadComponent(start, roads) {
  const found = new Set([key(start.x, start.z)]);
  const queue = [start];
  for (const tile of queue) {
    for (const [dx, dz] of GRID_DIRECTIONS) {
      const neighborKey = key(tile.x + dx, tile.z + dz);
      if (roads.has(neighborKey) && !found.has(neighborKey)) {
        queue.push(roads.get(neighborKey));
        found.add(neighborKey);
      }
    }
  }
  return found;
}

function connectRoads(tiles, defaults, protectedCells, warnings) {
  const roads = new Map(tiles.filter(tile => isRoadTile(tile.type)).map(tile => [key(tile.x, tile.z), tile]));
  if (roads.size < 2) {
    defaults.forEach((tile, index) => {
      if (isRoadTile(tile.type)) {
        tiles[index].type = tile.type;
        roads.set(key(tile.x, tile.z), tiles[index]);
      }
    });
    warnings.push('At least two connected road tiles are required. Default roads restored.');
  }
  const byCell = new Map(tiles.map(tile => [key(tile.x, tile.z), tile]));
  const origin = roads.values().next().value;
  let connected = roadComponent(origin, roads);
  for (const [targetKey] of roads) {
    if (connected.has(targetKey)) continue;
    // Recover the shortest connection that preserves as many edited cells as possible.
    const starts = [...connected].map(cell => ({ cell, cost: 0 }));
    const frontier = [...starts];
    const best = new Map(starts.map(node => [node.cell, node]));
    while (frontier.length) {
      frontier.sort((a, b) => a.cost - b.cost);
      const current = frontier.shift();
      if (best.get(current.cell) !== current) continue;
      if (current.cell === targetKey) break;
      const tile = byCell.get(current.cell);
      for (const [dx, dz] of GRID_DIRECTIONS) {
        const neighbor = key(tile.x + dx, tile.z + dz);
        if (!byCell.has(neighbor)) continue;
        const cost = current.cost + (protectedCells.has(neighbor) ? tiles.length + 1 : 1);
        if (cost >= (best.get(neighbor)?.cost ?? Infinity)) continue;
        const next = { cell: neighbor, cost, previous: current };
        best.set(neighbor, next);
        frontier.push(next);
      }
    }
    for (let path = best.get(targetKey); path; path = path.previous) {
      const tile = byCell.get(path.cell);
      if (isRoadTile(tile.type)) continue;
      tile.type = 'road_straight';
      roads.set(path.cell, tile);
    }
    connected = roadComponent(origin, roads);
    warnings.push('Disconnected road tiles were rejoined.');
  }
}

function defaultGrid(seed, scale) {
  const size = GRID_SIZES[WORLD_SCALES.indexOf(scale)];
  const random = townRandom(seed);
  const tiles = Array.from({ length: size * size }, (_, index) => {
    const x = index % size;
    const z = Math.floor(index / size);
    const road = x % 2 === 1 || (scale !== 'single_street' && z % 2 === 1);
    return { x, z, type: road ? 'road_straight' : random() < 0.23 ? 'plaza' : 'lot_building', rotation: 0 };
  });
  const shopCells = tiles.filter(tile => !isRoadTile(tile.type));
  for (let index = shopCells.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [shopCells[index], shopCells[swap]] = [shopCells[swap], shopCells[index]];
  }
  ROOM_SLOT_IDS.forEach((slotId, index) => {
    const tile = shopCells[index];
    Object.assign(tile, { type: 'lot_shop', slotId });
  });
  normalizeRoads(tiles);
  return { width: size, height: size, tiles };
}

function safeModelUrl(value) {
  if (typeof value === 'string' && value.startsWith(EMBEDDED_GLB_PREFIX)) {
    const payload = value.slice(EMBEDDED_GLB_PREFIX.length);
    return value.length <= MAX_ROOM_URL && payload.startsWith('Z2xURg') && /^[A-Za-z0-9+/]+={0,2}$/.test(payload) ? value : '';
  }
  const url = text(value, 2048);
  if (/^blob:https?:\/\/[^\s]+$/iu.test(url)) return url;
  if (/^https?:\/\/[^\s?#]+\.glb(?:[?#][^\s]*)?$/iu.test(url)) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname && !parsed.username && !parsed.password) return url;
    } catch {
      return '';
    }
  }
  if (/^(?:\.?\/)?(?:[\w.-]+\/)*[\w.-]+\.glb$/iu.test(url) && !url.split('/').includes('..')) return url;
  return '';
}

function validPosition(value, limit, warnings, label) {
  const pos = record(value);
  if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z)) {
    warnings.push(`${label} has invalid coordinates and was removed.`);
    return null;
  }
  if (Math.abs(pos.x) > limit || Math.abs(pos.z) > limit || Math.abs(number(pos.y, 0)) > 40) {
    warnings.push(`${label} was moved inside the town bounds.`);
  }
  return { x: clamp(pos.x, -limit, limit), y: clamp(number(pos.y, 0), -2, 40), z: clamp(pos.z, -limit, limit) };
}

function uniqueById(items) {
  return [...new Map(items.map(item => [item.id, item])).values()];
}

function normalizeGrid(raw, defaults, warnings) {
  const grid = record(raw);
  if ((grid.width != null && grid.width !== defaults.width) || (grid.height != null && grid.height !== defaults.height)) {
    warnings.push('Grid dimensions were repaired for the selected scale. The largest town is 3×3 blocks.');
  }
  const tiles = defaults.tiles.map(tile => ({ ...tile }));
  const protectedCells = new Set();
  for (const update of list(grid.tiles).slice(0, MAX_COLLECTION * 2).map(record)) {
    if (!Number.isInteger(update.x) || !Number.isInteger(update.z) || update.x < 0 || update.x >= defaults.width || update.z < 0 || update.z >= defaults.height || !TILE_TYPES.includes(update.type)) {
      warnings.push('An invalid or out-of-bounds tile was ignored.');
      continue;
    }
    const index = update.z * defaults.width + update.x;
    const slotId = text(update.slotId) || defaults.tiles[index].slotId || `slot_${update.x}_${update.z}`;
    tiles[index] = { x: update.x, z: update.z, type: update.type, rotation: ((Math.round(number(update.rotation, 0)) % 4) + 4) % 4 };
    if (update.type !== defaults.tiles[index].type && !isRoadTile(update.type)) protectedCells.add(key(update.x, update.z));
    if (update.type === 'lot_shop') tiles[index].slotId = slotId;
  }
  connectRoads(tiles, defaults.tiles, protectedCells, warnings);
  const usedSlots = new Set();
  for (const tile of tiles) {
    if (tile.type !== 'lot_shop') {
      delete tile.slotId;
      continue;
    }
    const preferred = tile.slotId;
    let id = preferred;
    let suffix = 0;
    while (usedSlots.has(id)) id = `slot_${tile.x}_${tile.z}_${++suffix}`;
    if (id !== preferred) warnings.push('A duplicate room slot ID was repaired.');
    usedSlots.add(id);
    tile.slotId = id;
  }
  normalizeRoads(tiles);
  return { width: defaults.width, height: defaults.height, tiles };
}

function normalizeRoomSlots(raw, grid, baseLayout, warnings) {
  const ids = baseLayout === 'mercer_flagship'
    ? ROOM_SLOT_IDS
    : grid.tiles.filter(tile => tile.type === 'lot_shop').map(tile => tile.slotId);
  const byId = new Map(ids.map(id => [id, { id, profile: baseLayout === 'mercer_flagship' ? 'mercer_shop' : OPEN_ROOM }]));
  for (const candidate of list(raw).slice(0, MAX_COLLECTION).map(record)) {
    const id = text(candidate.id ?? candidate.slotId);
    if (!byId.has(id)) {
      warnings.push(`Unknown room slot ${id || '(empty)'} was ignored.`);
      continue;
    }
    const previous = byId.get(id);
    const profile = ['mercer_shop', 'baked_room', OPEN_ROOM].includes(candidate.profile) ? candidate.profile : previous.profile;
    const url = safeModelUrl(candidate.url ?? candidate.modelUrl);
    if ((candidate.url || candidate.modelUrl || profile === 'baked_room') && !url) {
      warnings.push(`Room slot ${id} uses the default building because its GLB URL is invalid.`);
      byId.set(id, { id, profile: OPEN_ROOM });
      continue;
    }
    const slot = { id, profile };
    if (url) slot.url = url;
    byId.set(id, slot);
  }
  return [...byId.values()];
}

function normalizeProps(raw, limit, warnings) {
  return uniqueById(list(raw).slice(0, MAX_COLLECTION).map(candidate => {
    const item = record(candidate);
    if (!PROP_TYPES.includes(item.type)) {
      warnings.push('An unsupported prop was ignored.');
      return null;
    }
    const position = validPosition(item.position ?? item, limit, warnings, 'Prop');
    if (!position) return null;
    const id = text(item.id) || `prop_${item.type}_${position.x}_${position.z}`;
    const rotation = number(item.rotation ?? item.yaw, 0) % (Math.PI * 2);
    return { id, type: item.type, ...position, rotation };
  }).filter(Boolean));
}

function normalizeZones(raw, limit, warnings) {
  return uniqueById(list(raw).slice(0, MAX_COLLECTION).map(candidate => {
    const item = record(candidate);
    const bounds = record(item.bounds ?? item);
    const hasBounds = ['minX', 'maxX', 'minZ', 'maxZ'].every(name => Number.isFinite(bounds[name]));
    const position = validPosition(hasBounds
      ? { x: bounds.minX / 2 + bounds.maxX / 2, z: bounds.minZ / 2 + bounds.maxZ / 2 }
      : item.position ?? item, limit, warnings, 'Zone');
    if (!position) return null;
    const id = text(item.id) || `zone_${position.x}_${position.z}`;
    const radius = clamp(number(item.radius, 2), 0.25, 15);
    const actions = list(item.actions ?? (item.action ? [item.action] : [])).slice(0, 12).map(action => {
      const fields = typeof action === 'string' ? { type: action } : record(action);
      return Object.fromEntries(Object.entries(fields).filter(([name, value]) => /^[a-z][\w-]{0,30}$/iu.test(name) && (
        typeof value === 'string' && value.length <= 200 || Number.isFinite(value) || typeof value === 'boolean'
      )));
    });
    return {
      id, ...position, radius,
      minX: clamp(hasBounds ? Math.min(bounds.minX, bounds.maxX) : position.x - radius, -limit, limit),
      maxX: clamp(hasBounds ? Math.max(bounds.minX, bounds.maxX) : position.x + radius, -limit, limit),
      minZ: clamp(hasBounds ? Math.min(bounds.minZ, bounds.maxZ) : position.z - radius, -limit, limit),
      maxZ: clamp(hasBounds ? Math.max(bounds.minZ, bounds.maxZ) : position.z + radius, -limit, limit),
      actions, cooldown: clamp(number(item.cooldown, 3), 0, 120),
      label: text(item.label),
    };
  }).filter(Boolean));
}

function normalizeSpawns(raw, limit, roomSlots, warnings) {
  const item = record(raw);
  const autonomousNpcs = uniqueById(list(item.autonomousNpcs).slice(0, 3).map((candidate, index) => {
    const npc = record(candidate);
    const position = npc.position || npc.x != null || npc.z != null ? validPosition(npc.position ?? npc, limit, warnings, 'NPC') : null;
    const id = text(npc.id) || `citizen_${index + 1}`;
    const destination = text(npc.targetSlotId ?? npc.preferredSlotId);
    const targetSlotId = roomSlots.some(slot => slot.id === destination) ? destination : (roomSlots.find(slot => slot.id === ROOM_SLOT_IDS[0])?.id ?? roomSlots[0]?.id ?? '');
    return { id, name: text(npc.name) || `Citizen ${index + 1}`, targetSlotId, ...(position ? { ...position } : {}) };
  }));
  const requested = number(item.trafficCount, 6);
  const trafficCount = clamp(Math.round(requested), 0, 16);
  if (requested !== trafficCount) warnings.push('Traffic count was adjusted to the range 0–16.');
  const player = item.player ? validPosition(item.player, limit, warnings, 'Player spawn') : null;
  return { trafficCount, autonomousNpcs, ...(player ? { player } : {}) };
}

function validate(raw = {}) {
  const item = record(raw);
  const warnings = [];
  const metadata = record(item.meta);
  const rawSeed = metadata.seed ?? item.seed;
  const seed = clamp(Math.trunc(number(rawSeed, DEFAULT_SEED)), 0, 4294967295);
  if (rawSeed != null && seed !== rawSeed) warnings.push('Invalid seed was repaired.');
  const baseLayout = BASE_LAYOUTS.includes(item.baseLayout) ? item.baseLayout : 'generated';
  if (item.baseLayout != null && baseLayout !== item.baseLayout) warnings.push('Unknown base layout. A generated town was selected.');
  const scale = baseLayout === 'mercer_flagship' ? 'single_street' : WORLD_SCALES.includes(item.scale)
    ? item.scale : /[4-9]\d*\s*[x×]\s*\d+|\d{2,}\s*[x×]\s*\d+/iu.test(text(item.scale)) || number(record(item.grid).width, 0) > 7 || number(record(item.grid).height, 0) > 7 ? 'town_3x3' : 'single_street';
  if (item.scale != null && scale !== item.scale) warnings.push(`Town scale was repaired to ${scale}. The largest town is 3×3 blocks.`);
  const theme = TOWN_THEME_IDS.includes(item.theme) ? item.theme : TOWN_THEME_IDS[0];
  if (item.theme != null && theme !== item.theme) warnings.push('Unknown town theme. New York Neon Dusk was selected.');
  const weatherPreset = WORLD_WEATHERS.includes(item.weatherPreset) ? item.weatherPreset : TOWN_THEMES[theme].weatherPreset;
  if (item.weatherPreset != null && weatherPreset !== item.weatherPreset) warnings.push('Unknown weather preset. The theme default was selected.');
  const grid = normalizeGrid(item.grid, defaultGrid(seed, scale), warnings);
  const roomSlots = normalizeRoomSlots(item.roomSlots, grid, baseLayout, warnings);
  const limit = baseLayout === 'mercer_flagship' ? 44 : grid.width * GRID_TILE_SIZE / 2 - 0.2;
  const blueprint = {
    schema: WORLD_BLUEPRINT_SCHEMA,
    meta: { seed, ...(text(metadata.name) ? { name: text(metadata.name) } : {}) },
    baseLayout, scale, theme, weatherPreset, grid, roomSlots,
    props: normalizeProps(item.props, limit, warnings),
    zones: normalizeZones(item.zones, limit, warnings),
    spawns: normalizeSpawns(item.spawns, limit, roomSlots, warnings),
  };
  return { blueprint, warnings: [...new Set(warnings)] };
}

export function validateAndRepairBlueprint(raw) {
  try {
    if (typeof raw === 'string') return validate(JSON.parse(raw));
    return validate(raw);
  } catch {
    return { blueprint: validate().blueprint, warnings: ['Invalid world blueprint. A default town was generated.'] };
  }
}

function encodeUtf8(value) {
  const bytes = new TextEncoder().encode(value);
  if (bytes.toBase64) return bytes.toBase64({alphabet:'base64url',omitPadding:true});
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');

}

function decodeUtf8(value) {
  if (Uint8Array.fromBase64) return new TextDecoder('utf-8', {fatal:true}).decode(Uint8Array.fromBase64(value,{alphabet:'base64url'}));
  const bytes = atob(value.replace(/-/gu, '+').replace(/_/gu, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes, character => character.charCodeAt(0)));
}

export function encodeBlueprintToHash(raw) {
  const { blueprint } = validateAndRepairBlueprint(raw);
  const { baseLayout, scale, theme, meta, weatherPreset, grid, roomSlots, props, zones, spawns } = blueprint;
  const baseline = validate({ baseLayout, scale, theme, meta: { seed: meta.seed } }).blueprint;
  const differs = (left, right) => JSON.stringify(left) !== JSON.stringify(right);
  const tiles = grid.tiles.filter((tile, index) => differs(tile, baseline.grid.tiles[index]));
  const delta = {};
  if (meta.name) delta.n = meta.name;
  if (weatherPreset !== baseline.weatherPreset) delta.w = weatherPreset;
  if (tiles.length) delta.g = tiles;
  if (differs(roomSlots, baseline.roomSlots)) delta.r = roomSlots;
  if (props.length) delta.p = props;
  if (zones.length) delta.z = zones;
  if (differs(spawns, baseline.spawns)) delta.s = spawns;
  const base = ['1', meta.seed.toString(36), BASE_LAYOUTS.indexOf(baseLayout), WORLD_SCALES.indexOf(scale), TOWN_THEME_IDS.indexOf(theme)].join('.');
  return Object.keys(delta).length ? `${base}.${encodeUtf8(JSON.stringify(delta))}` : base;
}

export function decodeBlueprintFromHash(hash) {
  if (typeof hash !== 'string') return null;
  let raw = hash.trim().replace(/^#?bp=/u, '');
  if (raw.startsWith('#')) raw = raw.slice(1);
  if (raw.length > MAX_HASH_LENGTH) return null;
  const match = /^1\.([0-9a-z]{1,7})\.([01])\.([0-3])\.([0-3])(?:\.([\w-]+))?$/u.exec(raw);
  if (!match) return null;
  try {
    const [, seedText, layoutIndex, scaleIndex, themeIndex, encodedDelta] = match;
    const seed = parseInt(seedText, 36);
    if (seed > 4294967295) return null;
    const delta = encodedDelta ? record(JSON.parse(decodeUtf8(encodedDelta))) : {};
    return validate({
      meta: { seed, name: delta.n },
      baseLayout: BASE_LAYOUTS[layoutIndex], scale: WORLD_SCALES[scaleIndex], theme: TOWN_THEME_IDS[themeIndex],
      weatherPreset: delta.w, grid: { tiles: delta.g }, roomSlots: delta.r, props: delta.p, zones: delta.z, spawns: delta.s,
    }).blueprint;
  } catch {
    return null;
  }
}

export const BUILTIN_BLUEPRINTS = Object.freeze(Object.fromEntries(TOWN_THEME_IDS.map((theme, index) => [
  theme, validate({ meta: { seed: [42, 73, 314, 108][index], name: TOWN_THEMES[theme].label.en }, scale: ['single_street', 'district_2x2', 'crossroads', 'town_3x3'][index], theme }).blueprint,
])));
