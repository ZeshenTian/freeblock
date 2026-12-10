import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  WORLD_SCALES,
  validateAndRepairBlueprint,
  decodeBlueprintFromHash,
} from '../client/world/world-blueprint.js';
import { TOWN_THEMES } from '../client/world/town-themes.js';
import { loadWorldCatalog } from '../client/world/world-catalog.js';
import { compileTown } from './studio-world.js';
import { createStudioLighting } from './studio-lighting.js';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector('#viewport');
const hud = document.createElement('main');
hud.id = 'studio';
document.body.replaceChildren(canvas, hud);
hud.innerHTML = `<header><a href="?mode=play">FreeBlock ↗</a><strong>World Studio</strong>
<button data-id="view"></button><button data-id="lang"></button><button data-id="fold"></button></header>
<section class="studio-tools"><select data-id="preset"></select><select data-id="scale"></select><select data-id="theme"></select>
<select data-id="weather"></select><button data-id="seed"></button><select data-id="slot"></select><select data-id="catalog"></select>
<button data-id="room"></button><button data-id="export"></button></section>
<input hidden type="file" accept=".glb" data-id="file"><output aria-live="polite"></output>
<span class="studio-cross" hidden>+</span><span class="studio-help" hidden></span><span class="studio-context" hidden></span>`;
const el = (id) => hud.querySelector('[data-id="' + id + '"]');
const state = { lang: params.get('lang') === 'zh' ? 'zh' : 'en', view: 'build', fold: false, ghost: false };
const tr = (en, zh) => (state.lang === 'zh' ? zh : en);
const weathers = {
  day_clear: ['Clear day', '晴天'],
  golden_afternoon: ['Golden hour', '金色午后'],
  dusk_wet: ['Wet dusk', '湿路黄昏'],
  night_rain: ['Night rain', '雨夜'],
  neon_blaze: ['Neon night', '霓虹夜'],
  snow_blizzard: ['Blizzard', '暴雪'],
};
const scene = new Scene();
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
const lighting = createStudioLighting(renderer, scene);
const camera = new PerspectiveCamera(54, 1, 0.08, 800);
const orbit = new OrbitControls(camera, canvas);
orbit.maxPolarAngle = Math.PI * 0.49;
const position = new Vector3(),
  keys = new Set(),
  localUrls = new Set();
const catalog = await loadWorldCatalog();
let world,
  blueprint,
  ticket = 0,
  yaw = 0,
  pitch = 0,
  message = '',
  messageTimer,
  helpUntil = 0,
  loading = false,
  closed = false;
let slotId,
  context = '',
  previousTime = 0,
  hudClock = 0;

function notify(value) {
  message = value;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => {
    message = '';
    sync();
  }, 5500);
  sync();
}
function options(id, values, labels, value, label) {
  const input = el(id),
    signature = JSON.stringify([values, labels]);
  if (input.dataset.options !== signature) {
    input.replaceChildren(...values.map((v, i) => new Option(labels[i], v)));
    input.dataset.options = signature;
  }
  input.value = value ?? '';
  input.ariaLabel = label;
  input.title = label;
}
function sync() {
  const play = state.view === 'play',
    bp = blueprint;
  document.documentElement.lang = state.lang;
  hud.hidden = params.get('hud') === '0';
  orbit.enabled = !play;
  hud.querySelector('.studio-tools').hidden = state.fold || play || !bp;
  hud.querySelector('.studio-cross').hidden = !play;
  hud.querySelector('header a').href = '?mode=play&lang=' + state.lang;
  el('view').textContent = play ? tr('Build', '建造') : tr('Play ▸', '游玩 ▸');
  el('view').disabled = !world;
  el('lang').textContent = tr('中文', 'EN');
  el('fold').textContent = state.fold ? tr('Expand', '展开') : tr('Fold', '折叠');
  el('fold').hidden = play;
  el('fold').ariaExpanded = String(!state.fold);
  hud.querySelector('output').textContent = loading ? tr('Loading town…', '正在载入街区…') : message;
  const help = hud.querySelector('.studio-help'),
    badge = hud.querySelector('.studio-context');
  help.textContent = world?.vehicle.driving
    ? tr(
        'WASD drive · Space brake · L lights · H horn · E exit',
        'WASD 驾驶 · 空格刹车 · L 大灯 · H 鸣笛 · E 下车',
      )
    : tr(
        'WASD move · Click to look · E drive · F interact · G fly',
        'WASD 行走 · 点击环顾 · E 驾驶 · F 互动 · G 航拍',
      );
  help.hidden = !play;
  help.classList.toggle('faded', performance.now() > helpUntil);
  badge.textContent = context;
  badge.hidden = !play || !context;
  if (!bp) return;
  el('seed').textContent = tr('Shuffle', '换种子') + ' · ' + bp.meta.seed;
  el('room').textContent = tr('Upload .glb', '上传 .glb');
  el('export').textContent = tr('Export', '导出');
  options(
    'preset',
    ['', ...catalog.presets.map((p) => p.id)],
    [tr('Scene presets', '精选场景预设'), ...catalog.presets.map((p) => p.label[state.lang])],
    bp.presetId,
    tr('Scene presets', '精选场景预设'),
  );
  options(
    'scale',
    WORLD_SCALES,
    [tr('Single street', '单街'), tr('Crossroads', '十字路口'), '2 × 2', '3 × 3'],
    bp.scale,
    tr('Scale', '规模'),
  );
  options(
    'theme',
    Object.keys(TOWN_THEMES),
    Object.values(TOWN_THEMES).map((t) => t.label[state.lang]),
    bp.theme,
    tr('Theme', '皮肤'),
  );
  const climates = Object.keys(weathers);
  if (!climates.includes(bp.weatherPreset)) climates.push(bp.weatherPreset);
  options(
    'weather',
    climates,
    climates.map((w) => (weathers[w] ? tr(...weathers[w]) : w)),
    bp.weatherPreset,
    tr('Weather', '天气'),
  );
  const slots = world.roomSlots;
  if (!slots.some((s) => s.id === slotId)) slotId = slots[0]?.id;
  options(
    'slot',
    slots.map((s) => s.id),
    slots.map((s) => catalog.rooms.find((r) => r.defaultSlot === s.id)?.label[state.lang] ?? s.id),
    slotId,
    tr('Room slot', '房间槽位'),
  );
  const spec = bp.roomSlots.find((s) => s.id === slotId);
  const binding =
    spec?.profile === 'procedural'
      ? 'procedural_shop'
      : catalog.rooms.find((r) => r.url && r.url === (spec?.url ?? slots.find((s) => s.id === slotId)?.url))
          ?.id;
  options(
    'catalog',
    ['', ...catalog.rooms.map((r) => r.id)],
    [tr('Room library', '房间库'), ...catalog.rooms.map((r) => r.label[state.lang])],
    binding,
    tr('Room library', '房间库'),
  );
}
function overview() {
  const preset = catalog.presets.find((p) => p.id === blueprint.presetId);
  if (preset) {
    camera.position.fromArray(preset.heroCamera.position);
    orbit.target.fromArray(preset.heroCamera.target);
  } else {
    const b = world.walkBounds,
      span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
    orbit.target.set((b.minX + b.maxX) / 2, 2, (b.minZ + b.maxZ) / 2);
    camera.position.copy(orbit.target).addScaledVector(new Vector3(0.48, 0.66, 0.74), span);
  }
  orbit.update();
}
function collectUrls() {
  for (const url of localUrls)
    if (!blueprint.roomSlots.some((s) => s.url === url)) {
      URL.revokeObjectURL(url);
      localUrls.delete(url);
    }
}
async function rebuild(raw, requiredSlot) {
  const own = ++ticket;
  const { blueprint: bp, warnings } = validateAndRepairBlueprint(raw);
  loading = true;
  sync();
  let next;
  try {
    next = await compileTown(bp, (text) => warnings.push(text), { requiredSlot, language: state.lang });
  } finally {
    if (ticket === own) {
      loading = false;
      sync();
    }
  }
  if (closed || ticket !== own) {
    next.dispose();
    return;
  }
  const previous = world;
  world = next;
  blueprint = bp;
  scene.add(next.root);
  previous?.dispose();
  const car = world.vehicle;
  position.copy(car.position);
  position.x += Math.cos(car.yaw) * 2.5;
  position.z -= Math.sin(car.yaw) * 2.5;
  if (bp.spawns.player) position.copy(bp.spawns.player);
  position.y = world.walking.floorAt(position.x, position.z, 0.4, 1.2);
  if (!Number.isFinite(position.y) || world.walking.blocks(position)) position.copy(world.spawn);
  yaw = Math.atan2(position.x - car.position.x, position.z - car.position.z);
  pitch = 0;
  state.ghost = false;
  context = '';
  keys.clear();
  lighting.set(world, bp.weatherPreset);
  overview();
  collectUrls();
  sync();
  if (warnings.length) notify(warnings.join(' · '));
  return getState();
}
function generate(opts = {}) {
  return rebuild({ ...opts, meta: { ...opts.meta, seed: opts.seed ?? opts.meta?.seed ?? 42 } });
}
function getState() {
  return {
    ...state,
    driving: world?.vehicle.driving,
    blueprint: structuredClone(blueprint),
    player: position.toArray(),
    yaw,
    stats: world?.stats,
    landmarks: world?.landmarks.map(({ id, position }) => ({
      id,
      position,
      visible: world.root.getObjectByName(id)?.visible,
    })),
    interactables: world?.interactables
      .filter((i) => !i.fallback || i.fallback.visible)
      .map(({ id, type, position, seat }) => ({ id, type, position, seat })),
    loadedRooms: world?.rooms.values().map((r) => ({
      id: r.slot.id,
      profile: r.profile,
      entry: r.entry,
      floors: r.floorMeshes.length,
      affordances: r.affordances.summary,
    })),
    roomSlots: world?.roomSlots.map(({ id, x, z, yaw }) => ({ id, x, z, yaw })),
    traffic: world?.traffic.stats(),
  };
}
function vehicleState() {
  const car = world.vehicle,
    beam = car.group.getObjectByProperty('isSpotLight', true);
  return {
    position: car.position.toArray(),
    yaw: car.yaw,
    driving: car.driving,
    speed: car.speed,
    lights: car.lights,
    spotlight: beam?.intensity ?? 0,
    beaconVisible: car.group.getObjectByName('Player vehicle interactive indicator')?.visible,
    canBoard: car.canBoard(position),
  };
}
function setView(view) {
  if (!world || !['play', 'build'].includes(view)) return;
  state.view = view;
  context = '';
  helpUntil = performance.now() + 6500;
  keys.clear();
  if (view === 'build') {
    document.exitPointerLock?.();
    if (world.vehicle.driving) applyPose(world.vehicle.forceExit());
    if (world.ambient.seated) applyPose(world.ambient.trigger(position));
    state.ghost = false;
    overview();
  }
  sync();
}
function applyPose(result) {
  if (result?.position) {
    position.copy(result.position);
    if (Number.isFinite(result.yaw)) yaw = result.yaw;
    pitch = 0;
  }
}
function interact() {
  if (state.view !== 'play' || world.vehicle.driving || state.ghost) return null;
  const result = world.ambient.trigger(position);
  applyPose(result);
  refreshContext();
  return result;
}
function setWeather(preset) {
  if (!Object.hasOwn(weathers, preset)) throw Error('Unknown weather');
  blueprint.weatherPreset = preset;
  lighting.set(world, preset);
  sync();
  return lighting.getState();
}
function applyScenePreset(id) {
  const preset = catalog.presets.find((p) => p.id === id);
  if (!preset) throw Error('Unknown scene preset');
  return rebuild(preset.blueprint);
}
function attachRoomToSlot(id, url, profile = 'baked_room') {
  if (!world.roomSlots.some((s) => s.id === id)) throw Error('Unknown room slot');
  return rebuild(
    { ...blueprint, roomSlots: [...blueprint.roomSlots.filter((s) => s.id !== id), { id, url, profile }] },
    id,
  );
}
function attachCatalogRoom(id, catalogId) {
  const room = catalog.rooms.find((r) => r.id === catalogId);
  if (!room) throw Error('Unknown catalog room');
  return attachRoomToSlot(id, room.url, room.profile);
}
function launch(action) {
  Promise.resolve()
    .then(action)
    .catch((e) => notify(e.message));
}
function newPlan(changes) {
  return generate({
    seed: blueprint.meta.seed,
    theme: blueprint.theme,
    scale: blueprint.scale,
    baseLayout: changes.scale ? 'generated' : blueprint.baseLayout,
    weatherPreset: changes.theme ? undefined : blueprint.weatherPreset,
    roomSlots: blueprint.roomSlots,
    ...changes,
  });
}
for (const id of ['theme', 'scale']) el(id).onchange = () => launch(() => newPlan({ [id]: el(id).value }));
el('seed').onclick = () =>
  launch(() => newPlan({ seed: crypto.getRandomValues(new Uint32Array(1))[0] % 100000 }));
el('preset').onchange = () => {
  if (el('preset').value) launch(() => applyScenePreset(el('preset').value));
};
el('weather').onchange = () => setWeather(el('weather').value);
el('slot').onchange = () => {
  slotId = el('slot').value;
  sync();
};
el('catalog').onchange = () => {
  if (el('catalog').value) launch(() => attachCatalogRoom(slotId, el('catalog').value));
};
el('lang').onclick = () => {
  state.lang = tr('zh', 'en');
  refreshContext();
  sync();
};
el('fold').onclick = () => {
  state.fold = !state.fold;
  sync();
};
el('view').onclick = () => {
  setView(state.view === 'play' ? 'build' : 'play');
  el('view').blur();
};
el('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json' }));
  a.download = 'world.blueprint.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
async function upload(file) {
  if (!file || !file.name.toLowerCase().endsWith('.glb') || file.size > 4_000_000)
    throw Error(tr('Choose a GLB up to 4 MB', '请选择 4 MB 以内的 GLB'));
  const url = URL.createObjectURL(file);
  localUrls.add(url);
  try {
    await attachRoomToSlot(slotId, url);
  } catch (e) {
    URL.revokeObjectURL(url);
    localUrls.delete(url);
    throw e;
  }
}
el('room').onclick = () => el('file').click();
el('file').onchange = () => {
  const file = el('file').files[0];
  el('file').value = '';
  if (file) launch(() => upload(file));
};
canvas.ondragover = (e) => e.preventDefault();
canvas.ondrop = (e) => {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (state.view === 'build') launch(() => upload(file));
};
canvas.onclick = () => {
  if (state.view === 'play') canvas.requestPointerLock()?.catch(() => {});
};
addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return;
  yaw -= e.movementX * 0.002;
  pitch = Math.max(-1.3, Math.min(1.3, pitch - e.movementY * 0.002));
});
addEventListener('blur', () => keys.clear());
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('keydown', (e) => {
  if (!world || e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey) return;
  if (state.view === 'build' && ['KeyW', 'KeyG', 'KeyE'].includes(e.code)) setView('play');
  if (state.view !== 'play') return;
  if (e.code === 'Space') e.preventDefault();
  keys.add(e.code);
  if (e.repeat) return;
  const car = world.vehicle;
  if (e.code === 'KeyE' && !state.ghost && !world.ambient.seated) applyPose(car.toggle(position));
  if (e.code === 'KeyG' && !car.driving && !world.ambient.seated) state.ghost = !state.ghost;
  if (e.code === 'KeyL') car.toggleLights();
  if (e.code === 'KeyH') car.honk();
  if (e.code === 'KeyF') interact();
  refreshContext();
  sync();
});
function refreshContext() {
  if (!world) return;
  let next = '';
  if (state.view === 'play' && !state.ghost && !world.vehicle.driving) {
    const seat = world.ambient.seated;
    const target = world.ambient.nearest(position);
    const labels = {
      bench: tr('[F] Sit', '[F] 坐下休息'),
      bank_alarm: tr('[F] Bank alarm', '[F] 银行警报'),
      bar_music: tr('[F] Play jazz', '[F] 酒吧音乐'),
      shop_bell: tr('[F] Ring bell', '[F] 店门铃'),
    };
    if (seat) next = tr('[F] Stand up', '[F] 起身');
    else if (world.vehicle.canBoard(position)) next = tr('[E] Drive the red coupe', '[E] 驾驶红跑车');
    else next = labels[target?.type] ?? '';
  }
  const feedback = world.ambient.getState().feedback;
  if (state.view === 'play' && feedback) next = feedback.label[state.lang];
  context = next;
  sync();
}
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
function walk(dt) {
  if (!world.ambient.seated) {
    const forward = axis('KeyW', 'KeyS'),
      side = axis('KeyD', 'KeyA'),
      step = (dt * (state.ghost ? 12 : 4.2)) / Math.max(1, Math.hypot(forward, side));
    const advance = (x, z) => {
      const b = world.walkBounds;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return;
      if (state.ghost) {
        position.x = x;
        position.z = z;
        return;
      }
      const y = world.walking.floorAt(x, z, position.y + 0.35, 1);
      if (Number.isFinite(y) && !world.walking.blocks({ x, y, z }) && !world.traffic.isBlocked(x, z, 0.28))
        position.set(x, y, z);
    };
    if (forward || side) {
      advance(position.x + (-Math.sin(yaw) * forward + Math.cos(yaw) * side) * step, position.z);
      advance(position.x, position.z + (-Math.cos(yaw) * forward - Math.sin(yaw) * side) * step);
    }
    if (state.ghost) position.y = Math.max(0, position.y + dt * 10 * axis('Space', 'ShiftLeft'));
    else if (!Number.isFinite(world.walking.floorAt(position.x, position.z, position.y + 0.35, 1)))
      position.y = world.walking.floorAt(position.x, position.z, world.walkBounds.maxY, 100) || 0;
  }
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pitch, yaw, 0);
  camera.position.copy(position);
  camera.position.y += world.ambient.seated ? 1 : 1.65;
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
sync();
renderer.setAnimationLoop((time) => {
  const dt = Math.min(0.08, (time - previousTime) / 1000);
  previousTime = time;
  if (!world) return;
  const play = state.view === 'play',
    car = world.vehicle;
  car.tick(dt, {
    playerPosition: play ? position : null,
    throttle: axis('KeyW', 'KeyS'),
    steer: axis('KeyA', 'KeyD'),
    brake: keys.has('Space'),
    locked: !play,
  });
  if (play && car.driving) {
    position.copy(car.position);
    yaw = car.yaw + Math.PI;
    camera.position.set(
      position.x - 5 * Math.sin(car.yaw),
      position.y + 2.8,
      position.z - 5 * Math.cos(car.yaw),
    );
    camera.lookAt(position.x + Math.sin(car.yaw) * 2, position.y + 1, position.z + Math.cos(car.yaw) * 2);
  } else if (play) walk(dt);
  world.ambient.tick(dt, position, state.lang);
  const people = world.ambient.residents().slice();
  if (play && !state.ghost && !car.driving) people.push(position);
  world.traffic.step(dt, car.dynamicEntity(), people);
  hudClock -= dt;
  if (hudClock <= 0) {
    world.updateSignals(world.traffic.stats().signals);
    refreshContext();
    hudClock = 0.2;
  }
  lighting.step(dt, camera);
  world.rooms.updateDetail(camera);
  renderer.render(scene, camera);
});
window.__freeblockDebug = {
  getStudioState: getState,
  setStudioSubMode: setView,
  generateTown: generate,
  applyScenePreset,
  setWeather,
  attachRoomToSlot,
  attachCatalogRoom,
  getLightingState: () => lighting.getState(),
  getVehicleState: vehicleState,
  getAmbientState: () => world.ambient.getState(),
  triggerNearestInteraction: interact,
  setPlayerPose({ x, z, yaw: facing = yaw }) {
    const b = world.walkBounds,
      y = world.walking.floorAt(x, z, 0.4, 1);
    if (
      ![x, y, z, facing].every(Number.isFinite) ||
      x < b.minX ||
      x > b.maxX ||
      z < b.minZ ||
      z > b.maxZ ||
      world.walking.blocks({ x, y, z })
    )
      return false;
    position.set(x, y, z);
    yaw = facing;
    pitch = 0;
    return true;
  },
  routeBetween: (start, end) => world.grid.route(start, end),
  getRenderStats: () => ({ ...world?.stats, calls: renderer.info.render.calls, ...renderer.info.memory }),
};
addEventListener('pagehide', (e) => {
  if (e.persisted) return;
  closed = true;
  renderer.setAnimationLoop(null);
  world?.dispose();
  orbit.dispose();
  lighting.dispose();
  renderer.dispose();
  clearTimeout(messageTimer);
  localUrls.forEach((url) => URL.revokeObjectURL(url));
});
const shared = decodeBlueprintFromHash(location.hash || params.get('bp') || '');
const preset = catalog.presets.find((p) => p.id === params.get('preset'));
await generate(
  shared ??
    preset?.blueprint ?? {
      seed: Number(params.get('seed') || 42),
      theme: params.get('theme') || 'ny_neon_dusk',
      scale: params.get('scale') || 'crossroads',
      weatherPreset: params.get('weather') ?? undefined,
    },
);
if (!shared && !preset && !['scale', 'seed', 'theme'].some((key) => params.has(key))) {
  const mark = world.landmarks[0].position;
  camera.position.set(-2.6, 3.8, 12);
  orbit.target.set(mark.x, 3.6, mark.z);
  orbit.update();
}
if (catalog.warnings.length) notify(catalog.warnings.join(' · '));
