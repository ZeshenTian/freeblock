import { encodeBlueprintToHash, validateAndRepairBlueprint, MAX_ROOM_URL, TILE_TYPES } from './world-blueprint.js';
import { TOWN_THEMES } from './town-themes.js';

const MAX_HISTORY = 40;
const MAX_OPS = 64;
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const identifier = (value) => typeof value === 'string' && value.length > 0 && value.length <= 90;
const clone = (value) => structuredClone(value);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const scalars = {
  set_seed: ['seed', (value) => typeof value === 'number'],
  set_scale: ['scale', (value) => typeof value === 'string' && value.length <= 90],
  set_theme: ['theme', identifier],
  set_weather: ['weatherPreset', identifier],
  set_base_layout: ['baseLayout', identifier],
  set_traffic_count: ['trafficCount', (value) => typeof value === 'number'],
};

function getScalar(operation, key) {
  return operation.value ?? operation[key] ?? (key === 'weatherPreset' ? operation.weather : undefined);
}

export function validatePatchOps(ops) {
  if (!Array.isArray(ops) || ops.length === 0 || ops.length > MAX_OPS) {
    return ['A patch must contain between 1 and 64 operations.'];
  }
  return ops.flatMap((operation, index) => {
    if (!record(operation) || typeof operation.op !== 'string') return [`Operation ${index + 1} has no command.`];
    const { op } = operation;
    const numeric = (value) => typeof value === 'number';
    const coords = (entry) => record(entry) && numeric(entry.x) && numeric(entry.z);
    let valid = false;
    if (Object.hasOwn(scalars, op)) {
      const [key, accepts] = scalars[op];
      valid = accepts(getScalar(operation, key));
    } else if (op === 'set_tile') valid = coords(operation) && TILE_TYPES.includes(operation.type);
    else if (op === 'attach_room') {
      valid = identifier(operation.slotId) && typeof operation.url === 'string' && operation.url.length <= MAX_ROOM_URL
        && ['mercer_shop', 'baked_room', 'procedural'].includes(operation.profile ?? 'baked_room');
    } else if (op === 'place_prop') {
      const prop = operation.prop ?? operation;
      valid = identifier(prop.type) && coords(prop.position ?? prop);
    } else if (op === 'remove_prop' || op === 'remove_zone') valid = identifier(operation.id);
    else if (op === 'add_zone') {
      const zone = operation.zone ?? operation;
      const bounds = zone.bounds ?? zone;
      valid = coords(zone.position ?? zone) || ['minX', 'maxX', 'minZ', 'maxZ'].every(name => numeric(bounds[name]));
    } else if (op === 'spawn_npc') {
      const npc = operation.npc ?? operation;
      valid = record(npc) && (!npc.position || coords(npc.position));
    }
    return valid ? [] : [`Operation ${index + 1} has an invalid ${op} command or fields.`];
  });
}

function upsert(target, entry) {
  const index = entry.id ? target.findIndex((existing) => existing.id === entry.id) : -1;
  if (index === -1) target.push(entry);
  else target[index] = entry;
}

function authoredTiles(blueprint) {
  const { baseLayout, theme, meta, scale } = blueprint;
  const defaults = validateAndRepairBlueprint({ baseLayout, theme, meta, scale }).blueprint.grid.tiles;
  return blueprint.grid.tiles.filter((tile, index) => !same(tile, defaults[index]));
}

function patchBlueprint(value, operations) {
  const next = clone(value);
  let relayout = false;
  let tiles = next.grid.tiles;
  for (const operation of operations) {
    const { op } = operation;
    if (Object.hasOwn(scalars, op)) {
      const [key] = scalars[op];
      const value = getScalar(operation, key);
      if (!relayout && (
        op === 'set_scale' && value !== next.scale || op === 'set_seed' && value !== next.meta.seed
        || op === 'set_base_layout' && value !== next.baseLayout
      )) {
        relayout = true;
        tiles = authoredTiles(next);
      }
      if (op === 'set_seed') next.meta.seed = value;
      else if (op === 'set_traffic_count') next.spawns.trafficCount = value;
      else {
        if (op === 'set_theme' && Object.hasOwn(TOWN_THEMES, value) && next.weatherPreset === TOWN_THEMES[next.theme]?.weatherPreset) {
          next.weatherPreset = TOWN_THEMES[value].weatherPreset;
        }
        if (op === 'set_base_layout' && value !== next.baseLayout) {
          // Keep custom room attachments, and let the new base supply its own default profile.
          next.roomSlots = next.roomSlots.filter((slot) => slot.url);
        }
        next[key] = value;
      }
    } else if (op === 'set_tile') {
      const { x, z, type, rotation, slotId } = operation;
      const edit = { x, z, type, rotation, slotId };
      const index = tiles.findIndex(tile => tile.x === x && tile.z === z);
      if (index === -1) tiles.push(edit);
      else tiles[index] = edit;
    } else if (op === 'attach_room') {
      upsert(next.roomSlots, { id: operation.slotId, profile: operation.profile ?? 'baked_room', url: operation.url });
    } else if (op === 'place_prop') {
      upsert(next.props, operation.prop ?? operation);
    } else if (op === 'remove_prop') {
      next.props = next.props.filter((prop) => prop.id !== operation.id);
    } else if (op === 'add_zone') {
      upsert(next.zones, operation.zone ?? operation);
    } else if (op === 'remove_zone') {
      next.zones = next.zones.filter((zone) => zone.id !== operation.id);
    } else if (op === 'spawn_npc') {
      const npc = operation.npc ?? operation;
      upsert(next.spawns.autonomousNpcs, { ...npc, id: npc.id || `citizen_${next.spawns.autonomousNpcs.length + 1}` });
    }
  }
  next.grid = relayout ? { tiles } : { ...next.grid, tiles };
  return validateAndRepairBlueprint(next);
}

export function createWorldController(initialBlueprint, { getUrl = () => globalThis.location?.href } = {}) {
  let blueprint = validateAndRepairBlueprint(initialBlueprint).blueprint;
  const past = [];
  const future = [];
  const listeners = new Set();

  function receipt(applied, warnings, source) {
    return { applied, warnings: [...warnings], blueprint: clone(blueprint), source, canUndo: past.length > 0, canRedo: future.length > 0 };
  }

  function publish(warnings, source) {
    for (const listener of listeners) listener(receipt(true, warnings, source));
    return receipt(true, warnings, source);
  }

  function commit(next, warnings, source) {
    if (same(next, blueprint)) return receipt(false, warnings, source);
    past.push(blueprint);
    if (past.length > MAX_HISTORY) past.shift();
    future.length = 0;
    blueprint = next;
    return publish(warnings, source);
  }

  return {
    applyPatch(ops, { source = 'patch' } = {}) {
      const errors = validatePatchOps(ops);
      if (errors.length) return receipt(false, errors, source);
      const { blueprint: next, warnings } = patchBlueprint(blueprint, ops);
      return commit(next, warnings, source);
    },
    undo() {
      if (!past.length) return receipt(false, [], 'undo');
      future.push(blueprint);
      blueprint = past.pop();
      return publish([], 'undo');
    },
    redo() {
      if (!future.length) return receipt(false, [], 'redo');
      past.push(blueprint);
      blueprint = future.pop();
      return publish([], 'redo');
    },
    importBlueprint(raw, { source = 'import' } = {}) {
      let parsed = raw;
      if (typeof raw === 'string') {
        try { parsed = JSON.parse(raw); }
        catch { return receipt(false, ['The blueprint JSON is invalid.'], source); }
      }
      if (!record(parsed)) return receipt(false, ['A blueprint must be a JSON object.'], source);
      const { blueprint: next, warnings } = validateAndRepairBlueprint(parsed);
      return commit(next, warnings, source);
    },
    exportBlueprint() { return clone(blueprint); },
    getState() { return { blueprint: clone(blueprint), canUndo: past.length > 0, canRedo: future.length > 0 }; },
    toShareUrl(raw = getUrl()) {
      const hash = `bp=${encodeBlueprintToHash(blueprint)}`;
      if (!raw) return `#${hash}`;
      const url = new URL(raw);
      url.searchParams.set('mode', 'studio');
      for (const key of ['bp', 'seed', 'scale', 'theme', 'baseLayout']) url.searchParams.delete(key);
      url.hash = hash;
      return url.href;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
