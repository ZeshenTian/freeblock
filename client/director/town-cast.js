import {
  Box3, CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { LocomotionMixer, loadStreetMocap } from '../npc/locomotion-mixer.js';
import { STREET_MOTIONS } from '../npc/core-motions.js';
import { disposeModelAssets } from '../world/dispose-assets.js';
import { createWalkGrid } from '../world/walk-grid.js';

const PROFILES = [
  { id: 'riley', name: { en: 'Riley', zh: '莱利' }, role: { en: 'Short-tempered coffee regular', zh: '暴躁咖啡客' },
    temper: 74, gossip: 28, color: 0xe7776b, x: -5.4, z: -4.2 },
  { id: 'jia', name: { en: 'Jia', zh: '小嘉' }, role: { en: 'Gossip-loving student', zh: '爱吃瓜的学生' },
    temper: 29, gossip: 94, color: 0xeac36a, x: -6.85, z: -6.25 },
  { id: 'mika', name: { en: 'Mika', zh: '米卡' }, role: { en: 'Proud shop clerk', zh: '傲娇店员' },
    temper: 61, gossip: 63, color: 0xd39cec, x: -6.2, z: -9.4 },
  { id: 'morgan', name: { en: 'Morgan', zh: '摩根' }, role: { en: 'Stone-faced security guard', zh: '冷面保安' },
    temper: 43, gossip: 13, color: 0x7998e1, x: 6.48, z: -7.7 },
  { id: 'rio', name: { en: 'Rio', zh: '里奥' }, role: { en: 'Nosy bartender', zh: '八卦酒保' },
    temper: 36, gossip: 86, color: 0x60cfac, x: 6.45, z: -10.1 },
  { id: 'eli', name: { en: 'Eli', zh: '伊莱' }, role: { en: 'Easygoing office worker', zh: '佛系上班族' },
    temper: 18, gossip: 48, color: 0xc1c8d3, x: 6.48, z: -13.3 },
];

function wrapText(context, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.match(/[a-zA-Z0-9’'-]+|[^a-zA-Z0-9’'-]/gu) || []) {
    if (line && context.measureText(line + word).width > width) {
      lines.push(line.trimEnd());
      line = '';
    }
    if (line || word.trim()) line += word;
  }
  if (line) lines.push(line.trimEnd());
  return lines;
}

function makeBubble() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new SpriteMaterial({
    map: texture, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const sprite = new Sprite(material);
  sprite.name = 'Town dialogue';
  sprite.scale.set(2.8, .7, 1);
  sprite.renderOrder = 15;
  return {
    sprite,
    text: '',
    draw(text) {
      this.text = text;
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      context.beginPath();
      context.roundRect(3, 3, width - 6, height - 17, 21);
      context.moveTo(width / 2 - 14, height - 15);
      context.lineTo(width / 2, height - 2);
      context.lineTo(width / 2 + 14, height - 15);
      context.closePath();
      context.fillStyle = '#111820';
      context.fill();
      context.strokeStyle = '#efcc8a';
      context.lineWidth = 3;
      context.stroke();
      let fontSize = 36;
      let lines = [];
      do {
        context.font = `600 ${fontSize}px system-ui, sans-serif`;
        lines = wrapText(context, text, width - 40);
        if (lines.length * (fontSize + 3) <= height - 29) break;
        fontSize -= 2;
      } while (fontSize >= 18);
      context.fillStyle = '#fff8eb';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (const [index, line] of lines.entries()) {
        const y = (height - 14) / 2 + (index - (lines.length - 1) / 2) * (fontSize + 3);
        context.fillText(line, width / 2, y, width - 40);
      }
      texture.needsUpdate = true;
    },
    dispose() {
      sprite.removeFromParent();
      material.dispose();
      texture.dispose();
    },
  };
}

function tintClothes(model, color) {
  model.traverse(node => {
    if (/briefcase/i.test(node.name)) node.visible = false;
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    if (node.isSkinnedMesh) node.frustumCulled = false;
    if (!/blazer/i.test(node.name)) return;
    const tint = source => {
      const material = source.clone();
      material.color.setHex(color);
      return material;
    };
    node.material = Array.isArray(node.material) ? node.material.map(tint) : tint(node.material);
  });
}

const travelClips = new Set(['walk', 'walk_brisk', 'jog', 'flee_run']);
const WALK_BOUNDS = { minX: -10, maxX: 10, minZ: -20, maxZ: 4 };
const sidesteps = [Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2];
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function buildWalkGrid(floorAt, blocked) {
  const { minX, maxX, minZ, maxZ } = WALK_BOUNDS;
  const footprint = new Mesh(new PlaneGeometry(maxX - minX, maxZ - minZ), new MeshBasicMaterial());
  footprint.rotation.x = -Math.PI / 2;
  footprint.position.set((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
  footprint.updateMatrixWorld(true);
  try {
    return createWalkGrid([footprint], {
      raycastGround: (x, z) => floorAt(x, z),
      hasBodyClearance: (point, radius) => !blocked(point, radius),
    }, { gridCellSize: .3, npcRadius: .31, walkBounds: WALK_BOUNDS });
  } finally {
    footprint.geometry.dispose();
    footprint.material.dispose();
  }
}

export async function createTownCast({
  scene, loader, modelUrl, mocapUrl, floorAt = () => 0, blocked = () => false,
}) {
  const [modelLoad, mocapLoad] = await Promise.allSettled([loader.loadAsync(modelUrl), loadStreetMocap(mocapUrl)]);
  if (modelLoad.status === 'rejected') throw modelLoad.reason;
  const source = modelLoad.value.scene;
  if (mocapLoad.status === 'rejected') {
    disposeModelAssets(source);
    throw mocapLoad.reason;
  }
  const mocap = mocapLoad.value;
  const root = new Group();
  root.name = 'Mercer town citizens';
  root.userData.ciwCharacterLayer = true;
  root.userData.ciwNavigationExcluded = true;
  const cast = [];
  let elapsed = 0;
  let disposed = false;

  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    for (const actor of cast) {
      actor.mixer.dispose();
      actor.dialogue?.dispose();
    }
    disposeModelAssets([source, root]);
    root.clear();
  }

  try {
    for (const [index, { id, name, role, temper, gossip, color, x, z }] of PROFILES.entries()) {
      const model = clone(source);
      tintClothes(model, color);
      const anchor = new Group();
      anchor.name = id;
      const y = floorAt(x, z);
      anchor.position.set(x, Number.isFinite(y) ? y : 0, z);
      anchor.rotation.y = x < 0 ? .21 : -.22;
      anchor.add(model);
      root.add(anchor);
      anchor.updateMatrixWorld(true);
      const mixer = new LocomotionMixer({ scene: model, userData: {} }, mocap, { groundY: anchor.position.y });
      const citizen = { id, name, role, temper, gossip, position: anchor.position, radius: .32,
        mood: 'calm', relations: {}, bubble: null, goal: null, facing: null, action: null, busy: false };
      const actor = { citizen, anchor, mixer, index, x: index === 0 ? -6.8 : x, z,
        dialogue: null, wander: null, nextWalk: 2.8 + index * 1.35 };
      cast.push(actor);
      mixer.update(.02, null, { ik: true, springs: false });
    }
    scene.add(root);
  } catch (error) {
    dispose();
    throw error;
  }

  const citizens = cast.map(actor => actor.citizen);
  let walkGrid;

  function openPoint(position, x, z) {
    const y = floorAt(x, z);
    if (!Number.isFinite(y)) return null;
    const point = { x, y, z };
    if (blocked(point, .28)) return null;
    return citizens.some(other => other.position !== position &&
      horizontal(other.position, point) < .64 &&
      horizontal(other.position, point) < horizontal(other.position, position)) ? null : point;
  }

  function routeTo(position, goal) {
    walkGrid ??= buildWalkGrid(floorAt, blocked);
    const nearby = [{ x: goal.x, z: goal.z }];
    for (const distance of [.45, .82, 1.22]) {
      for (let step = 0; step < 8; step++) {
        const angle = step * Math.PI / 4;
        nearby.push({ x: goal.x + distance * Math.cos(angle), z: goal.z + distance * Math.sin(angle) });
      }
    }
    nearby.sort((a, b) => horizontal(a, goal) + .12 * horizontal(a, position) -
      horizontal(b, goal) - .12 * horizontal(b, position));
    for (const { x, z } of nearby) {
      const point = openPoint(position, x, z);
      if (!point) continue;
      const route = walkGrid.route(position, point, { maxVisited: 2200 });
      if (route.points?.length) return route.points;
    }
    return [];
  }

  function moveToward(position, target, step) {
    const dx = target.x - position.x;
    const dz = target.z - position.z;
    const distance = Math.hypot(dx, dz);
    const stride = Math.min(distance, step);
    if (stride <= 0) return null;
    const scale = stride / distance;
    const stepX = position.x + dx * scale;
    const stepZ = position.z + dz * scale;
    const direct = openPoint(position, stepX, stepZ);
    if (direct && Math.abs(direct.y - position.y) <= .24) return direct;

    const heading = Math.atan2(dz, dx);
    for (const turn of sidesteps) {
      const axisX = Math.cos(heading + turn);
      const axisZ = Math.sin(heading + turn);
      const adjacent = openPoint(position, position.x + axisX * .3, position.z + axisZ * .3);
      if (!adjacent || Math.abs(adjacent.y - position.y) > .24) continue;
      const next = openPoint(position, position.x + axisX * stride, position.z + axisZ * stride);
      if (next && Math.abs(next.y - position.y) <= .24) return next;
    }
    return null;
  }

  function tick(dt) {
    if (disposed || !root.visible || !Number.isFinite(dt) || dt < 0) return;
    dt = Math.min(dt, .1);
    elapsed += dt;
    for (const actor of cast) {
      const { citizen, anchor, mixer } = actor;
      const { position, busy, action, facing, mood } = citizen;
      if (!busy && !actor.wander && elapsed >= actor.nextWalk) {
        const swing = (Math.floor(elapsed / 4 + actor.index) % 2) * 2 - 1;
        const z = Math.abs(position.x - actor.x) > .15 ? actor.z : actor.z + swing * (1.2 + actor.index * .21);
        actor.wander = { x: actor.x, z };
      }
      const goal = citizen.goal || (!busy && actor.wander);
      const gait = travelClips.has(action) ? action : busy ? 'walk_brisk' : 'walk';
      const stride = gait === 'flee_run' || gait === 'jog' ? 2.55 : busy ? 1.72 : .83;
      let moving = false;
      let dx = 0;
      let dz = 0;
      if (goal) {
        if (busy && (actor.goal !== goal || elapsed >= actor.retryRoute)) {
          actor.goal = goal;
          actor.route = routeTo(position, goal);
          actor.retryRoute = elapsed + (actor.route.length ? 3 : .75);
        }
        const route = busy ? actor.route : null;
        while (route?.length && horizontal(route[0], position) <= .09) route.shift();
        const target = busy ? route?.[0] : goal;
        const next = target && horizontal(target, position) > .09 && moveToward(position, target, dt * stride);
        if (next) {
          dx = next.x - position.x;
          dz = next.z - position.z;
          position.copy(next);
          moving = true;
        }
        if (!moving && actor.wander === goal) {
          actor.wander = null;
          actor.nextWalk = elapsed + 2.2 + actor.index * .27;
        }
      } else {
        actor.goal = null;
      }
      if (!moving && facing) {
        dx = facing.x - position.x;
        dz = facing.z - position.z;
      }
      if ((moving || facing) && Math.hypot(dx, dz) > .05) {
        const angle = Math.atan2(dx, dz) - anchor.rotation.y;
        const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
        anchor.rotation.y += MathUtils.clamp(turn, -dt * 6, dt * 6);
      }
      const gesture = STREET_MOTIONS[action];
      const base = moving ? gait : gesture?.base || 'idle_neutral';
      const upper = moving ? null : gesture?.upper;
      mixer.play(base, .19);
      mixer.play(upper || null, .17, true);
      mixer.speed = moving ? stride : null;
      mixer.groundY = position.y;
      anchor.updateMatrixWorld(true);
      mixer.update(dt, null, { ik: true, springs: false, posture: { mood, moving } });
    }
  }

  const hitBox = new Box3();
  const hit = new Vector3();
  const world = new Vector3();
  function pick(raycaster) {
    if (disposed || !root.visible) return null;
    let nearest = null;
    let distance = Infinity;
    for (const { citizen, anchor } of cast) {
      anchor.getWorldPosition(world);
      hitBox.min.set(world.x - .36, world.y + .05, world.z - .36);
      hitBox.max.set(world.x + .36, world.y + 1.87, world.z + .36);
      if (!raycaster.ray.intersectBox(hitBox, hit)) continue;
      const range = raycaster.ray.origin.distanceTo(hit);
      if (range >= distance || range < raycaster.near || range > raycaster.far) continue;
      distance = range;
      nearest = citizen;
    }
    return nearest;
  }

  const cameraPoint = new Vector3();
  const screen = new Vector3();
  function layoutBubbles(camera, lang) {
    if (disposed) return;
    const positions = [];
    const viewWidth = globalThis.innerWidth || 1440;
    const viewHeight = globalThis.innerHeight || 900;
    const mobile = viewWidth <= 560;
    const upper = 1 - 2 * (mobile ? 56 : 80) / viewHeight;
    const lower = -1 + 2 * (mobile ? 44 : 52) / viewHeight;
    const minWidth = Math.min(mobile ? .62 : .22, 176 / viewWidth);
    const maxWidth = mobile ? .62 : .22;
    camera.updateWorldMatrix(true, false);
    for (const actor of cast) {
      const { anchor, citizen } = actor;
      const text = citizen.bubble?.[lang] || citizen.bubble?.en;
      if (actor.dialogue) actor.dialogue.sprite.visible = false;
      if (!root.visible || !text) continue;
      if (!actor.dialogue) {
        actor.dialogue = makeBubble();
        root.add(actor.dialogue.sprite);
      }
      const { dialogue } = actor;
      if (dialogue.text !== text) dialogue.draw(text);
      anchor.getWorldPosition(world);
      world.y += 2.23;
      cameraPoint.copy(world).applyMatrix4(camera.matrixWorldInverse);
      screen.copy(world).project(camera);
      if (cameraPoint.z >= -.85 || screen.z > 1 || Math.abs(screen.x) > 1.04 || Math.abs(screen.y) > 1.1) continue;
      const depth = camera.isPerspectiveCamera ? -cameraPoint.z : 1;
      const projectionX = camera.projectionMatrix.elements[0];
      const projectionY = camera.projectionMatrix.elements[5];
      const halfWidth = MathUtils.clamp(1.4 * projectionX / depth, minWidth, maxWidth);
      const width = halfWidth * 2 * depth / projectionX;
      const halfHeight = width * projectionY / (8 * depth);
      dialogue.sprite.scale.set(width, width / 4, 1);
      const x = MathUtils.clamp(screen.x, -.96 + halfWidth, .96 - halfWidth);
      const y = MathUtils.clamp(screen.y, lower + halfHeight, upper - halfHeight);
      positions.push({ dialogue, x, y, z: screen.z, halfWidth, halfHeight });
    }
    positions.sort((a, b) => a.z - b.z);
    const laidOut = [];
    for (const item of positions) {
      const { x, z, halfWidth, halfHeight, dialogue } = item;
      const candidates = [item.y];
      const sharesColumns = other => Math.abs(x - other.x) < halfWidth + other.halfWidth;
      for (const other of laidOut) {
        if (!sharesColumns(other)) continue;
        const gap = halfHeight + other.halfHeight + .018;
        candidates.push(other.y + gap, other.y - gap);
      }
      candidates.sort((a, b) => Math.abs(a - item.y) - Math.abs(b - item.y));
      const y = candidates.find(candidate => candidate + halfHeight <= upper + 1e-6 &&
        candidate - halfHeight >= lower - 1e-6 && laidOut.every(other => !sharesColumns(other) ||
          Math.abs(candidate - other.y) >= halfHeight + other.halfHeight + .017));
      if (y === undefined) continue;
      laidOut.push({ ...item, y });
      world.set(x, y, z).unproject(camera);
      dialogue.sprite.position.copy(root.worldToLocal(world));
      dialogue.sprite.visible = true;
    }
  }

  return { root, citizens, tick, dispose, pick, layoutBubbles };
}
