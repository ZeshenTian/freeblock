import { Group, Vector3 } from 'three';
import { createCitizenTour } from '../client/director/autonomous-citizen.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSpatialSoundscape } from '../client/audio/spatial-soundscape.js';
import { createRadarMinimap } from '../client/world/radar-minimap.js';
import { createWorldZones, roomContains } from '../client/world/world-zones.js';

test('soundscape interpolates a rotated room threshold in both directions', () => {
  const slot = {
    id: 'slot_bank_lobby',
    position: { x: 10, y: 0, z: 2 },
    yaw: Math.PI / 2,
    width: 6,
    depth: 6,
    height: 3,
  };
  const sound = createSpatialSoundscape();
  assert.equal(roomContains(slot, { x: 10.5, y: 0, z: 2 }), false);
  assert.equal(roomContains(slot, { x: 9, y: 0, z: 2 }), true);
  assert.equal(roomContains(slot, { x: 9, y: 5, z: 2 }), false);
  const indoors = { slots: [slot], position: { x: 9, y: 0, z: 2 }, weather: 'rain' };
  sound.update(0.15, indoors);
  const entry = sound.getState();
  assert.equal(entry.zone, 'slot_bank_lobby');
  assert.ok(entry.lowpassHz > 750 && entry.lowpassHz < 16000);
  sound.update(0.2, indoors);
  assert.equal(sound.getState().lowpassHz, 750);
  sound.update(0.18, { ...indoors, position: { x: 11, y: 0, z: 2 } });
  assert.ok(sound.getState().lowpassHz < 14000);
  sound.update(0.17, { ...indoors, position: { x: 11, y: 0, z: 2 } });
  assert.equal(sound.getState().lowpassHz, 16000);
  assert.equal(sound.getState().zone, 'street');
  sound.dispose();
});

test('zone actions dispatch once per entry, honor cooldown and catch a fast vehicle crossing', () => {
  const events = [];
  const actions = ['trigger_alarm', 'show_toast', 'play_sfx', 'switch_weather', 'mark_goal'];
  const engine = createWorldZones({
    zones: [{ id: 'bank_entry', bounds: { minX: 2, maxX: 4, minZ: -1, maxZ: 1 }, cooldown: 2, actions }],
    onAction: (event) => events.push(event),
  });
  engine.step(0, { player: { x: 0, z: 0 } });
  engine.step(0.1, { player: { x: 3, z: 0 }, vehicle: { position: { x: 3, z: 0 } } });
  engine.step(0.1, { player: { x: 3.5, z: 0 } });
  assert.deepEqual(
    events.map((event) => event.action),
    actions,
  );
  engine.step(0.2, { player: { x: 6, z: 0 } });
  engine.step(0.2, { player: { x: 3, z: 0 } });
  assert.equal(events.length, actions.length);
  engine.step(2, { player: { x: 6, z: 0 }, vehicle: { x: 0, z: 0 } });
  engine.step(0.1, { player: { x: 6, z: 0 }, vehicle: { x: 6, z: 0 } });
  assert.equal(events.length, actions.length * 2);
  assert.equal(events.at(-1).actor, 'vehicle');
  assert.equal(engine.getLog().at(-1).zoneId, 'bank_entry');
  engine.getLog().at(-1).position.x = -800;
  assert.equal(engine.getLog().at(-1).position.x, 6);
  engine.dispose();
});

test('radar maps the player, shops, traffic, NPC state and expiring pulses into canvas space', () => {
  const drawCalls = new Map();
  const methods = [
    'setTransform',
    'clearRect',
    'save',
    'beginPath',
    'arc',
    'clip',
    'fillRect',
    'stroke',
    'moveTo',
    'lineTo',
    'setLineDash',
    'strokeRect',
    'translate',
    'rotate',
    'closePath',
    'fill',
    'restore',
    'fillText',
  ];
  const context = Object.fromEntries(
    methods.map((name) => [name, () => drawCalls.set(name, (drawCalls.get(name) ?? 0) + 1)]),
  );
  const canvas = { clientWidth: 168, getContext: () => context };
  const radar = createRadarMinimap(canvas);
  radar.setWorld({
    walkBounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    roadGraph: {
      nodes: [
        { id: 'a', x: -10, z: 0 },
        { id: 'b', x: 10, z: 0 },
      ],
      edges: [{ from: 'a', to: 'b' }],
    },
    roomSlots: [{ id: 'slot_bank', position: { x: 0, z: 4 } }],
    zones: [{ id: 'warning', x: 2, z: 3, radius: 1 }],
  });
  radar.pulse({ x: 0, z: 4 }, 'trigger_alarm');
  const frame = {
    position: { x: 0, z: 0 },
    yaw: 0.5,
    traffic: [{ x: -2, z: 0 }],
    npcs: [{ id: 'nova', position: { x: 6, z: -4 }, state: 'crosswalk_yield' }],
  };
  radar.render(0.2, frame);
  const state = radar.getStats();
  assert.ok(drawCalls.get('arc') >= 5);
  assert.deepEqual(
    [state.roads, state.roomCount, state.npcCount, state.trafficCount, state.zoneCount, state.pulseCount],
    [1, 1, 1, 1, 1, 1],
  );
  assert.equal(state.player.yaw, 0.5);
  assert.ok(state.rooms[0].y > 84 && state.npcs[0].x > 84);
  radar.render(1.4, { ...frame, position: { x: 2, z: 0 } });
  assert.equal(radar.getStats().pulseCount, 0);
  assert.equal(radar.getStats().npcs[0].x, state.npcs[0].x);
  radar.dispose();
});

test('one citizen visits each attached room, sits, and interrupts a visit on alarm', () => {
  const roomSlots = Array.from({ length: 9 }, (_, i) => ({
    id: 'shop' + i,
    x: i * 6,
    y: 0,
    z: 0,
    width: 4,
    depth: 4,
    yaw: 0,
  }));
  const rooms = new Map(
    roomSlots.map((slot) => [
      slot.id,
      {
        slot,
        moduleId: 'custom',
        entry: { position: slot, outside: { ...slot, z: 0.8 }, inside: { ...slot, z: -1 } },
        affordances: {
          seats: [
            {
              seatPosition: { ...slot, z: -2, y: 0.46 },
              standUpPosition: { ...slot, z: -1.5 },
              sitFacing: { x: 0, z: 1 },
            },
          ],
        },
      },
    ]),
  );
  const anchor = new Group();
  const actor = { id: 'resident', anchor, position: new Vector3(0, 0, 1), mixer: { play() {}, update() {} } };
  const tour = createCitizenTour({
    actor,
    rooms,
    town: { roomSlots, roadGraph: { nodes: [] } },
    grid: { route: (a, b) => ({ points: [b] }) },
    walking: { floorAt: () => 0, blocks: () => false },
  });
  let interrupted = false;
  for (let t = 0; t < 3500; t++) {
    tour.tick(0.08, 'zh', () => false);
    const state = tour.getState();
    if (state.sitting && !interrupted) {
      assert.ok(state.inShop && state.bubble.en && state.bubble.zh);
      tour.react('alarm', actor.position);
      assert.equal(tour.getState().state, 'react_to_horn_or_alarm');
      assert.equal(tour.getState().sitting, false);
      interrupted = true;
    }
    if (state.visits === 9) break;
  }
  assert.ok(interrupted);
  assert.equal(tour.getState().visits, 9);
});

test('shop text clears the player, citizen and car crossing its usual radar label', () => {
  for (const width of [144, 192]) {
    const drawn = [];
    const ctx = new Proxy({
      measureText: () => ({ width: 23 }),
      fillText: (label, x, y) => drawn.push({ label, x, y }),
      fill: () => drawn.push({ paint: ctx.fillStyle }),
      stroke: () => drawn.push({ paint: ctx.strokeStyle }),
    }, { get: (target, key) => target[key] ?? (() => {}) });
    const radar = createRadarMinimap({ clientWidth: width, getContext: () => ctx });
    radar.setWorld({
      walkBounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
      roomSlots: [{ moduleId: 'mod_corner_cafe', position: { x: 0, z: 0 } }],
    });
    const mid = width / 2;
    const scale = (mid - 19) * 2 / Math.hypot(40, 40);
    const marker = { x: 0, z: -10 / scale };
    for (const [kind, radius] of [['player', 9], ['npc', 3.2], ['car', 2.25]]) {
      drawn.length = 0;
      radar.pulse(marker);
      radar.render(.16, {
        position: kind === 'player' ? marker : { x: 18, z: 18 },
        traffic: kind === 'car' ? [marker] : [],
        npcs: kind === 'npc' ? [marker] : [],
      });
      const labelIndex = drawn.findIndex(call => call.label === 'Cafe');
      assert.ok(labelIndex >= 0);
      const label = drawn[labelIndex];
      const dx = Math.max(0, Math.abs(label.x - mid) - 23 / 2);
      const markerY = mid - 10;
      const dy = Math.max(0, label.y - 9 - markerY, markerY - (label.y + 2));
      assert.ok(Math.hypot(dx, dy) > radius, kind + ' overlaps Cafe at ' + width);
      for (const paint of ['#f8f6e8', '#9dd9d2']) {
        const overlay = drawn.findLastIndex(call => call.paint === paint);
        assert.ok(overlay >= 0 && overlay < labelIndex, 'Player and event pulse render under shop text');
      }
    }
    radar.dispose();
  }
});

test('close first-person camera hides only the citizen rendering and restores it on exit', () => {
  const anchor = new Group();
  let updates = 0;
  const actor = { id: 'resident', anchor, position: anchor.position, mixer: {
    play() {}, update() { updates++; },
  } };
  const tour = createCitizenTour({
    actor, rooms: new Map(), town: { roomSlots: [], roadGraph: { nodes: [] } },
    walking: { floorAt: () => 0, blocks: () => false },
  });
  const tick = (x, y) => tour.tick(.016, 'en', () => false,
    x === null ? null : { x: actor.position.x + x, y, z: actor.position.z });
  tick(.11, 1.65);
  assert.equal(anchor.visible, false);
  assert.equal(updates, 1);
  assert.equal(tour.react('horn', { x: 1, z: 0 }), 1);
  tick(.70, 1.65);
  assert.equal(anchor.visible, false);
  assert.equal(tour.getState().state, 'react_to_horn_or_alarm');
  assert.equal(tour.getState().position.x, actor.position.x);
  tick(.95, 1.65);
  assert.equal(anchor.visible, true);
  tick(.70, 1.65);
  assert.equal(anchor.visible, true);
  tick(0, 1);
  assert.equal(anchor.visible, false);
  tick(null);
  assert.equal(anchor.visible, true);
  tick(.11, 5);
  assert.equal(anchor.visible, true);
});
