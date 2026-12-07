import {
  Box3, CanvasTexture, Group, MathUtils, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
} from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { LocomotionMixer, loadStreetMocap } from '../npc/locomotion-mixer.js';
import { STREET_MOTIONS } from '../npc/core-motions.js';
import { disposeModelAssets } from '../world/dispose-assets.js';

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
  const material = new SpriteMaterial({ map: texture, depthWrite: false, toneMapped: false });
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
      let fontSize = 32;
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
        dx = goal.x - position.x;
        dz = goal.z - position.z;
        const distance = Math.hypot(dx, dz);
        if (distance > .11) {
          const delta = Math.min(distance, dt * stride) / distance;
          const x = position.x + dx * delta;
          const z = position.z + dz * delta;
          const y = floorAt(x, z);
          const space = Number.isFinite(y) && Math.abs(y - position.y) <= .24 && !blocked({ x, y, z }, .28);
          const occupied = citizens.some(other => other !== citizen &&
            Math.hypot(other.position.x - x, other.position.z - z) < .65 &&
            Math.hypot(other.position.x - x, other.position.z - z) <
            Math.hypot(other.position.x - position.x, other.position.z - position.z));
          if (space && !occupied) {
            position.set(x, y, z);
            moving = true;
          }
        }
        if ((!moving || distance <= .11) && actor.wander === goal) {
          actor.wander = null;
          actor.nextWalk = elapsed + 2.2 + actor.index * .27;
        }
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
      if (cameraPoint.z >= -.85 || screen.z > 1 || Math.abs(screen.x) > 1.2 || Math.abs(screen.y) > 1.1) continue;
      const depth = camera.isPerspectiveCamera ? -cameraPoint.z : 1;
      const halfWidth = dialogue.sprite.scale.x * camera.projectionMatrix.elements[0] / (2 * depth);
      const halfHeight = dialogue.sprite.scale.y * camera.projectionMatrix.elements[5] / (2 * depth);
      positions.push({ dialogue, x: screen.x, y: screen.y, z: screen.z, halfWidth, halfHeight });
    }
    positions.sort((a, b) => a.y - b.y);
    const laidOut = [];
    for (const item of positions) {
      const { x, z, halfWidth, halfHeight, dialogue } = item;
      let { y } = item;
      for (const other of laidOut) {
        const gap = halfHeight + other.halfHeight + .018;
        if (Math.abs(x - other.x) < halfWidth + other.halfWidth && Math.abs(y - other.y) < gap) {
          y = other.y + gap;
        }
      }
      if (y + halfHeight > 1.03) continue;
      laidOut.push({ ...item, y });
      laidOut.sort((a, b) => a.y - b.y);
      world.set(x, y, z).unproject(camera);
      dialogue.sprite.position.copy(root.worldToLocal(world));
      dialogue.sprite.visible = true;
    }
  }

  return { root, citizens, tick, dispose, pick, layoutBubbles };
}
