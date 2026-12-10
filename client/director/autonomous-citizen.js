import { BoxGeometry, CanvasTexture, CapsuleGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { LocomotionMixer, loadStreetMocap } from '../npc/locomotion-mixer.js';
import { disposeModelAssets } from '../world/dispose-assets.js';
import { roomContains } from '../world/world-zones.js';

const MODEL = './worlds/assets/mercer/npc/office.glb';
const MOTION = './worlds/assets/mercer/npc/street-mocap.glb';
const HORN = { en: 'That was close!', zh: '差点撞上了！' };
const ALARM = { en: 'Did the bank alarm go off?', zh: '银行警报响了？' };
const RADIUS = .28;
const height = 1.68;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const point = ({ x, y = 0, z }) => ({ x, y, z });
const positionFields = value => Number.isFinite(value?.x) && Number.isFinite(value?.z);

function person(index) {
  const model = new Group();
  const jacket = new MeshStandardMaterial({ color: [0xc88655, 0x78a4a1, 0xb38bbc][index % 3], roughness: .9 });
  const skin = new MeshStandardMaterial({ color: 0xad8061, roughness: .82 });
  const denim = new MeshStandardMaterial({ color: 0x374854, roughness: .9 });
  const shoe = new MeshStandardMaterial({ color: 0x283039, roughness: .78 });
  function add(geometry, material, x, y, z, parent = model) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const torso = add(new CapsuleGeometry(.21, .25, 4, 9), jacket, 0, 1.2, 0);
  torso.scale.z = .65;
  add(new SphereGeometry(.13, 13, 9), skin, 0, 1.62, .01);
  const legs = [], arms = [];
  for (const side of [-1, 1]) {
    const leg = new Group(), arm = new Group();
    leg.position.set(side * .105, .88, 0);
    arm.position.set(side * .235, 1.36, 0);
    arm.rotation.z = side * .11;
    model.add(leg, arm);
    legs.push(leg);
    arms.push(arm);
    add(new CapsuleGeometry(.083, .57, 3, 7), denim, 0, -.38, 0, leg);
    add(new BoxGeometry(.17, .11, .26), shoe, 0, -.82, .055, leg);
    add(new CapsuleGeometry(.056, .36, 3, 7), jacket, 0, -.23, 0, arm);
  }
  return { model, legs, arms };
}

function bubble(actor) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const material = new SpriteMaterial({ map: texture, sizeAttenuation: false, depthWrite: false, toneMapped: false, transparent: true });
  const sprite = new Sprite(material);
  sprite.position.y = 2.1;
  sprite.scale.set(.30, .065, 1);
  actor.anchor.add(sprite);
  return {
    draw(text) {
      sprite.visible = Boolean(text);
      if (!text) return;
      ctx.clearRect(0, 0, 512, 112);
      ctx.font = '600 32px system-ui, sans-serif';
      const width = Math.min(502, ctx.measureText(text).width + 42);
      ctx.beginPath();
      ctx.roundRect((512 - width) / 2, 6, width, 78, 17);
      ctx.moveTo(242, 83);
      ctx.lineTo(256, 103);
      ctx.lineTo(270, 83);
      ctx.closePath();
      ctx.fillStyle = '#172731';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#d9bb88';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff7e8';
      ctx.fillText(text, 256, 45, 462);
      texture.needsUpdate = true;
    },
    dispose() {
      sprite.removeFromParent();
      texture.dispose();
      material.dispose();
    },
  };
}

function roomEntry(slot, room) {
  if (room?.entry) return room.entry;
  const origin = slot.position ?? slot;
  const yaw = slot.yaw ?? 0;
  const at = d => ({ x: origin.x + Math.sin(yaw) * d, y: origin.y ?? 0, z: origin.z + Math.cos(yaw) * d });
  return { position: at(0), outside: at(.84), inside: at(-1.48) };
}

function nearVehicle(at, cars, next, distanceAhead) {
  const travel = distance(at, next);
  if (!travel) return null;
  const dirX = (next.x - at.x) / travel, dirZ = (next.z - at.z) / travel;
  return cars.find(car => {
    const p = car.position ?? car;
    if (!positionFields(p)) return false;
    const x = p.x - at.x, z = p.z - at.z;
    const longitudinal = x * dirX + z * dirZ;
    const lateral = Math.abs(x * dirZ - z * dirX);
    return longitudinal >= -.35 && longitudinal < distanceAhead && lateral < 1.45;
  });
}

export async function createAutonomousCitizens({ spawns = [], roomSlots = [], rooms, roadGraph, grid, walking, loader, onEvent } = {}) {
  const root = new Group();
  root.name = 'Studio autonomous citizens';
  root.userData.ciwCharacterLayer = true;
  root.userData.ciwNavigationExcluded = true;
  const actors = [];
  const slotTurns = new Map();
  let lang = 'en', disposed = false, clock = 0;
  let source, library;
  const specs = (spawns.autonomousNpcs ?? spawns).slice(0, 3);
  if (specs.length && loader) {
    const [model, mocap] = await Promise.allSettled([loader.loadAsync(MODEL), loadStreetMocap(MOTION)]);
    source = model.status === 'fulfilled' ? model.value.scene : null;
    library = mocap.status === 'fulfilled' ? mocap.value : null;
  }
  const nodes = new Map((roadGraph?.nodes ?? []).map(node => [node.id, node]));
  const entries = Array.isArray(rooms) ? rooms : [...(rooms?.values?.() ?? [])];
  const roomsById = new Map(entries.map(room => [room.slot.id, room]));

  function open(at, start = at, clearance = RADIUS) {
    if (!positionFields(at)) return null;
    const y = walking ? walking.floorAt(at.x, at.z, (start.y ?? 0) + .48, 1.4) : at.y ?? 0;
    if (!Number.isFinite(y) || walking?.blocks({ x: at.x, y, z: at.z }, clearance, height)) return null;
    return { x: at.x, y, z: at.z };
  }

  function around(at, reserve = []) {
    const candidates = [at];
    for (const r of [.45, .95, 1.5, 2.2, 3.2, 4.2]) {
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        candidates.push({ x: at.x + Math.sin(angle) * r, y: at.y, z: at.z + Math.cos(angle) * r });
      }
    }
    for (const candidate of candidates) {
      const valid = open(candidate);
      if (valid && !reserve.some(other => distance(valid, other) < .64)) return valid;
    }
    return null;
  }

  function report(actor, type, fields = {}) {
    const event = { type, id: actor.id, state: actor.state, time: clock, position: point(actor.anchor.position), ...fields };
    actor.history.push(event);
    if (actor.history.length > 24) actor.history.shift();
    onEvent?.(event);
  }

  function transition(actor, state, duration = 0) {
    if (state !== actor.state) {
      actor.state = state;
      report(actor, 'state_changed');
    }
    actor.timer = duration;
  }

  function route(actor, candidate) {
    actor.path = [];
    if (!candidate) return false;
    const start = point(actor.anchor.position);
    const goal = open(candidate, start);
    if (!goal || Math.abs(goal.y - start.y) > .32) return false;
    if (distance(start, goal) < .11) return true;
    const path = grid?.route(start, goal, { maxVisited: 3400 })?.points ?? (grid ? null : [goal]);
    if (!path?.length) return false;
    actor.path = path;
    return true;
  }

  function front(actor, push, lateral = 0) {
    const yaw = actor.slot.yaw ?? 0;
    const { x, y, z } = actor.entry.position;
    return { x: x + Math.sin(yaw) * push + Math.cos(yaw) * lateral, y,
      z: z + Math.cos(yaw) * push - Math.sin(yaw) * lateral };
  }

  function setText(actor, tokens) {
    actor.text = tokens;
    if (!actor.bubble && tokens) actor.bubble = bubble(actor);
    actor.bubble?.draw(tokens?.[lang]);
  }

  function seek(actor) {
    const seated = actor.room?.affordances?.seats ?? [];
    const available = seated.filter(item => !actors.some(other => other !== actor && other.seat?.objectId === item.objectId && other.room === actor.room));
    available.sort((a, b) => distance(actor.anchor.position, a.standUpPosition) - distance(actor.anchor.position, b.standUpPosition));
    for (const seat of available) {
      if (!route(actor, seat.standUpPosition)) continue;
      actor.seat = seat;
      transition(actor, 'seek_seat_and_sit');
      return;
    }
    const look = actor.room?.affordances?.approaches?.find(approach => approach.position && roomContains(actor.room, approach.position));
    const counter = front(actor, -Math.min(3.0, (actor.slot.depth ?? 8) * .42), -.65);
    if (!route(actor, look?.position || counter)) route(actor, actor.entry.inside);
    transition(actor, 'browse_fixture', 2.6);
  }

  function advance(actor, dt, cars) {
    const current = actor.anchor.position;
    while (actor.path.length && distance(current, actor.path[0]) < .11) actor.path.shift();
    const next = actor.path[0];
    if (!next) return 'arrived';
    if (nearVehicle(current, cars, next, 3.6)) return 'yield';
    const remaining = distance(current, next);
    const stride = Math.min(remaining, dt * (actor.state === 'react_to_horn_or_alarm' ? 1.96 : 1.45));
    const projected = { x: current.x + (next.x - current.x) * stride / remaining,
      z: current.z + (next.z - current.z) * stride / remaining };
    const openStep = open(projected, current);
    if (!openStep || Math.abs(openStep.y - current.y) > .24) return 'blocked';
    const crowds = candidate => actors.some(other => other !== actor && distance(other.anchor.position, candidate) < .52 &&
      distance(other.anchor.position, candidate) < distance(other.anchor.position, current) - 1e-5);
    if (crowds(openStep)) {
      const direction = Math.atan2(next.x - current.x, next.z - current.z);
      // Try forward and lateral detours without stepping through the actor in front.
      for (const turn of [.85, -.85, 1.42, -1.42, 1.95, -1.95]) {
        const sidestep = open({ x: current.x + Math.sin(direction + turn) * stride, y: current.y,
          z: current.z + Math.cos(direction + turn) * stride }, current);
        if (!sidestep || crowds(sidestep)) continue;
        actor.facing = direction + turn;
        current.set(sidestep.x, sidestep.y, sidestep.z);
        return 'moving';
      }
      return 'yield';
    }
    actor.facing = Math.atan2(openStep.x - current.x, openStep.z - current.z);
    current.set(openStep.x, openStep.y, openStep.z);
    return 'moving';
  }

  function leave(actor) {
    if (actor.seat) {
      const at = actor.seat.standUpPosition;
      actor.anchor.position.set(at.x, at.y, at.z);
      actor.seat = null;
      actor.sitting = false;
    }
    route(actor, actor.entry.outside);
    transition(actor, 'leave_shop_slot', 1.8);
  }

  function crossingPhase(actor, cars) {
    if (!cars.some(car => (car.speed ?? 0) > .7)) return false;
    const traffic = actor.traffic;
    const at = actor.anchor.position;
    const closest = [...nodes.values()].filter(node => Number.isFinite(node.signalOffset))
      .sort((a, b) => distance(at, a) - distance(at, b))[0];
    if (!closest || distance(at, closest) > 4.7) return false;
    const phase = traffic?.signals?.[closest.id];
    const next = actor.path[0] ?? actor.entry.inside;
    const axis = Math.abs(next.x - at.x) > Math.abs(next.z - at.z) ? 'east_west' : 'north_south';
    return phase !== 'uncontrolled' && phase === axis;
  }


  function grantTurns() {
    // A store's visitors wait on the sidewalk until the previous visitor clears the doorway.
    const waiting = actors.filter(actor => !slotTurns.has(actor.slot.id) && actor.state === 'sidewalk_stroll' &&
      !actor.path.length && actor.timer <= 0);
    waiting.sort((a, b) => a.turns - b.turns || a.index - b.index);
    for (const actor of waiting) {
      if (slotTurns.has(actor.slot.id)) continue;
      actor.turns++;
      if (!route(actor, actor.entry.outside)) {
        actor.timer = 1;
        continue;
      }
      actor.returning = false;
      actor.attempts = 0;
      slotTurns.set(actor.slot.id, actor);
    }
  }

  function returnHome(actor) {
    actor.returning = true;
    route(actor, actor.home);
    transition(actor, 'sidewalk_stroll', .45);
  }

  function releaseTurn(actor) {
    if (slotTurns.get(actor.slot.id) === actor) slotTurns.delete(actor.slot.id);
    actor.returning = false;
    actor.timer = .35;
  }

  function recover(actor) {
    if (actor.returning || slotTurns.get(actor.slot.id) !== actor) {
      returnHome(actor);
      return;
    }
    if (actor.state === 'seek_seat_and_sit' || actor.state === 'browse_fixture') {
      actor.seat = null;
      route(actor, actor.entry.inside);
      transition(actor, 'browse_fixture', 2.6);
    } else if (actor.state === 'leave_shop_slot') {
      route(actor, actor.entry.outside);
    } else {
      route(actor, actor.entry.outside);
      transition(actor, 'sidewalk_stroll', .4);
    }
  }

  for (const [index, spec] of specs.entries()) {
    const slot = roomSlots.find(item => item.id === spec.targetSlotId) ?? roomSlots[0];
    if (!slot) continue;
    const room = roomsById.get(slot.id);
    const entry = roomEntry(slot, room);
    const anchor = new Group();
    anchor.name = spec.id;
    const actor = { id: spec.id, name: spec.name ?? spec.id, anchor, slot, room, entry, index, state: 'sidewalk_stroll',
      path: [], facing: slot.yaw ?? 0, history: [], visits: 0, turns: 0, timer: .15 + index * .35, nextRetry: 0 };
    const home = around(positionFields(spec) ? spec : front(actor, 2.3, (index % 2 ? -1 : 1) * (3.35 + index * .55)),
      actors.map(other => other.anchor.position)) ?? around(entry.outside);
    if (!home) continue;
    actor.home = home;
    anchor.position.set(home.x, home.y, home.z);
    anchor.rotation.y = actor.facing;
    root.add(anchor);
    if (source && library) {
      const model = clone(source);
      anchor.add(model);
      anchor.updateWorldMatrix(true, true);
      try {
        actor.mixer = new LocomotionMixer({ scene: model, userData: {} }, library, { groundY: home.y });
      } catch {
        anchor.remove(model);
        model.traverse(node => node.skeleton?.dispose());
      }
    }
    if (!actor.mixer) {
      actor.fallback = person(index);
      anchor.add(actor.fallback.model);
    }
    actors.push(actor);
    report(actor, 'spawned');
  }

  return {
    root,
    tick(dt, { traffic = [], player } = {}) {
      if (disposed || !Number.isFinite(dt) || dt <= 0) return;
      dt = Math.min(dt, .12);
      clock += dt;
      const cars = traffic.cars ?? traffic;
      grantTurns();
      for (const actor of actors) {
        actor.traffic = traffic;
        actor.timer -= dt;
        const at = actor.anchor.position;
        const movingState = actor.state;
        let moving = false;
        if (actor.state === 'crosswalk_yield') {
          if (actor.timer <= 0 && !crossingPhase(actor, cars) && !nearVehicle(at, cars, actor.path[0] ?? actor.entry.inside, 3.1)) {
            const previous = actor.afterYield;
            transition(actor, previous);
            if (!actor.path.length && previous === 'enter_shop_slot') route(actor, actor.entry.inside);
          }
        } else {
          const trafficBodies = player && distance(player.position ?? player, at) < 1.6
            ? [...cars, player.position ?? player] : cars;
          const result = advance(actor, dt, trafficBodies);
          moving = result === 'moving';
          if (result === 'yield' && movingState !== 'react_to_horn_or_alarm') {
            actor.afterYield = movingState;
            transition(actor, 'crosswalk_yield', .5);
          } else if (result === 'blocked' && clock >= actor.nextRetry) {
            actor.nextRetry = clock + .75;
            recover(actor);
          } else if (result === 'arrived') {
            if (movingState === 'sidewalk_stroll' && actor.timer <= 0) {
              if (actor.returning) releaseTurn(actor);
              else if (slotTurns.get(actor.slot.id) === actor) {
                if (distance(at, actor.entry.outside) < .35) {
                  actor.afterYield = 'enter_shop_slot';
                  transition(actor, 'crosswalk_yield', .55);
                } else if (!route(actor, actor.entry.outside) && ++actor.attempts > 3) {
                  returnHome(actor);
                } else {
                  actor.timer = .75;
                }
              }
            } else if (movingState === 'enter_shop_slot') {
              if (!roomContains(actor.room ?? actor.slot, at)) {
                if (!route(actor, actor.entry.inside)) recover(actor);
              } else {
                actor.visits++;
                report(actor, 'entered_shop', { slotId: actor.slot.id });
                seek(actor);
              }
            } else if (movingState === 'seek_seat_and_sit') {
              if (!actor.sitting && actor.seat) {
                const seat = actor.seat;
                actor.sitting = true;
                at.set(seat.seatPosition.x, seat.standUpPosition.y, seat.seatPosition.z);
                actor.facing = Math.atan2(seat.sitFacing.x, seat.sitFacing.z);
                actor.timer = 3.1 + actor.index * .4;
                report(actor, 'sat_down', { objectId: seat.objectId });
              } else if (actor.timer <= 0) leave(actor);
            } else if (movingState === 'browse_fixture' && actor.timer <= 0) leave(actor);
            else if (movingState === 'leave_shop_slot' && !roomContains(actor.room ?? actor.slot, at)) {
              returnHome(actor);
            } else if (movingState === 'react_to_horn_or_alarm' && actor.timer <= 0) {
              setText(actor, null);
              if (slotTurns.get(actor.slot.id) === actor && roomContains(actor.room ?? actor.slot, at)) seek(actor);
              else recover(actor);
            }
          }
          if (movingState === 'react_to_horn_or_alarm' && actor.timer < .6) actor.facing = Math.atan2(actor.reaction.x - at.x, actor.reaction.z - at.z);
        }

        const yaw = actor.facing - actor.anchor.rotation.y;
        actor.anchor.rotation.y += Math.max(-dt * 9, Math.min(dt * 9, Math.atan2(Math.sin(yaw), Math.cos(yaw))));
        if (actor.mixer) {
          actor.mixer.play(moving ? 'walk' : actor.sitting ? 'sit_idle' : 'idle_neutral', .17);
          actor.mixer.speed = moving ? 1.45 : null;
          actor.mixer.groundY = at.y;
          actor.anchor.updateMatrixWorld(true);
          actor.mixer.update(dt, null, { ik: !actor.sitting, springs: false, posture: { moving,
            mood: actor.state === 'react_to_horn_or_alarm' ? 'startled' : 'calm' } });
        } else {
          const gait = moving ? Math.sin(clock * 9) * .53 : 0;
          const { model, legs, arms } = actor.fallback;
          model.position.y = actor.sitting ? -.36 : 0;
          legs[0].rotation.x = actor.sitting ? -1.3 : gait;
          legs[1].rotation.x = actor.sitting ? -1.3 : -gait;
          arms[0].rotation.x = -gait;
          arms[1].rotation.x = gait;
        }
      }
    },
    react(type, position) {
      if (disposed || !positionFields(position) || !/alarm|horn/i.test(type)) return 0;
      let count = 0;
      for (const actor of actors) {
        const at = actor.anchor.position;
        if (distance(at, position) > (/alarm/i.test(type) ? 17 : 11)) continue;
        const anxiety = /alarm/i.test(type) ? ALARM : HORN;
        actor.reaction = point(position);
        setText(actor, anxiety);
        if (actor.sitting) {
          const stand = actor.seat.standUpPosition;
          at.set(stand.x, stand.y, stand.z);
          actor.sitting = false;
          actor.seat = null;
        }
        transition(actor, 'react_to_horn_or_alarm', 2.5);
        actor.facing = Math.atan2(position.x - at.x, position.z - at.z);
        const away = new Vector3(at.x - position.x, 0, at.z - position.z).normalize().multiplyScalar(.9);
        const retreat = { x: at.x + away.x, y: at.y, z: at.z + away.z };
        route(actor, retreat);
        report(actor, 'reacted', { reaction: type, bubble: { ...anxiety } });
        count++;
      }
      return count;
    },
    setLanguage(next) {
      lang = next === 'zh' ? 'zh' : 'en';
      for (const actor of actors) if (actor.text) setText(actor, actor.text);
    },
    getState() {
      return actors.map(actor => ({ id: actor.id, name: actor.name, state: actor.state, position: point(actor.anchor.position),
        yaw: actor.anchor.rotation.y, targetSlotId: actor.slot.id, inShop: roomContains(actor.room ?? actor.slot, actor.anchor.position),
        visits: actor.visits, sitting: actor.sitting === true, bubble: actor.text ? { ...actor.text } : null,
        model: actor.mixer ? 'office_glb' : 'procedural', history: structuredClone(actor.history) }));
    },
    getPositions: () => actors.map(actor => actor.anchor.position),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const actor of actors) {
        actor.mixer?.dispose();
        actor.bubble?.dispose();
      }
      disposeModelAssets([root, source]);
      root.removeFromParent();
      root.clear();
    },
  };
}
