import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSpatialSoundscape } from '../client/audio/spatial-soundscape.js';
import { createAutonomousCitizens } from '../client/director/autonomous-citizen.js';
import { createRadarMinimap } from '../client/world/radar-minimap.js';
import { createWorldZones, roomContains } from '../client/world/world-zones.js';
import { validateAndRepairBlueprint } from '../client/world/world-blueprint.js';
import { compileTown } from '../src/studio-world.js';

test('soundscape interpolates a rotated room threshold in both directions', () => {
  const slot = { id: 'slot_bank_lobby', position: { x: 10, y: 0, z: 2 }, yaw: Math.PI / 2, width: 6, depth: 6, height: 3 };
  const sound = createSpatialSoundscape();
  assert.equal(roomContains(slot, { x: 10.5, y: 0, z: 2 }), false);
  assert.equal(roomContains(slot, { x: 9, y: 0, z: 2 }), true);
  assert.equal(roomContains(slot, { x: 9, y: 5, z: 2 }), false);
  const indoors = { slots: [slot], position: { x: 9, y: 0, z: 2 }, weather: 'rain' };
  sound.update(.15, indoors);
  const entry = sound.getState();
  assert.equal(entry.zone, 'slot_bank_lobby');
  assert.ok(entry.lowpassHz > 750 && entry.lowpassHz < 16000);
  sound.update(.20, indoors);
  assert.equal(sound.getState().lowpassHz, 750);
  sound.update(.18, { ...indoors, position: { x: 11, y: 0, z: 2 } });
  assert.ok(sound.getState().lowpassHz < 14000);
  sound.update(.17, { ...indoors, position: { x: 11, y: 0, z: 2 } });
  assert.equal(sound.getState().lowpassHz, 16000);
  assert.equal(sound.getState().zone, 'street');
  sound.dispose();
});

test('zone actions dispatch once per entry, honor cooldown and catch a fast vehicle crossing', () => {
  const events = [];
  const actions = ['trigger_alarm', 'show_toast', 'play_sfx', 'switch_weather', 'mark_goal'];
  const engine = createWorldZones({
    zones: [{ id: 'bank_entry', bounds: { minX: 2, maxX: 4, minZ: -1, maxZ: 1 }, cooldown: 2, actions }],
    onAction: event => events.push(event),
  });
  engine.step(0, { player: { x: 0, z: 0 } });
  engine.step(.1, { player: { x: 3, z: 0 }, vehicle: { position: { x: 3, z: 0 } } });
  engine.step(.1, { player: { x: 3.5, z: 0 } });
  assert.deepEqual(events.map(event => event.action), actions);
  engine.step(.2, { player: { x: 6, z: 0 } });
  engine.step(.2, { player: { x: 3, z: 0 } });
  assert.equal(events.length, actions.length);
  engine.step(2, { player: { x: 6, z: 0 }, vehicle: { x: 0, z: 0 } });
  engine.step(.1, { player: { x: 6, z: 0 }, vehicle: { x: 6, z: 0 } });
  assert.equal(events.length, actions.length * 2);
  assert.equal(events.at(-1).actor, 'vehicle');
  assert.equal(engine.getLog().at(-1).zoneId, 'bank_entry');
  engine.getLog().at(-1).position.x = -800;
  assert.equal(engine.getLog().at(-1).position.x, 6);
  engine.dispose();
});

test('radar maps the player, shops, traffic, NPC state and expiring pulses into canvas space', () => {
  const drawCalls = new Map();
  const methods = ['setTransform', 'clearRect', 'save', 'beginPath', 'arc', 'clip', 'fillRect',
    'stroke', 'moveTo', 'lineTo', 'setLineDash', 'strokeRect', 'translate', 'rotate', 'closePath',
    'fill', 'restore', 'fillText'];
  const context = Object.fromEntries(methods.map(name => [name, () => drawCalls.set(name, (drawCalls.get(name) ?? 0) + 1)]));
  const canvas = { clientWidth: 168, getContext: () => context };
  const radar = createRadarMinimap(canvas);
  radar.setWorld({ walkBounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    roadGraph: { nodes: [{ id: 'a', x: -10, z: 0 }, { id: 'b', x: 10, z: 0 }], edges: [{ from: 'a', to: 'b' }] },
    roomSlots: [{ id: 'slot_bank', position: { x: 0, z: 4 } }],
    zones: [{ id: 'warning', x: 2, z: 3, radius: 1 }] });
  radar.pulse({ x: 0, z: 4 }, 'trigger_alarm');
  const frame = { position: { x: 0, z: 0 }, yaw: .5, traffic: [{ x: -2, z: 0 }],
    npcs: [{ id: 'nova', position: { x: 6, z: -4 }, state: 'crosswalk_yield' }] };
  radar.render(.2, frame);
  const state = radar.getStats();
  assert.ok(drawCalls.get('arc') >= 5);
  assert.deepEqual([state.roads, state.roomCount, state.npcCount, state.trafficCount, state.zoneCount, state.pulseCount], [1, 1, 1, 1, 1, 1]);
  assert.equal(state.player.yaw, .5);
  assert.ok(state.rooms[0].y > 84 && state.npcs[0].x > 84);
  radar.render(1.4, { ...frame, position: { x: 2, z: 0 } });
  assert.equal(radar.getStats().pulseCount, 0);
  assert.ok(radar.getStats().npcs[0].x < state.npcs[0].x);
  radar.dispose();
});

test('a citizen follows real generated collision and A* geometry, shops and reacts to a horn', async () => {
  const { blueprint } = validateAndRepairBlueprint({ scale: 'district_2x2', theme: 'tokyo_shibuya_rain', meta: { seed: 42 } });
  const town = await compileTown(blueprint, message => assert.fail(message));
  const events = [];
  const citizen = await createAutonomousCitizens({
    spawns: [{ id: 'nova', name: 'Nova', targetSlotId: 'slot_convenience_store' }],
    roomSlots: town.roomSlots, rooms: town.rooms, roadGraph: town.roadGraph, grid: town.grid, walking: town.walking,
    onEvent: event => events.push(event),
  });
  try {
    const initial = citizen.getState()[0];
    for (let i = 0; i < 220 && !citizen.getState()[0].inShop; i++) citizen.tick(.04);
    for (let i = 0; i < 90 && !citizen.getState()[0].visits; i++) citizen.tick(.04);
    const inside = citizen.getState()[0];
    assert.ok(inside.inShop && inside.visits > 0);
    assert.ok(Math.hypot(inside.position.x - initial.position.x, inside.position.z - initial.position.z) > 2);
    assert.ok(!town.walking.blocks(inside.position));
    assert.ok(events.some(event => event.state === 'crosswalk_yield'));
    assert.ok(events.some(event => event.type === 'entered_shop' && event.slotId === 'slot_convenience_store'));
    assert.equal(citizen.react('traffic_horn', { x: 999, z: 999 }), 0);
    assert.equal(citizen.react('traffic_horn', { ...inside.position, x: inside.position.x + 1 }), 1);
    citizen.setLanguage('zh');
    const reaction = citizen.getState()[0];
    assert.equal(reaction.state, 'react_to_horn_or_alarm');
    assert.ok(reaction.bubble.en && reaction.bubble.zh);
    for (let i = 0; i < 100; i++) citizen.tick(.04);
    assert.equal(citizen.getState()[0].bubble, null);
  } finally {
    citizen.dispose();
    town.dispose();
  }
});

test('three citizens keep taking turns through the same shop doorway amid live traffic', async () => {
  const { blueprint } = validateAndRepairBlueprint({ scale: 'district_2x2', theme: 'tokyo_shibuya_rain', meta: { seed: 42 } });
  const town = await compileTown(blueprint, message => assert.fail(message));
  const people = await createAutonomousCitizens({
    spawns: ['nova', 'ari', 'kai'].map(id => ({ id, targetSlotId: 'slot_convenience_store' })),
    roomSlots: town.roomSlots, rooms: town.rooms, roadGraph: town.roadGraph, grid: town.grid, walking: town.walking,
  });
  try {
    for (let i = 0; i < 2400; i++) {
      town.traffic.step(.05, null, people.getPositions());
      people.tick(.05, { traffic: town.traffic.stats() });
    }
    const counts = people.getState().map(npc => npc.visits);
    assert.equal(counts.length, 3);
    assert.ok(counts.every(count => count >= 2), `Visits by citizen: ${counts.join(', ')}`);
  } finally {
    people.dispose();
    town.dispose();
  }
});
