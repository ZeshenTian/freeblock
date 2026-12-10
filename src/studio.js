import { driveAxis, recenterDriveYaw } from '../client/world/player-vehicle.js';
import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  WORLD_SCALES,
  validateAndRepairBlueprint,
  decodeBlueprintFromHash,
} from '../client/world/world-blueprint.js';
import { loadWorldCatalog, WORLD_PRESET_SLOTS_MIN } from '../client/world/world-catalog.js';
import { compileTown } from './studio-world.js';
import { createStudioLighting } from './studio-lighting.js';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector('#viewport');
const hud = document.createElement('main');
hud.id = 'studio';
document.body.replaceChildren(canvas, hud);
const icon = name => `<span aria-hidden="true" class="icon-box"><re-icon icon="${name}"></re-icon></span>`;
const action = (id, glyph, extra = '') =>
  `<button data-id="${id}" ${extra}>${icon(glyph)}<span data-id="${id}-label"></span></button>`;
hud.innerHTML = `<header class="studio-topbar"><a href="?mode=play">FreeBlock ↗</a><strong>World Studio</strong>
<button data-id="view"></button>${action('lang', 'globe')}</header>
${action('reopen', 'sidebar', 'id="studio-reopen-btn" aria-controls="studio-dock" hidden')}
<aside id="studio-dock" class="studio-dock" hidden><div class="studio-heading"><strong>World Studio</strong>
<span data-id="seed-number"></span>${action('fold', 'sidebar', 'aria-controls="studio-dock"')}</div>
${action('seed', 'shuffle', 'class="primary-btn"')}
<div class="studio-grid" data-id="preset"></div>
<div><span data-id="scale-label"></span><div class="studio-grid studio-scale" data-id="scale"></div></div>
<label class="studio-row"><span data-id="weather-label"></span><select data-id="weather"></select></label>
${action('rooms', 'chevron-down', 'aria-controls="studio-rooms"')}
<div id="studio-rooms" hidden><select data-id="slot"></select><select data-id="catalog"></select>${action('room','upload')}</div>
${action('export','download')}</aside>
<input hidden type="file" accept=".glb" data-id="file"><output aria-live="polite"></output>
<span class="studio-cross" hidden>+</span><span class="studio-help" hidden></span><span class="studio-context" hidden></span>`;
const el = (id) => hud.querySelector('[data-id="' + id + '"]');
const state = { lang: params.get('lang') === 'zh' ? 'zh' : 'en', view: 'build', fold: false, roomsOpen: false, ghost: false };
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
function choices(id, entries, selected) {
  const group = el(id);
  const signature = JSON.stringify(entries);
  if (group.dataset.options !== signature) {
    group.replaceChildren(...entries.map(([value, label]) => {
      const button = document.createElement('button');
      button.value = value;
      button.textContent = label;
      button.disabled = !value;
      if (!value) button.setAttribute('aria-disabled', 'true');
      return button;
    }));
    group.dataset.options = signature;
  }
  for (const button of group.children) button.ariaPressed = String(!!button.value && button.value === selected);
}
function sync() {
  const play = state.view === 'play',
    bp = blueprint;
  document.documentElement.lang = state.lang;
  hud.hidden = params.get('hud') === '0';
  orbit.enabled = !play;
  const dock = hud.querySelector('.studio-dock');
  dock.hidden = state.fold || play || !bp;
  dock.ariaHidden = String(dock.hidden);
  el('reopen').hidden = !state.fold || play || !bp;
  for (const id of ['fold', 'reopen']) el(id).ariaExpanded = String(!dock.hidden);
  for (const node of hud.querySelectorAll('header :is(a,strong,[data-id="lang"])')) node.hidden = play;
  hud.querySelector('.studio-cross').hidden = !play;
  hud.querySelector('header a').href = '?mode=play&lang=' + state.lang;
  el('view').textContent = play ? tr('Build', '建造') : tr('Play ▸', '游玩 ▸');
  el('view').disabled = !world;
  el('lang-label').textContent = tr('中文', 'EN');
  el('fold').ariaLabel = tr('Fold panel', '折叠面板');
  hud.querySelector('output').textContent = loading ? tr('Loading town…', '正在载入街区…') : message;
  const help = hud.querySelector('.studio-help'),
    badge = hud.querySelector('.studio-context');
  help.textContent = world?.vehicle.driving
    ? tr(
        'WASD / arrows drive · Mouse to look · Esc release · Space brake · L lights · H horn · E exit',
        'WASD / 方向键驾驶 · 鼠标环顾 · Esc 释放 · 空格刹车 · L 大灯 · H 鸣笛 · E 下车',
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
  const active = catalog.presets.find(p => p.id === bp.presetId) ??
    catalog.presets.find(p => p.blueprint.theme === bp.theme && p.blueprint.baseLayout === bp.baseLayout);
  el('seed-number').textContent = '#' + bp.meta.seed;
  el('reopen-label').textContent = (active?.label[state.lang] ?? tr('World', '世界')) + ' · #' + bp.meta.seed;
  el('seed-label').textContent = tr('Shuffle', '换种子') + ' · ' + bp.meta.seed;
  el('room-label').textContent = tr('Upload .glb', '上传 .glb');
  el('export-label').textContent = tr('Export', '导出');
  const entries = catalog.presets.map(p => [p.id, p.label[state.lang]]);
  while (entries.length < WORLD_PRESET_SLOTS_MIN) entries.push(['', String(entries.length + 1)]);
  choices('preset', entries, active?.id);
  el('scale-label').textContent = tr('Scale', '规模');
  const sizes = [tr('1×', '单街'), tr('Cross', '十字'), '2×2', '3×3'];
  choices('scale', WORLD_SCALES.map((value, i) => [value, sizes[i]]), bp.scale);
  el('weather-label').textContent = tr('Weather', '天气');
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
  el('rooms').ariaExpanded = String(state.roomsOpen);
  document.querySelector('#studio-rooms').hidden = !state.roomsOpen;
  el('rooms-label').textContent = tr('Rooms', '房间') + ' · ' + (el('slot').selectedOptions[0]?.text ?? '');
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
// Old bookmarks stay playable while the picker is driven exclusively by the catalog.
const legacyPreset = {
  id: 'mercer_flagship_classic',
  blueprint: { presetId: 'mercer_flagship_classic', baseLayout: 'mercer_flagship', scale: 'single_street', theme: 'ny_neon_dusk', weatherPreset: 'dusk_wet' },
  heroCamera: { position: [-3, 4, 9], target: [0, 3, -19] },
};
function findPreset(id) {
  return catalog.presets.find(p => p.id === id) ?? (id === legacyPreset.id ? legacyPreset : undefined);
}
function overview() {
  const preset = findPreset(blueprint.presetId);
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
let driveCamYawOffset = 0, driveCamPitch = .32, lastLook = 0;
let drivingLastFrame = false;
const driveCamPos = new Vector3(), driveCamLook = new Vector3();
const targetPos = new Vector3(), pivot = new Vector3(), probe = new Vector3();
function driveCamera(car, dt) {
  const blend = drivingLastFrame ? -Math.expm1(-12 * dt) : 1;
  driveCamYawOffset = recenterDriveYaw(driveCamYawOffset, car.speed, performance.now() - lastLook, dt);
  const angle = car.yaw + driveCamYawOffset;
  pivot.copy(car.position);
  pivot.y += 1;
  const distance = 5.4 * Math.cos(driveCamPitch);
  targetPos.set(-Math.sin(angle) * distance, 5.4 * Math.sin(driveCamPitch), -Math.cos(angle) * distance).add(pivot);
  driveCamLook.lerp(pivot, blend);
  driveCamPos.lerp(targetPos, blend);
  const steps = Math.ceil(pivot.distanceTo(driveCamPos) / .24);
  for (let step = 1; step <= steps; step++) {
    probe.lerpVectors(pivot, driveCamPos, step / steps);
    if (world.walking.blocks(probe, .14, .3)) {
      driveCamPos.lerpVectors(pivot, driveCamPos, (step - 1) / steps);
      break;
    }
  }
  camera.position.copy(driveCamPos);
  camera.lookAt(driveCamLook);
}
function vehicleState() {
  const car = world.vehicle,
    beam = car.group.getObjectByProperty('isSpotLight', true);
  return {
    position: car.position.toArray(),
    yaw: car.yaw,
    driveCamYawOffset, driveCamPitch, steerCurrent: car.steerCurrent,
    cameraPosition: camera.position.toArray(),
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
  const preset = findPreset(id);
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
    presetId: blueprint.presetId,
    archetype: blueprint.archetype,
    grid: { coastSide: blueprint.grid.coastSide },
    seed: blueprint.meta.seed,
    theme: blueprint.theme,
    scale: blueprint.scale,
    baseLayout: changes.scale ? 'generated' : blueprint.baseLayout,
    weatherPreset: changes.theme ? undefined : blueprint.weatherPreset,
    roomSlots: blueprint.roomSlots,
    ...changes,
  });
}
el('scale').onclick = e => {
  if (e.target.value) launch(() => newPlan({ scale: e.target.value }));
};
el('seed').onclick = () =>
  launch(() => newPlan({ seed: crypto.getRandomValues(new Uint32Array(1))[0] % 100000 }));
el('preset').onclick = e => {
  if (e.target.value) launch(() => applyScenePreset(e.target.value));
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
el('rooms').onclick = () => {
  state.roomsOpen = !state.roomsOpen;
  sync();
};
el('reopen').onclick = el('fold').onclick = () => {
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
let dragging = false, dragged = false;
canvas.addEventListener('pointerdown', e => {
  if (state.view === 'play' && e.button === 0) {
    dragging = true;
    dragged = false;
  }
});
addEventListener('pointerup', () => { dragging = false; });
canvas.onclick = () => {
  if (!dragged && state.view === 'play') canvas.requestPointerLock?.()?.catch(() => {});
};
addEventListener('mousemove', e => {
  const locked = document.pointerLockElement === canvas;
  if (state.view !== 'play' || (!locked && !dragging)) return;
  if (dragging && (e.movementX || e.movementY)) dragged = true;
  if (world.vehicle.driving) {
    const angle = driveCamYawOffset - e.movementX * .006;
    driveCamYawOffset = Math.atan2(Math.sin(angle), Math.cos(angle));
    driveCamPitch = Math.max(.12, Math.min(.62, driveCamPitch + e.movementY * .004));
    lastLook = performance.now();
  } else {
    yaw -= e.movementX * .002;
    pitch = Math.max(-1.3, Math.min(1.3, pitch - e.movementY * .002));
  }
});
addEventListener('blur', () => { dragging = false; keys.clear(); });
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('keydown', (e) => {
  if (!world || e.target.matches('input,textarea,select') || e.ctrlKey || e.metaKey) return;
  if (state.view === 'build' && ['KeyW', 'KeyG', 'KeyE'].includes(e.code)) setView('play');
  if (state.view !== 'play') return;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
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
    throttle: driveAxis(keys, 'KeyW', 'ArrowUp', 'KeyS', 'ArrowDown'),
    steer: driveAxis(keys, 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight'),
    brake: keys.has('Space'),
    locked: !play,
  });
  if (play && car.driving) {
    position.copy(car.position);
    driveCamera(car, dt);
  } else {
    driveCamYawOffset = 0;
    driveCamPitch = .32;
    if (play) walk(dt);
  }
  drivingLastFrame = play && car.driving;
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
const preset = findPreset(params.get('preset'));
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
