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
import {
  validateAndRepairBlueprint,
  decodeBlueprintFromHash,
  EMBEDDED_GLB_PREFIX,
} from '../client/world/world-blueprint.js';
import { compileTown } from './studio-world.js';

import { connectStudioLive } from './studio-live.js';
import { createWeatherField } from './studio-weather.js';

import { createWorldController } from '../client/world/world-controller.js';
import { parseVibePrompt, setCustomParser } from '../client/world/vibe-command-parser.js';
import { createCanvasBuilder } from '../client/world/canvas-builder.js';
import { createSpatialSoundscape } from '../client/audio/spatial-soundscape.js';
import { createRadarMinimap } from '../client/world/radar-minimap.js';
import { createWorldZones } from '../client/world/world-zones.js';
import { createAutonomousCitizens } from '../client/director/autonomous-citizen.js';

const params = new URLSearchParams(location.search);
const canvas = document.querySelector('#viewport');
canvas.tabIndex = -1;
const hud = document.createElement('main');
hud.id = 'studio';
document.body.replaceChildren(canvas, hud);
hud.innerHTML = `<header><a href="?mode=play">FreeBlock ↗</a><strong>World Studio</strong>
<button data-id="view"></button><button data-id="sound"></button><button data-id="lang"></button><button data-id="fold"></button></header>
<section class="studio-tools"><select data-id="scale"></select><select data-id="theme"></select><select data-id="layout"></select>
<button data-id="seed"></button><select data-id="slot"></select><button data-id="room"></button><select data-id="tool"></select></section>
<form class="command-bar"><input data-id="prompt" maxlength="1000" autocomplete="off"><button type="submit" data-id="run"></button>
<div class="prompt-actions"><button type="button" data-id="hint0"></button><button type="button" data-id="hint1"></button><button type="button" data-id="hint2"></button>
<button type="button" data-id="undo"></button><button type="button" data-id="redo"></button><button type="button" data-id="export"></button><button type="button" data-id="import"></button><button type="button" data-id="share"></button></div></form>
<canvas class="studio-radar" width="144" height="144" aria-label="Radar"></canvas><input type="file" hidden data-id="json" accept=".json">
<input hidden type="file" accept=".glb" data-id="file"><output aria-live="polite"></output><span class="studio-cross" hidden>+</span>`;
const el = (id) => hud.querySelector('[data-id="' + id + '"]');
const state = {
  lang: params.get('lang') === 'zh' ? 'zh' : 'en',
  view: 'build',
  fold: false,
  driving: false,
  ghost: false,
  tool: 'tile',
};
const tr = (en, zh) => (state.lang === 'zh' ? zh : en);
const scales = ['single_street', 'crossroads', 'district_2x2', 'town_3x3'];
const themes = ['ny_neon_dusk', 'tokyo_shibuya_rain', 'sunlit_coastal', 'neon_chinatown'];
const shared = decodeBlueprintFromHash(location.hash || params.get('bp') || '');
const controller = createWorldController(
  shared || {
    seed: Number(params.get('seed') || 42),
    theme: params.get('theme') || themes[0],
    scale: params.get('scale') || scales[1],
    baseLayout: params.get('baseLayout') || 'generated',
  },
);
const sound = createSpatialSoundscape();
const radar = createRadarMinimap(hud.querySelector('.studio-radar'));
let citizens,
  zones,
  rendering = Promise.resolve(),
  preparedTown;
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
  const build = state.view === 'build';
  hud.querySelector('.command-bar').hidden = !build || state.fold;
  hud.querySelector('.studio-radar').hidden = build;
  if (!build) builder.clear();
  el('sound').textContent = sound.getState().muted ? tr('Sound off', '静音') : tr('Sound on', '声音开');
  el('sound').ariaPressed = String(!sound.getState().muted);
  el('prompt').placeholder = tr('Describe your next world edit…', '输入一句话改造街区…');
  el('prompt').ariaLabel = el('prompt').placeholder;
  el('run').textContent = tr('Apply ↵', '应用 ↵');
  el('import').textContent = tr('Import', '导入');
  el('share').textContent = tr('Copy link', '复制链接');
  el('undo').textContent = tr('Undo', '撤销');
  el('redo').textContent = tr('Redo', '重做');
  el('undo').disabled = !controller.getState().canUndo;
  el('redo').disabled = !controller.getState().canRedo;
  [tr('Tokyo rain', '东京雨夜'), tr('Bank alarm', '银行警戒'), tr('Blizzard', '暴雪')].forEach(
    (v, i) => (el('hint' + i).textContent = v),
  );
  options(
    'tool',
    ['tile', 'streetlight', 'bench', 'vending_machine', 'sports_car', 'police_car', 'npc_spawn'],
    tr(
      ['Edit tile', 'Streetlight', 'Bench', 'Vending machine', 'Sports car', 'Police car', 'Citizen'],
      ['编辑格子', '路灯', '长椅', '售货机', '跑车', '警车', '市民'],
    ),
    state.tool,
  );
  citizens?.setLanguage(state.lang);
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
  if (world && JSON.stringify({ ...blueprint, weatherPreset: bp.weatherPreset }) === JSON.stringify(bp)) {
    blueprint = bp;
    world.blueprint = bp;
    appearance();
    sync();
    return getState();
  }
  const next = preparedTown ?? (await compileTown(bp, notify, { requiredSlot, language: state.lang }));
  preparedTown = null;
  if (ticket !== own) {
    next.dispose();
    return;
  }
  let nextCitizens;
  try {
    nextCitizens = await createAutonomousCitizens({
      spawns: bp.spawns,
      roomSlots: next.roomSlots,
      rooms: next.rooms,
      roadGraph: next.roadGraph,
      grid: next.grid,
      walking: next.walking,
      loader: next.loader,
      onEvent: (event) => {
        if (event.position) radar.pulse(event.position, event.type);
      },
    });
  } catch (error) {
    next.dispose();
    throw error;
  }
  if (ticket !== own) {
    nextCitizens.dispose();
    next.dispose();
    return;
  }
  citizens?.dispose();
  zones?.dispose();
  citizens = nextCitizens;
  next.root.add(citizens.root);
  zones = createWorldZones({ zones: bp.zones, onAction: zoneAction });
  radar.setWorld({ ...next, zones: bp.zones });
  const previous = world;
  const sameCity =
    previous &&
    blueprint.meta.seed === bp.meta.seed &&
    blueprint.baseLayout === bp.baseLayout &&
    blueprint.scale === bp.scale;
  const savedPose = position.clone(),
    savedCar = previous?.vehicle.group.position.clone();
  const carAngle = previous?.vehicle.group.rotation.y;
  const keepDriving = state.driving,
    keepGhost = state.ghost;
  builder.clear();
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
  if (sameCity) {
    const y = next.walking.floorAt(savedPose.x, savedPose.z, 0.5, 1);
    if (Number.isFinite(y) && !next.walking.blocks({ x: savedPose.x, y, z: savedPose.z })) {
      position.copy(savedPose);
      state.ghost = keepGhost;
      state.driving = keepDriving;
      next.vehicle.group.position.copy(savedCar);
      next.vehicle.group.rotation.y = carAngle;
    }
  } else overview();
  sync();
  if (warnings.length) notify(warnings.join(' · '));
  return getState();
}
async function generate(opts = {}) {
  controller.importBlueprint({ ...opts, meta: { ...opts.meta, seed: opts.seed ?? opts.meta?.seed ?? 42 } });
  await rendering;
  return getState();
}
async function apply(ops, source = 'canvas') {
  const receipt = controller.applyPatch(ops, { source });
  await rendering;
  if (receipt.warnings.length) notify(receipt.warnings.join(' · '));
  return receipt;
}
async function promptEdit(text) {
  const parsed = await parseVibePrompt(text, {
    blueprint: controller.exportBlueprint(),
    roomSlots: world.roomSlots,
    tiles: world.tiles,
    position,
    lang: state.lang,
  });
  const receipt = await apply(parsed.ops, 'vibe');
  const warnings = [...(parsed.warnings ?? []), ...receipt.warnings];
  const names = {
    set_seed: tr('Seed', '种子'),
    set_scale: tr('Scale', '规模'),
    set_theme: tr('Theme', '风格'),
    set_weather: tr('Weather', '天气'),
    set_tile: tr('Tile', '地块'),
    place_prop: tr('Prop', '道具'),
    add_zone: tr('Zone', '区域'),
    spawn_npc: tr('Citizen', '市民'),
  };
  const changes = parsed.ops.map((o) => names[o.op] ?? o.op);
  notify(
    warnings.join(' · ') ||
      (receipt.applied ? tr('Updated', '已更新') : tr('Already set', '已是当前设置')) +
        ' · ' +
        changes.join(' / '),
  );
  return { ...receipt, warnings };
}
async function historyStep(method) {
  const receipt = controller[method]();
  await rendering;
  if (receipt.applied)
    notify(method === 'undo' ? tr('Edit undone', '已撤销上一步') : tr('Edit restored', '已重做'));
  return receipt;
}
function zoneAction(event) {
  radar.pulse(event.position, event.action);
  if (event.action === 'trigger_alarm') {
    citizens?.react('alarm', event.position);
    sound.playSfx('alarm', event.position);
    notify(tr('Bank alarm', '银行警报'));
  } else if (event.action === 'play_sfx') sound.playSfx(event.sfx, event.position);
  else if (event.action === 'switch_weather' && event.weatherPreset !== blueprint.weatherPreset)
    launch(apply([{ op: 'set_weather', value: event.weatherPreset }], 'zone'));
  else if (event.action === 'mark_goal') notify(tr('Goal reached', '已抵达终点'));
  else if (event.action === 'show_toast') notify(event.message || tr('Zone entered', '已进入区域'));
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
  const current = controller.exportBlueprint();
  const ops = [{ op: 'attach_room', slotId: id, url, profile }];
  const candidate = createWorldController(current).applyPatch(ops);
  if (!candidate.applied || candidate.warnings.length)
    throw new Error(candidate.warnings.join(' · ') || tr('Room unchanged', '房间未变化'));
  const compiled = await compileTown(candidate.blueprint, notify, {
    requiredSlot: id,
    language: state.lang,
  });
  if (JSON.stringify(current) !== JSON.stringify(controller.exportBlueprint())) {
    compiled.dispose();
    throw new Error(
      tr('World changed during upload. Drop the room again.', '上传期间街区有变化，请重新放置房间'),
    );
  }
  preparedTown = compiled;
  await apply(ops, 'room');
  return getState();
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
  el(id).onchange = () => launch(apply([{ op: 'set_' + key, value: el(id).value }], 'toolbar'));
}
el('seed').onclick = () =>
  launch(
    apply([{ op: 'set_seed', value: crypto.getRandomValues(new Uint32Array(1))[0] % 100000 }], 'toolbar'),
  );
el('tool').onchange = () => {
  state.tool = el('tool').value;
  builder.clear();
  sync();
};
el('sound').onclick = () =>
  launch(
    (async () => {
      const before = sound.getState();
      await sound.unlock();
      sound.setMuted(before.unlocked ? !before.muted : false);
      sync();
    })(),
  );
el('undo').onclick = () => launch(historyStep('undo'));
el('redo').onclick = () => launch(historyStep('redo'));
el('share').onclick = () =>
  launch(
    navigator.clipboard
      .writeText(controller.toShareUrl())
      .then(() => notify(tr('Link copied', '链接已复制'))),
  );
el('import').onclick = () => el('json').click();
el('json').onchange = () =>
  launch(
    (async () => {
      const file = el('json').files[0];
      if (!file) return;
      try {
        const raw = JSON.parse(await file.text());
        controller.importBlueprint(raw);
        await rendering;
      } finally {
        el('json').value = '';
      }
    })(),
  );
hud.querySelector('form').onsubmit = (e) => {
  e.preventDefault();
  launch(promptEdit(el('prompt').value));
};
for (let i = 0; i < 3; i++)
  el('hint' + i).onclick = () => {
    const text = tr(
      [
        'Generate a rainy Tokyo 2x2 district, seed 42',
        'Set an alarm zone at the bank and add a citizen who visits the convenience store',
        'Change weather to a blizzard',
      ],
      [
        '生成一个 2x2 的东京雨夜街区，种子 42',
        '把银行门口设成警戒区，进去就拉警报，再加一个爱逛便利店的市民',
        '把天气改成暴雪',
      ],
    )[i];
    el('prompt').value = text;
    launch(promptEdit(text));
  };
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

async function upload(file, id) {
  if (!file || !file.name.toLowerCase().endsWith('.glb') || file.size > 4000000)
    throw new Error(tr('Choose a GLB up to 4 MB', '请选择 4 MB 以内的 GLB'));
  const encoded = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  await attachRoomToSlot(id, EMBEDDED_GLB_PREFIX + encoded);
}
el('file').onchange = () => launch(upload(el('file').files[0], el('slot').value));
const builder = createCanvasBuilder({
  canvas,
  camera,
  scene,
  getWorld: () => world,
  getTool: () => state.tool,
  isBuild: () => state.view === 'build',
  apply: (ops) => launch(apply(ops)),
  upload: (file, id) => launch(upload(file, id)),
  notify: () => notify(tr('Drop onto a shop', '请拖到店铺槽位')),
});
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
  if (e.code === 'KeyH') {
    sound.playSfx('horn', position);
    citizens?.react('horn', position);
    radar.pulse(position, 'horn');
  }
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
function stepWorld(dt) {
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
    [
      ...citizens.getPositions(),
      ...(!state.driving && !state.ghost && state.view === 'play' ? [position] : []),
    ],
  );
  const traffic = world.traffic.stats();
  citizens.tick(dt, { traffic, player: position });
  if (state.view === 'play') {
    zones.step(dt, { player: position, vehicle: state.driving ? position : null });
    radar.render(dt, { position, yaw, traffic: traffic.cars, npcs: citizens.getState() });
  }
  sound.update(dt, {
    position: state.view === 'play' ? position : null,
    slots: world.roomSlots,
    weather: blueprint.weatherPreset,
    yaw,
    vehicle: state.driving ? { position, speed: keys.has('KeyW') ? 14 : 0 } : null,
  });
  signalClock -= dt;
  if (signalClock <= 0) {
    world.updateSignals?.(world.traffic.stats().signals);
    signalClock = 0.15;
  }
  weather.step(dt, camera);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop((time) => {
  const dt = Math.min(0.05, (time - previousTime) / 1000);
  previousTime = time;
  stepWorld(dt);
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
  probeCanvas: (x, y) => builder.probe(x, y),
  projectPoint({ x, y = 0, z }) {
    const p = new Vector3(x, y, z).project(camera),
      r = canvas.getBoundingClientRect();
    return { x: r.left + ((p.x + 1) * r.width) / 2, y: r.top + ((1 - p.y) * r.height) / 2 };
  },
  stepFrame: (dt) => stepWorld(Math.max(0, Math.min(0.1, Number(dt) || 0))),
  routeBetween: (start, end) => world.grid.route(start, end),
  generateTown: generate,
  runVibePrompt: promptEdit,
  applyWorldPatch: (ops) => apply(ops, 'debug'),
  undoWorld: () => historyStep('undo'),
  redoWorld: () => historyStep('redo'),
  getSoundscapeState: () => sound.getState(),
  getZoneLog: () => zones.getLog(),
  getAutonomousNpcs: () => citizens.getState(),
  getMinimapStats: () => radar.getStats(),
  setCustomParser,
  exportBlueprint: () => controller.exportBlueprint(),
  importBlueprint: async (raw) => {
    const r = controller.importBlueprint(raw);
    await rendering;
    return r;
  },
  toShareUrl: () => controller.toShareUrl(),
  attachRoomToSlot,
  getRenderStats: () => ({
    ...world?.stats,
    calls: renderer.info.render.calls,
    geometries: renderer.info.memory.geometries,
  }),
  setStudioSubMode: setView,
};
controller.subscribe((receipt) => {
  rendering = rebuild(receipt.blueprint);
});
await rebuild(controller.exportBlueprint());
const disconnectLive = await connectStudioLive(controller, notify).catch((error) => {
  notify(error.message);
  return () => {};
});
addEventListener('pagehide', (e) => {
  if (e.persisted) return;
  renderer.setAnimationLoop(null);
  disconnectLive();
  citizens?.dispose();
  zones?.dispose();
  sound.dispose();
  radar.dispose();
  builder.dispose();
  world?.dispose();
  orbit.dispose();
  weather.dispose();
  renderer.dispose();
});
