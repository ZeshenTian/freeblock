import {
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { validateAndRepairBlueprint, decodeBlueprintFromHash } from '../client/world/world-blueprint.js';
import { compileTown } from './studio-world.js';

import { createWeatherField } from './studio-weather.js';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector('#viewport');
const hud = document.createElement('main');
hud.id = 'studio';
document.body.replaceChildren(canvas, hud);
hud.innerHTML = `<header><a href="?mode=play">FreeBlock ↗</a><strong>World Studio</strong>
<button data-id="view"></button><button data-id="lang"></button><button data-id="fold"></button></header>
<section class="studio-tools"><select data-id="scale"></select><select data-id="theme"></select><select data-id="layout"></select>
<button data-id="seed"></button><select data-id="slot"></select><button data-id="room"></button><button data-id="export"></button></section>
<input hidden type="file" accept=".glb" data-id="file"><output aria-live="polite"></output><span class="studio-cross" hidden>+</span>`;
const el = (id) => hud.querySelector('[data-id="' + id + '"]');
const state = {
  lang: params.get('lang') === 'zh' ? 'zh' : 'en',
  view: 'build',
  fold: false,
  driving: false,
  ghost: false,
};
const tr = (en, zh) => (state.lang === 'zh' ? zh : en);
const scales = ['single_street', 'crossroads', 'district_2x2', 'town_3x3'];
const themes = ['ny_neon_dusk', 'tokyo_shibuya_rain', 'sunlit_coastal', 'neon_chinatown'];
const scene = new Scene();
const weather = createWeatherField(scene);
const light = new HemisphereLight(0xfff6ef, 0xb2c0c9, 2.2);
const sun = new DirectionalLight(0xffe0b4, 2.6);
sun.position.set(-45, 65, 30);
scene.add(light, sun);
const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
const camera = new PerspectiveCamera(54, 1, 0.08, 800);
const orbit = new OrbitControls(camera, canvas);
orbit.maxPolarAngle = Math.PI * 0.48;
const position = new Vector3(),
  keys = new Set();
let world,
  blueprint,
  ticket = 0,
  yaw = 0,
  pitch = 0,
  messageTimer;
function notify(message) {
  hud.querySelector('output').textContent = message;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (hud.querySelector('output').textContent = ''), 5500);
}
function options(id, values, labels, value) {
  const input = el(id);
  input.replaceChildren(...values.map((v, i) => new Option(labels[i], v)));
  input.value = values.includes(value) ? value : (values[0] ?? '');
}
function sync() {
  const bp = blueprint;
  document.documentElement.lang = state.lang;
  hud.hidden = params.get('hud') === '0';
  el('view').textContent = state.view === 'build' ? tr('Play ▸', '游玩 ▸') : tr('Build', '建造');
  el('lang').textContent = tr('中文', 'English');
  el('fold').textContent = state.fold ? '＋' : '−';
  el('fold').ariaExpanded = String(!state.fold);
  hud.querySelector('.studio-tools').hidden = state.fold || state.view === 'play';
  hud.querySelector('.studio-cross').hidden = state.view === 'build';
  el('seed').textContent = tr('Shuffle', '换种子') + ' · ' + bp.meta.seed;
  hud.querySelector('header a').href = '?mode=play&lang=' + state.lang;
  el('room').textContent = tr('Attach GLB', '装入房间');
  el('export').textContent = tr('Export', '导出');
  options(
    'scale',
    scales,
    tr(['Single street', 'Crossroads', '2 × 2', '3 × 3'], ['单街', '十字路口', '2 × 2', '3 × 3']),
    bp.scale,
  );
  options(
    'theme',
    themes,
    tr(
      ['New York · Dusk', 'Tokyo · Rain', 'Coastal · Sun', 'Chinatown · Neon'],
      ['纽约黄昏', '东京雨街', '阳光滨海', '霓虹唐人街'],
    ),
    bp.theme,
  );
  options(
    'layout',
    ['generated', 'mercer_flagship'],
    tr(['Generated', 'Mercer street'], ['生成街区', 'Mercer 原街']),
    bp.baseLayout,
  );
  const slots = world?.roomSlots || [];
  options(
    'slot',
    slots.map((s) => s.id),
    slots.map(
      (s, i) =>
        ({
          slot_bank_lobby: tr('Bank', '银行'),
          slot_convenience_store: tr('Convenience store', '便利店'),
          slot_afterglow_bar: tr('Afterglow bar', '余晖酒吧'),
        })[s.id] || tr('Room ', '房间 ') + (i + 1),
    ),
    el('slot').value || slots[0]?.id,
  );
  orbit.enabled = state.view === 'build';
}
function appearance() {
  const day = ['sunny_day', 'day_clear', 'golden_afternoon'].includes(blueprint.weatherPreset);
  const snow = /snow|blizzard/.test(blueprint.weatherPreset);
  scene.background = new Color(
    snow ? 0xc5d5e1 : day ? 0xbce6f4 : blueprint.theme === 'tokyo_shibuya_rain' ? 0x536885 : 0x806882,
  );
  scene.fog = new FogExp2(scene.background, day ? 0.003 : 0.0055);
  sun.intensity = day ? 3 : 1.35;
  weather.set(blueprint.weatherPreset);
}
function overview() {
  const b = world.walkBounds,
    span = Math.max(b.maxX - b.minX, b.maxZ - b.minZ);
  orbit.target.set((b.minX + b.maxX) / 2, 1, (b.minZ + b.maxZ) / 2);
  camera.position.copy(orbit.target).add(new Vector3(0.42, 0.74, 0.72).multiplyScalar(span));
  orbit.update();
}
async function rebuild(raw, requiredSlot) {
  const own = ++ticket;
  const { blueprint: bp, warnings } = validateAndRepairBlueprint(raw);
  const next = await compileTown(bp, notify, { requiredSlot, language: state.lang });
  if (ticket !== own) {
    next.dispose();
    return;
  }
  const previous = world;
  world = next;
  blueprint = bp;
  scene.add(next.root);
  previous?.dispose();
  const node =
    blueprint.spawns.player ??
    world.roadGraph.nodes.reduce((a, b) => (Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z) ? b : a));
  position.set(node.x, 0, node.z);
  next.vehicle.group.position.copy(position);
  position.x += 2;
  next.vehicle.group.rotation.y = yaw;
  state.driving = false;
  state.ghost = false;
  appearance();
  overview();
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
    blueprint: structuredClone(blueprint),
    player: position.toArray(),
    yaw,
    stats: world?.stats,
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
function setView(view) {
  if (view !== 'play' && view !== 'build') return;
  state.view = view;
  if (view === 'build') {
    document.exitPointerLock?.();
    overview();
  }
  keys.clear();
  sync();
}
async function attachRoomToSlot(id, url, profile = 'baked_room') {
  if (!world.roomSlots.some((s) => s.id === id)) throw new Error('Unknown room slot');
  return rebuild(
    { ...blueprint, roomSlots: [...blueprint.roomSlots.filter((s) => s.id !== id), { id, url, profile }] },
    id,
  );
}
function save() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json' }),
  );
  a.download = 'world.blueprint.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function launch(promise) {
  promise.catch((e) => notify(e.message));
}
for (const [id, key] of [
  ['theme', 'theme'],
  ['scale', 'scale'],
  ['layout', 'baseLayout'],
]) {
  el(id).onchange = () =>
    launch(
      generate({
        seed: blueprint.meta.seed,
        scale: blueprint.scale,
        theme: blueprint.theme,
        baseLayout: blueprint.baseLayout,
        [key]: el(id).value,
      }),
    );
}
el('seed').onclick = () =>
  launch(
    generate({
      seed: crypto.getRandomValues(new Uint32Array(1))[0] % 100000,
      theme: blueprint.theme,
      scale: blueprint.scale,
      baseLayout: blueprint.baseLayout,
    }),
  );
el('lang').onclick = () => {
  state.lang = tr('zh', 'en');
  sync();
};
el('fold').onclick = () => {
  state.fold = !state.fold;
  sync();
};
el('view').onclick = () => setView(state.view === 'build' ? 'play' : 'build');
el('export').onclick = save;
el('room').onclick = () => el('file').click();
const localUrls = [];
async function upload(file, id) {
  if (!file || !file.name.toLowerCase().endsWith('.glb') || file.size > 4000000)
    throw new Error(tr('Choose a GLB up to 4 MB', '请选择 4 MB 以内的 GLB'));
  const url = URL.createObjectURL(file);
  localUrls.push(url);
  await attachRoomToSlot(id, url);
}
el('file').onchange = () => launch(upload(el('file').files[0], el('slot').value));
canvas.ondragover = (e) => e.preventDefault();
canvas.ondrop = (e) => {
  e.preventDefault();
  if (state.view === 'build') launch(upload(e.dataTransfer.files[0], el('slot').value));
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
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyG') {
    state.ghost = !state.ghost;
    state.driving = false;
  }
  if (e.code === 'KeyE') {
    if (state.driving || world.vehicle.group.position.distanceTo(position) < 5) {
      state.driving = !state.driving;
      state.ghost = false;
      if (state.driving) position.copy(world.vehicle.group.position);
      else position.x += 2;
    }
  }
  sync();
});
function move(dt) {
  const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
  const forward = axis('KeyW', 'KeyS'),
    side = axis('KeyD', 'KeyA');
  if (state.driving) yaw -= side * dt * 1.7;
  const speed = state.driving ? 14 : state.ghost ? 12 : 4.2;
  const strafe = state.driving ? 0 : side;
  const dx = (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * dt * speed;
  const dz = (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * dt * speed;
  const b = world.walkBounds;
  function advance(x, z) {
    if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return;
    const y = world.walking.floorAt(x, z, position.y + 0.35, 2);
    if (
      state.ghost ||
      (Number.isFinite(y) && !world.walking.blocks({ x, y, z }, state.driving ? 0.84 : 0.28))
    ) {
      position.x = x;
      position.z = z;
      if (!state.ghost) position.y = y;
    }
  }
  if (dx) advance(position.x + dx, position.z);
  if (dz) advance(position.x, position.z + dz);
  if (state.ghost) position.y = Math.max(0, position.y + dt * 10 * axis('Space', 'ShiftLeft'));
  else if (!Number.isFinite(world.walking.floorAt(position.x, position.z, position.y + 0.35, 2)))
    position.y = 0;
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pitch, yaw, 0);
  camera.position.copy(position);
  camera.position.y += 1.65;
  if (state.driving) {
    world.vehicle.group.position.copy(position);
    world.vehicle.group.rotation.y = yaw + Math.PI;
    camera.position.add(new Vector3(Math.sin(yaw) * 5, 2, Math.cos(yaw) * 5));
    camera.lookAt(position.x, position.y + 1, position.z);
  }
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();
let previousTime = 0,
  signalClock = 0;
renderer.setAnimationLoop((time) => {
  const dt = Math.min(0.05, (time - previousTime) / 1000);
  previousTime = time;
  if (!world) return;
  if (state.view === 'play') move(dt);
  world.traffic.step(
    dt,
    {
      position: world.vehicle.group.position,
      yaw: world.vehicle.group.rotation.y,
      width: world.vehicle.width,
      length: world.vehicle.length,
    },
    !state.driving && !state.ghost && state.view === 'play' ? [position] : [],
  );
  signalClock -= dt;
  if (signalClock <= 0) {
    world.updateSignals?.(world.traffic.stats().signals);
    signalClock = 0.15;
  }
  weather.step(dt, camera);
  renderer.render(scene, camera);
});
window.__freeblockDebug = {
  getStudioState: getState,
  setPlayerPose({ x, z, yaw: facing = yaw }) {
    const b = world.walkBounds;
    if (![x, z, facing].every(Number.isFinite) || x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)
      return false;
    const y = world.walking.floorAt(x, z, 0.4, 1);
    if (!Number.isFinite(y) || world.walking.blocks({ x, y, z })) return false;
    position.set(x, y, z);
    yaw = facing;
    return true;
  },
  routeBetween: (start, end) => world.grid.route(start, end),
  generateTown: generate,
  attachRoomToSlot,
  getRenderStats: () => ({
    ...world?.stats,
    calls: renderer.info.render.calls,
    geometries: renderer.info.memory.geometries,
  }),
  setStudioSubMode: setView,
};
const shared = decodeBlueprintFromHash(location.hash || params.get('bp') || '');
await generate(
  shared || {
    seed: Number(params.get('seed') || 42),
    theme: params.get('theme') || themes[0],
    scale: params.get('scale') || scales[1],
  },
);
addEventListener('pagehide', (e) => {
  if (e.persisted) return;
  renderer.setAnimationLoop(null);
  world?.dispose();
  orbit.dispose();
  weather.dispose();
  renderer.dispose();
  localUrls.forEach((url) => URL.revokeObjectURL(url));
});
