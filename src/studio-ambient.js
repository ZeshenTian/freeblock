import {
  CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { createActions } from '../client/world/mercer/actions.js';
import { loadStreetMocap, LocomotionMixer } from '../client/npc/locomotion-mixer.js';
import { disposeModelAssets } from '../client/world/dispose-assets.js';

const NPC_ASSETS = './worlds/assets/mercer/npc/';
const RADIUS = 0.32;
const REACTION_TIME = 2.6;
const CUES = {
  seat: { en: 'Taking a break', zh: '坐下歇一会儿' },
  stand: { en: 'Back on your feet', zh: '起身继续走' },
  alarmOn: { en: 'Bank alarm active', zh: '银行警报已开启' },
  alarmOff: { en: 'Bank alarm reset', zh: '银行警报已重置' },
  musicOn: { en: 'Afterglow jazz is playing', zh: 'Afterglow Bar正在播放爵士乐' },
  musicOff: { en: 'Jukebox switched off', zh: '点唱机已关闭' },
  bell: { en: 'Shop bell rang', zh: '便利店门铃响了' },
};
const REACTIONS = [
  { en: 'Hey, easy there!', zh: '嘿，慢点儿！' },
  { en: 'I hear you!', zh: '听见啦！' },
];
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = ({ x, y, z }) => ({ x, y, z });

export function preloadAmbient({
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  modelUrl = `${NPC_ASSETS}office.glb`,
  mocapUrl = `${NPC_ASSETS}street-mocap.glb`,
} = {}) {
  // Mocap is cached by its loader. The model belongs to this pending world only.
  const pending = Promise.allSettled([
    Promise.resolve().then(() => loader.loadAsync(modelUrl)),
    Promise.resolve().then(() => loadStreetMocap(mocapUrl)),
  ]).then(([model, mocap]) => {
    if (model.status === 'rejected') return { error: model.reason };
    if (mocap.status === 'rejected') {
      disposeModelAssets(model.value.scene);
      return { error: mocap.reason };
    }
    return { scene: model.value.scene, library: mocap.value };
  });
  let claimed = false;
  let cancelled = false;
  return {
    async take() {
      const data = await pending;
      if (claimed || cancelled) return {};
      claimed = true;
      return data;
    },
    dispose() {
      if (claimed || cancelled) return;
      cancelled = true;
      void pending.then(({ scene }) => disposeModelAssets(scene));
    },
  };
}

function reactionBubble() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false });
  const sprite = new Sprite(material);
  sprite.name = 'Street dialogue';
  sprite.position.y = 1.99;
  sprite.scale.set(1.95, 0.49, 1);
  sprite.visible = false;
  let previous = '';
  return {
    sprite,
    draw(text) {
      sprite.visible = Boolean(text);
      if (!text || text === previous) return;
      previous = text;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.beginPath();
      context.roundRect(4, 4, 376, 76, 16);
      context.moveTo(175, 78);
      context.lineTo(191, 94);
      context.lineTo(207, 78);
      context.fillStyle = '#172231';
      context.fill();
      context.strokeStyle = '#f4d6a5';
      context.lineWidth = 3;
      context.stroke();
      context.fillStyle = '#fff7e6';
      context.font = '600 33px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(text, 192, 41, 340);
      texture.needsUpdate = true;
    },
    dispose() {
      sprite.removeFromParent();
      texture.dispose();
      material.dispose();
    },
  };
}

function makeRoutes(town, grid, walking) {
  const nodes = new Map(town.roadGraph.nodes.map(node => [node.id, node]));
  const spans = [];
  for (const node of nodes.values()) {
    const junction = node.neighbors.length >= 3 ||
      town.blueprint.theme === 'tokyo_shibuya_rain' && node.id === town.center?.id;
    for (const id of node.neighbors) {
      const other = nodes.get(id);
      const dx = Math.sign(other.x - node.x);
      const dz = Math.sign(other.z - node.z);
      const width = (node.width ?? 8.8) / 2 + 1.38;
      const beside = (along, across) => ({ x: node.x + dx * along + dz * across, z: node.z + dz * along - dx * across });
      if (junction) spans.push({ start: beside(5.55, width), end: beside(5.55, -width), crossing: true });
      if (node.id < other.id) {
        const length = horizontal(node, other);
        for (const side of [-1, 1]) {
          spans.push({ start: beside(1.1, side * width), end: beside(length - 1.1, side * width), crossing: false });
        }
      }
    }
  }
  function onSidewalk(candidate) {
    const floor = walking.floorAt(candidate.x, candidate.z, 0.6, 1.05);
    if (Number.isFinite(floor) && floor >= -0.09 && !walking.blocks({ ...candidate, y: floor }, RADIUS, 1.7)) return { ...candidate, y: floor };
    const nearest = grid.project({ ...candidate, y: 0 });
    return nearest && nearest.y >= -0.09 && horizontal(nearest, candidate) <= 1.2 ? nearest : null;
  }
  const routes = [];
  spans.sort((a, b) => {
    const score = ({ start, end, crossing }) => Math.min(horizontal(start, town.spawn), horizontal(end, town.spawn)) - (crossing ? 3 : 0);
    return score(a) - score(b);
  });
  for (const span of spans.slice(0, 18)) {
    const start = onSidewalk(span.start);
    const end = onSidewalk(span.end);
    if (!start || !end) continue;
    const from = horizontal(start, town.spawn) <= horizontal(end, town.spawn) ? start : end;
    const to = from === start ? end : start;
    if (routes.some(route => horizontal(route[0], from) < 2.4)) continue;
    const route = grid.route(from, to, { maxVisited: 620 });
    if (!route.points?.length) continue;
    routes.push([from, ...route.points]);
    if (routes.length === 2) break;
  }
  return routes;
}

function spawnCitizen(root, scene, library, route, index) {
  const anchor = new Group();
  const id = `studio-citizen-${index + 1}`;
  const model = clone(scene);
  anchor.name = id;
  anchor.position.copy(route[0]);
  anchor.rotation.y = Math.atan2(route[1].x - route[0].x, route[1].z - route[0].z);
  model.traverse(node => {
    if (/briefcase/i.test(node.name)) node.visible = false;
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    if (node.isSkinnedMesh) node.frustumCulled = false;
    if (!/blazer/i.test(node.name)) return;
    const tint = material => {
      const copy = material.clone();
      copy.color.setHex(index === 0 ? 0x587d7a : 0x77547d);
      return copy;
    };
    node.material = Array.isArray(node.material) ? node.material.map(tint) : tint(node.material);
  });
  anchor.add(model);
  root.add(anchor);
  anchor.updateMatrixWorld(true);
  const mixer = new LocomotionMixer({ scene: model, userData: {} }, library, { groundY: anchor.position.y });
  const bubble = reactionBubble();
  if (bubble) anchor.add(bubble.sprite);
  return {
    id, anchor, mixer, bubble, route, waypoint: 1, direction: 1, pause: index * 0.45,
    reaction: 0, reactions: 0, face: null, state: 'idle', text: '',
    position: anchor.position, radius: RADIUS, speed: 1.16 + index * 0.15,
  };
}

function rotate(anchor, yaw, dt) {
  const difference = MathUtils.euclideanModulo(yaw - anchor.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
  anchor.rotation.y += difference * Math.min(1, dt * 9);
}

function stepCitizen(citizen, dt, language, walking, stopAtRoad) {
  const { position, anchor, mixer } = citizen;
  let speed = 0;
  if (citizen.reaction > 0) {
    citizen.reaction = Math.max(0, citizen.reaction - dt);
    citizen.state = 'reacting';
    rotate(anchor, Math.atan2(citizen.face.x - position.x, citizen.face.z - position.z), dt);
  } else if (citizen.pause > 0) {
    citizen.pause -= dt;
    citizen.state = 'idle';
  } else {
    const goal = citizen.route[citizen.waypoint];
    const distance = horizontal(position, goal);
    const step = Math.min(distance, citizen.speed * dt);
    const fraction = step / Math.max(.0001, distance);
    const x = MathUtils.lerp(position.x, goal.x, fraction);
    const z = MathUtils.lerp(position.z, goal.z, fraction);
    const y = walking.floorAt(x, z, position.y + 0.33, 0.68);
    const next = { x, y, z };
    if (stopAtRoad(position, next, goal)) {
      citizen.state = 'yielding';
    } else if (Number.isFinite(y) && !walking.blocks(next, RADIUS, 1.7)) {
      citizen.state = 'walking';
      if (distance > .0001) rotate(anchor, Math.atan2(goal.x - position.x, goal.z - position.z), dt);
      position.set(x, y, z);
      speed = step / dt;
      if (step >= distance - .001) {
        if ((citizen.direction === 1 && citizen.waypoint === citizen.route.length - 1) ||
          (citizen.direction === -1 && citizen.waypoint === 0)) {
          citizen.direction *= -1;
          citizen.pause = .4;
        }
        citizen.waypoint += citizen.direction;
      }
    } else {
      citizen.state = 'idle';
    }
  }
  citizen.text = citizen.reaction ? language === 'zh' ? citizen.line.zh : citizen.line.en : '';
  citizen.bubble?.draw(citizen.text);
  mixer.play(speed ? 'walk' : 'idle_neutral', .12);
  if (citizen.reaction === 0) mixer.play(null, .14, true);
  mixer.speed = speed || null;
  mixer.groundY = position.y;
  anchor.updateMatrixWorld(true);
  mixer.update(dt, null, { springs: false });
}

export async function createStudioAmbient({ town, walking, grid, traffic, warn = () => {}, preloaded = preloadAmbient() }) {
  const { scene, library, error } = await preloaded.take();
  const root = new Group();
  root.name = 'Studio street life';
  root.userData.ciwNavigationExcluded = true;
  town.root.add(root);
  const citizens = [];
  let elapsed = 0;
  let perched = null;
  let horns = 0;
  let feedback = null;
  let disposed = false;
  const interactions = town.interactables ?? [];
  const bank = interactions.find(item => item.type === 'bank_alarm');
  const alarm = bank ? new Mesh(new SphereGeometry(0.18, 14, 10),
    new MeshBasicMaterial({ color: 0xff281c, toneMapped: false })) : null;
  if (alarm) {
    alarm.name = 'Bank alarm light';
    alarm.position.copy(bank.position);
    alarm.position.y += 2.38;
    const yaw = bank.yaw ?? 0;
    alarm.position.x += Math.cos(yaw) * 1.24;
    alarm.position.z -= Math.sin(yaw) * 1.24;
    alarm.visible = false;
    root.add(alarm);
  }
  const effects = createActions({
    manifest: { landmarks: [], interactions: [
      { action: 'sit_booth' },
      { action: 'trigger_bank_alarm' },
      { action: 'reset_bank_alarm' },
      { action: 'toggle_jukebox' },
      { action: 'use_checkout', tone: [784, .19, .25, 'sine'] },
    ] },
    modules: [],
  });
  if (error) warn(`Could not load city pedestrians: ${error.message ?? error}`);
  try {
    if (scene && library) {
      const routes = makeRoutes(town, grid, walking);
      for (const [index, route] of routes.entries()) citizens.push(spawnCitizen(root, scene, library, route, index));
    }
  } catch (failure) {
    warn(`Could not add all city pedestrians: ${failure.message}`);
  }
  const road = (town.groundSurfaces ?? []).filter(surface => surface.surface === 'road');
  const onRoad = ({ x, z }) => road.some(bounds => x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ);
  const residents = citizens.map(({ id, position, radius }) => ({ id, position, radius }));

  function nearest(position) {
    if (disposed || !position) return null;
    if (perched) return { ...perched.target, type: 'stand', distance: 0 };
    let result = null;
    let range = 1.8;
    for (const interaction of interactions) {
      if (interaction.fallback && !interaction.fallback.visible) continue;
      const location = interaction.point ?? interaction.position;
      const distance = Math.hypot(horizontal(position, location), (position.y ?? location.y) - location.y);
      if (distance >= range) continue;
      range = distance;
      const { id, type, yaw, seat } = interaction;
      result = { id, type, yaw, seat, position: location, distance };
    }
    return result;
  }

  function showFeedback(type, label) {
    feedback = { type, label, until: elapsed + 2.6 };
  }

  function trigger(position) {
    const target = nearest(position);
    if (!target) return null;
    const { id, type, yaw, seat } = target;
    if (type === 'stand') {
      const destination = perched.origin;
      perched = null;
      effects.triggerAction('sit_booth');
      showFeedback(type, CUES.stand);
      return { id, type, position: destination, yaw };
    }
    if (type === 'bench' && seat) {
      perched = { target, origin: { x: position.x, y: position.y ?? target.position.y, z: position.z } };
      effects.triggerAction('sit_booth');
      showFeedback('seat', CUES.seat);
      return { id, type: 'seat', position: point(seat), yaw };
    }
    if (type === 'bank_alarm') {
      const active = !effects.state.alarm;
      effects.triggerAction(active ? 'trigger_bank_alarm' : 'reset_bank_alarm');
      if (alarm) alarm.visible = active;
      showFeedback(type, active ? CUES.alarmOn : CUES.alarmOff);
      return { id, type, active };
    }
    if (type === 'bar_music') {
      effects.triggerAction('toggle_jukebox');
      const active = effects.state.jukebox;
      showFeedback(type, active ? CUES.musicOn : CUES.musicOff);
      return { id, type, active };
    }
    if (type !== 'shop_bell') return null;
    effects.triggerAction('use_checkout');
    showFeedback(type, CUES.bell);
    return { id, type };
  }

  function honk(position) {
    if (disposed || !position) return 0;
    horns += 1;
    let reactions = 0;
    for (const [index, citizen] of citizens.entries()) {
      if (horizontal(position, citizen.position) > 28) continue;
      citizen.face = point(position);
      citizen.line = REACTIONS[index % REACTIONS.length];
      citizen.reaction = REACTION_TIME;
      citizen.reactions += 1;
      citizen.state = 'reacting';
      citizen.mixer.play('idle_neutral', .12);
      citizen.mixer.play(index === 0 ? 'wave_greet' : 'point_at', .12, true);
      reactions += 1;
    }
    return reactions;
  }

  function tick(dt, player, language = 'en') {
    if (disposed || !Number.isFinite(dt) || dt <= 0) return;
    const frame = Math.min(0.1, dt);
    elapsed += frame;
    if (alarm?.visible) {
      const pulse = 0.5 + 0.5 * Math.cos(elapsed * 12);
      alarm.scale.setScalar(.84 + .55 * pulse);
      alarm.material.color.setRGB(.35 + 1.5 * pulse, .015, .012);
    }
    // The synthesized loops end naturally when the scene pauses or loses the player.
    if (player && (effects.state.alarm || effects.state.jukebox)) effects.update(elapsed);
    let cars;
    function stopAtRoad(current, next, goal) {
      if (onRoad(current)) return false; // Once across the curb, finish clearing the lane.
      if (traffic?.isBlocked(next.x, next.z, RADIUS + .16)) return true;
      if (!onRoad(next)) return false;
      cars ??= traffic?.stats().cars ?? [];
      return cars.some(car => {
        for (const sample of [next, { x: (next.x + goal.x) * .5, z: (next.z + goal.z) * .5 }]) {
          const dx = sample.x - car.x, dz = sample.z - car.z;
          const sin = Math.sin(car.yaw), cos = Math.cos(car.yaw);
          if (Math.abs(dx * cos - dz * sin) < 1.38) {
            const along = dx * sin + dz * cos;
            if (along >= -2.5 && along <= 2.5 + car.speed * 1.5) return true;
          }
        }
        return false;
      });
    }
    for (const citizen of citizens) stepCitizen(citizen, frame, language, walking, stopAtRoad);
  }

  return {
    get seated() { return Boolean(perched); },
    tick,
    nearest,
    trigger,
    honk,
    residents: () => disposed ? [] : residents,
    getState: () => ({
      seated: Boolean(perched), seatId: perched?.target.id ?? null,
      alarm: effects.state.alarm, music: effects.state.jukebox, horns,
      citizens: citizens.map(citizen => ({
        id: citizen.id, position: point(citizen.position), yaw: citizen.anchor.rotation.y,
        state: citizen.state, bubble: citizen.text, reactions: citizen.reactions,
      })),
      feedback: feedback?.until > elapsed
        ? { type: feedback.type, label: { ...feedback.label }, timeRemaining: feedback.until - elapsed }
        : null,
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      effects.dispose();
      perched = null;
      feedback = null;
      effects.state.alarm = false;
      effects.state.jukebox = false;
      for (const citizen of citizens) {
        citizen.mixer.dispose();
        citizen.bubble?.dispose();
      }
      disposeModelAssets([scene, root]);
      citizens.length = 0;
      residents.length = 0;
      root.clear();
      root.removeFromParent();
    },
  };
}
