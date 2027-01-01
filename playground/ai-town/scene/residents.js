import * as THREE from 'three';
import { attachCast } from './twinbridge.js';

// Articulated 3D figures for the ten river-town residents (plus deterministic fallback)
// with Twinbridge skinning and bilingual action-driven poses.
// Consumes frame.people read-only; freezes cleanly when dt === 0.

const RESIDENT_STYLES = {
  Marta: {
    coat: '#f5edd9',
    pants: '#b99c72',
    hair: '#77391d',
    hairStyle: 'ponytail',
    hat: { type: 'sunhat', color: '#e6be78', band: '#a64d36' },
    prop: 'camera',
    satchel: '#9e532e',
    scale: 0.99,
  },
  Gino: {
    coat: '#8f999d',
    pants: '#4b5665',
    hair: '#e5e7e0',
    hairStyle: 'short',
    hat: { type: 'sunhat', color: '#edd086', band: '#7b4933' },
    glasses: 'round',
    moustache: true,
    scale: 1.04,
  },
  Leo: {
    coat: '#e0a960',
    pants: '#3a485e',
    hair: '#52291f',
    hairStyle: 'short',
    hat: { type: 'cap', color: '#426e61' },
    apron: '#faf1db',
    scale: 1.04,
  },
  Gabriella: {
    coat: '#b84634',
    pants: '#e8e0c4',
    hair: '#7e3b1f',
    hairStyle: 'bun',
    scarf: '#f5d999',
    apron: '#f7efe0',
    scale: 0.97,
  },
  Arturo: {
    coat: '#2e7c78',
    pants: '#34495e',
    hair: '#5a3d31',
    hairStyle: 'short',
    hat: { type: 'cap', color: '#276562' },
    satchel: '#9c512c',
    scale: 1.06,
  },
  Bianca: {
    coat: '#f0e8d3',
    pants: '#41698e',
    hair: '#29212c',
    hairStyle: 'ponytail',
    hat: { type: 'beret', color: '#ad4b45' },
    glasses: 'shades',
    scale: 0.96,
  },
  Ada: {
    coat: '#b8443b',
    pants: '#e4c693',
    hair: '#692f1e',
    hairStyle: 'ponytail',
    scarf: '#fff0c8',
    headband: '#e8b45c',
    scale: 0.98,
  },
  Nora: {
    coat: '#f0b840',
    pants: '#3d6173',
    hair: '#693d28',
    hairStyle: 'ponytail',
    satchel: '#7d5a3b',
    ribbon: '#d94f5c',
    scale: 0.96,
  },
  Luca: {
    coat: '#5f8b52',
    pants: '#40465e',
    hair: '#3e2b22',
    hairStyle: 'short',
    scarf: '#d9c59a',
    scale: 1.07,
  },
  Sofia: {
    coat: '#e68846',
    pants: '#525569',
    hair: '#a65226',
    hairStyle: 'bob',
    headband: '#f7e7c2',
    scarf: '#f8ebd0',
    scale: 1.0,
  },
};

function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function fallbackStyle(id) {
  const h = hashId(id);
  const coats = ['#c95d47', '#4a7f78', '#d79e4a', '#647aa3', '#9d6b8e', '#769156'];
  const pants = ['#455264', '#8b7359', '#d8c9a8', '#3c4a47'];
  const hairs = ['#4a2d21', '#6e3d24', '#2c2529', '#945b33'];
  const styles = ['short', 'ponytail', 'bob', 'bun'];
  return {
    coat: coats[h % coats.length],
    pants: pants[(h >>> 4) % pants.length],
    hair: hairs[(h >>> 8) % hairs.length],
    hairStyle: styles[(h >>> 12) % styles.length],
    scale: 0.96 + (h % 11) * 0.01,
  };
}

function resolveHairColor(baseHair, age) {
  if (typeof age === 'number' && age >= 72) return '#eef0ea';
  if (typeof age === 'number' && age >= 60) return '#c2bcb2';
  return baseHair;
}

export function residentStyle(id,age) {
  const style=RESIDENT_STYLES[id] ?? fallbackStyle(id);
  return {...style,hair:resolveHairColor(style.hair,age)};
}

function classifyPose(moving, actionText) {
  if (moving) return 'walk';
  const text = typeof actionText === 'string' ? actionText : '';
  if (/拍|取景|photo|camera/i.test(text)) return 'photo';
  if (/烤|揉|整理|编目|搬|理花|花束|裁|缝|陶|拉坯|上工|印|工作|bake|knead|catalog|crate|flower|tailor|potter|work|print|shift/i.test(text)) {
    return 'work';
  }
  if (/谈|聊|见|打招呼|招呼|寒暄|chat|talk|meet|greet|visit/i.test(text)) return 'talk';
  if (/喝|吃|咖啡|茶|早饭|早餐|歇|休息|drink|eat|coffee|tea|meal|breakfast|rest|sip/i.test(text)) return 'sip';
  return 'idle';
}

export function createResidentManager(scene) {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'fb2-residents';
  scene.add(rootGroup);

  const sharedHitGeo = new THREE.CylinderGeometry(0.56, 0.56, 2.08, 12);
  const outerRingGeo = new THREE.RingGeometry(0.46, 0.58, 40);
  const innerRingGeo = new THREE.RingGeometry(0.32, 0.37, 36);
  const hoverRingGeo = new THREE.RingGeometry(0.44, 0.51, 32);
  const beaconGeo = new THREE.OctahedronGeometry(0.16, 0);

  const disposables = {
    geometries: [sharedHitGeo, outerRingGeo, innerRingGeo, hoverRingGeo, beaconGeo],
    materials: new Map(),
  };

  function getMat(color, opts = {}) {
    const key = `${color}|${opts.roughness ?? 0.76}|${opts.basic ? 'b' : 's'}|${opts.opacity ?? 1}`;
    if (!disposables.materials.has(key)) {
      const mat = opts.basic
        ? new THREE.MeshBasicMaterial({
            color,
            side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
            transparent: (opts.opacity ?? 1) < 1,
            opacity: opts.opacity ?? 1,
          })
        : new THREE.MeshStandardMaterial({
            color,
            roughness: opts.roughness ?? 0.76,
            metalness: opts.metalness ?? 0.04,
            emissive: opts.emissive ?? 0x000000,
            emissiveIntensity: opts.emissiveIntensity ?? 0,
          });
      disposables.materials.set(key, mat);
    }
    return disposables.materials.get(key);
  }

  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.materials.set('__hit__', hitMat);


  const actors = new Map();

  function buildResident(id, age) {
    const style = RESIDENT_STYLES[id] ?? fallbackStyle(id);

    const anchor = new THREE.Group();
    anchor.name = `resident-${id}`;
    rootGroup.add(anchor);

    const figureGroup = new THREE.Group();
    const ageScale = typeof age === 'number' && age < 12 ? 0.68 : 1.0;
    const scale = (style.scale ?? 1.0) * ageScale;
    figureGroup.scale.setScalar(scale);
    anchor.add(figureGroup);


    // Selection & hover indicators aligned with the pavement.
    const selectionRingGroup = new THREE.Group();
    selectionRingGroup.position.y = 0.035;
    selectionRingGroup.visible = false;
    const outerRing = new THREE.Mesh(
      outerRingGeo,
      getMat('#ffdf78', { basic: true, doubleSide: true, opacity: 0.96 }),
    );
    outerRing.rotation.x = -Math.PI * 0.5;
    const innerRing = new THREE.Mesh(
      innerRingGeo,
      getMat('#fffdf0', { basic: true, doubleSide: true, opacity: 0.9 }),
    );
    innerRing.rotation.x = -Math.PI * 0.5;
    selectionRingGroup.add(outerRing, innerRing);
    anchor.add(selectionRingGroup);

    const hoverRingGroup = new THREE.Group();
    hoverRingGroup.position.y = 0.03;
    hoverRingGroup.visible = false;
    const hoverRing = new THREE.Mesh(
      hoverRingGeo,
      getMat('#ffffff', { basic: true, doubleSide: true, opacity: 0.62 }),
    );
    hoverRing.rotation.x = -Math.PI * 0.5;
    hoverRingGroup.add(hoverRing);
    anchor.add(hoverRingGroup);

    const beacon = new THREE.Mesh(
      beaconGeo,
      getMat('#ffd257', {
        roughness: 0.25,
        metalness: 0.2,
        emissive: 0xffb32c,
        emissiveIntensity: 0.72,
      }),
    );
    beacon.scale.set(0.95, 1.35, 0.95);
    beacon.position.y = 2.15 * scale;
    beacon.visible = false;
    anchor.add(beacon);

    const hitMesh = new THREE.Mesh(sharedHitGeo, hitMat);
    hitMesh.position.y = 1.02 * scale;
    hitMesh.userData.residentId = id;
    anchor.add(hitMesh);

    const seedPhase = (hashId(id) % 628) / 100;

    return {
      id,
      anchor,
      figureGroup, ...attachCast(id,figureGroup,disposables),
      selectionRingGroup,
      hoverRingGroup,
      beacon,
      hitMesh,
      scale,
      initialized: false,
      lastX: 0,
      lastZ: 0,
      displayYaw: 0,
      phase: 0.85 + seedPhase,
      seedPhase,
      strideBlend: 0,
      poseKind: 'idle',
      headHeight: 1.88 * scale,
      seenEpoch: 0,
    };
  }

  let syncEpoch = 0;

  function sync(people, dt, elapsed, selectedId, hoveredId) {
    syncEpoch += 1;
    const list = Array.isArray(people) ? people : [];
    const paused = dt <= 0;
    const smoothRate = paused ? 1 : 1 - Math.exp(-Math.max(dt, 0.001) * 14);

    for (const person of list) {
      if (!person || typeof person.id !== 'string') continue;
      let actor = actors.get(person.id);
      if (!actor) {
        actor = buildResident(person.id, person.age);
        actors.set(person.id, actor);
      }
      actor.seenEpoch = syncEpoch;
      actor.anchor.visible = true;

      const px = Number.isFinite(person.x) ? person.x : 0;
      const pz = Number.isFinite(person.z) ? person.z : 0;
      const py = 0;
      const slopeZ = 0;
      const targetYaw = Number.isFinite(person.yaw) ? person.yaw : 0;
      const poseKind = classifyPose(Boolean(person.moving), person.action);
      actor.poseKind = poseKind;

      if (!actor.initialized) {
        actor.lastX = px;
        actor.lastZ = pz;
        actor.displayYaw = targetYaw;
        actor.strideBlend = person.moving ? 1 : 0;
        actor.initialized = true;
      } else if (!paused) {
        const dist = Math.hypot(px - actor.lastX, pz - actor.lastZ);
        actor.lastX = px;
        actor.lastZ = pz;

        if (person.moving) {
          actor.phase += dist > 0.0005 ? dist * 6.4 : dt * 5.2;
        }
        const targetBlend = person.moving ? 1 : 0;
        actor.strideBlend += (targetBlend - actor.strideBlend) * (1 - Math.exp(-Math.max(dt, 0.016) * 11));

        const deltaYaw = Math.atan2(Math.sin(targetYaw - actor.displayYaw), Math.cos(targetYaw - actor.displayYaw));
        actor.displayYaw += deltaYaw * smoothRate;
      }

      actor.anchor.position.set(px, py, pz);
      actor.figureGroup.rotation.y = actor.displayYaw;

      if (!paused || !actor.poseApplied) {
        actor.poseApplied = true;
        const swing = Math.sin(actor.phase) * actor.strideBlend;
        const lift = Math.abs(Math.sin(actor.phase)) * actor.strideBlend;
        const idleBreath = Math.sin(elapsed * 2.4 + actor.seedPhase) * 0.013;

        // Torso & head posture.
        actor.body.position.y = 1.092 + idleBreath + 0.042 * lift;
        actor.body.rotation.x = 0.07 * actor.strideBlend;
        actor.body.rotation.y = 0.095 * swing;
        actor.head.rotation.x = 0;
        actor.head.rotation.y = 0;
        actor.head.rotation.z = 0.03 * Math.cos(elapsed * 2.1 + actor.seedPhase);

        // Two-segment leg kinematics with natural knee bend during swing phase.
        actor.leftLeg.rotation.x = swing * 0.62;
        actor.rightLeg.rotation.x = -swing * 0.62;
        actor.leftShin.rotation.x = Math.max(0, -Math.cos(actor.phase)) * 0.48 * actor.strideBlend;
        actor.rightShin.rotation.x = Math.max(0, Math.cos(actor.phase)) * 0.48 * actor.strideBlend;

        // Pose-specific upper-body & forearm choreography.
        if (poseKind === 'work') {
          const workBeat = Math.sin(elapsed * 5.2 + actor.seedPhase);
          actor.body.rotation.x = 0.1;
          actor.head.rotation.x = 0.14 + 0.05 * workBeat;
          actor.leftArm.rotation.x = -0.62 + 0.2 * workBeat;
          actor.leftArm.rotation.z = -0.14;
          actor.leftForearm.rotation.x = -0.58 - 0.18 * workBeat;
          actor.rightArm.rotation.x = -0.66 - 0.2 * workBeat;
          actor.rightArm.rotation.z = 0.14;
          actor.rightForearm.rotation.x = -0.62 + 0.18 * workBeat;
        } else if (poseKind === 'talk') {
          actor.head.rotation.y = 0.14 * Math.sin(elapsed * 2.4 + actor.seedPhase);
          actor.leftArm.rotation.x = -0.34 + 0.14 * Math.sin(elapsed * 3.6 + actor.seedPhase);
          actor.leftArm.rotation.z = -0.12;
          actor.leftForearm.rotation.x = -0.55;
          actor.rightArm.rotation.x = -0.82 + 0.26 * Math.sin(elapsed * 4.5 + 0.9);
          actor.rightArm.rotation.z = 0.18 + 0.1 * Math.cos(elapsed * 4.5);
          actor.rightForearm.rotation.x = -0.65;
        } else if (poseKind === 'sip') {
          const sipWave = Math.max(0, Math.sin(elapsed * 1.6 + actor.seedPhase));
          actor.leftArm.rotation.x = -0.14;
          actor.leftArm.rotation.z = 0;
          actor.leftForearm.rotation.x = -0.25;
          actor.rightArm.rotation.x = -0.48 - 0.45 * sipWave;
          actor.rightArm.rotation.z = -0.12;
          actor.rightForearm.rotation.x = -0.78 - 0.35 * sipWave;
          actor.head.rotation.x = -0.06 * sipWave;
        } else if (poseKind === 'photo') {
          actor.leftArm.rotation.x = -1.05;
          actor.leftArm.rotation.z = 0.18;
          actor.leftForearm.rotation.x = -0.85;
          actor.rightArm.rotation.x = -1.08;
          actor.rightArm.rotation.z = -0.18;
          actor.rightForearm.rotation.x = -0.85;
          actor.head.rotation.x = 0.08;
        } else {
          // Walk or relaxed idle.
          actor.leftArm.rotation.x = -swing * 0.52;
          actor.leftArm.rotation.z = 0;
          actor.leftForearm.rotation.x = -0.14 - Math.max(0, swing) * 0.32;
          actor.rightArm.rotation.x = swing * 0.52;
          actor.rightArm.rotation.z = 0;
          actor.rightForearm.rotation.x = -0.14 - Math.max(0, -swing) * 0.32;
        }
      }

      // Selection & hover indicators aligned with the pavement.
      const isSelected = selectedId != null && person.id === selectedId;
      const isHovered = !isSelected && hoveredId != null && person.id === hoveredId;

      actor.selectionRingGroup.visible = isSelected;
      actor.beacon.visible = isSelected;
      actor.hoverRingGroup.visible = isHovered;

      if (isSelected) {
        const pulse = 1 + 0.08 * Math.sin(elapsed * 4.5);
        actor.selectionRingGroup.rotation.z = slopeZ;
        actor.selectionRingGroup.scale.setScalar(pulse);
        actor.beacon.position.y = (2.18 + 0.1 * Math.sin(elapsed * 3.8)) * actor.scale;
        actor.beacon.rotation.y = elapsed * 1.9;
      }
      if (isHovered) {
        actor.hoverRingGroup.rotation.z = slopeZ;
      }
    }

    for (const actor of actors.values()) {
      if (actor.seenEpoch !== syncEpoch) {
        actor.anchor.visible = false;
      }
    }
  }

  function getPickTargets() {
    const targets = [];
    for (const actor of actors.values()) {
      if (actor.anchor.visible) targets.push(actor.hitMesh);
    }
    return targets;
  }

  function getResidentAnchor(id) {
    const actor = actors.get(id);
    if (!actor || !actor.anchor.visible) return null;
    return {
      position: actor.anchor.position,
      headHeight: actor.headHeight,
      leftLegAngle: actor.leftLeg.rotation.x,
      rightLegAngle: actor.rightLeg.rotation.x,
      poseKind: actor.poseKind,
    };
  }

  function dispose() {
    scene.remove(rootGroup);
    for (const g of disposables.geometries) g.dispose();
    for (const m of disposables.materials.values()) m.dispose();
    disposables.materials.clear();
    for(const actor of actors.values())actor.skeleton.dispose();
    actors.clear();
  }

  return { sync, getPickTargets, getResidentAnchor, dispose };
}
