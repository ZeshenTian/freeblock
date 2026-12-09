import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTownSfx } from '../client/audio/town-sfx.js';
import { createGodDirector, SKILLS } from '../client/director/god-director.js';
import { PROFILES } from '../client/director/town-cast.js';
import { createStreetTraffic } from '../client/world/street-traffic.js';

function createMockSession() {
  const cast = PROFILES.map(p => ({
    ...p,
    initialTemper: p.temper,
    home: { x: p.x, y: 0, z: p.z, yaw: 0 },
    position: { x: p.x, y: 0, z: p.z },
    relations: {},
    mood: 'calm',
    busy: false,
    goal: null,
    facing: null,
    action: null,
    bubble: null,
    hasCoffee: false,
    gesture: null,
    knockback: null,
  }));

  const sfx = createTownSfx();
  let splashes = 0;
  let spills = 0;
  let shakes = 0;

  const director = createGodDirector(cast, {
    onSplash: () => { splashes += 1; },
    onSpill: () => { spills += 1; },
    onSfx: name => { sfx.play(name); },
    onShake: () => { shakes += 1; },
  });

  const traffic = createStreetTraffic(null, {
    onEvent: event => director.vehicleEvent(event),
  });

  function advance(seconds, { stepTraffic = false, freezeHolder = false } = {}) {
    const dt = 0.05;
    const steps = Math.round(seconds / dt);
    for (let i = 0; i < steps; i++) {
      for (const actor of cast) {
        if (actor.knockback?.remaining > 0) {
          const step = Math.min(actor.knockback.remaining, dt * (actor.knockback.speed || 3.6));
          actor.position.x += actor.knockback.dirX * step;
          actor.position.z += actor.knockback.dirZ * step;
          actor.knockback.remaining -= step;
          if (actor.knockback.remaining <= 1e-4) actor.knockback = null;
        }
        if (actor.gesture) {
          actor.gesture.elapsed = (actor.gesture.elapsed || 0) + dt;
          if (actor.gesture.elapsed >= (actor.gesture.duration || 0.8)) {
            actor.gesture = null;
          }
        }
        if (actor.gesture?.lockMove) continue;
        if (freezeHolder && actor.hasCoffee) continue;
        if (actor.goal) {
          const dx = actor.goal.x - actor.position.x;
          const dz = actor.goal.z - actor.position.z;
          const dist = Math.hypot(dx, dz);
          const speed = actor.moveSpeed || 2.2;
          if (dist <= speed * dt) {
            actor.position.x = actor.goal.x;
            actor.position.z = actor.goal.z;
          } else {
            actor.position.x += (dx / dist) * speed * dt;
            actor.position.z += (dz / dist) * speed * dt;
          }
        }
      }
      if (stepTraffic) {
        traffic.step(dt, null, cast.map(c => c.position));
      }
      director.tick(dt, stepTraffic ? traffic.stats().blocked : 0);
    }
  }

  return {
    cast,
    sfx,
    director,
    traffic,
    advance,
    fx: () => ({ splashes, spills, shakes, sfxHistory: sfx.getHistory() }),
  };
}

test('10-citizen cast starts with Riley holding coffee and chains >= 3 relay interceptions', () => {
  const { cast, director, advance, fx } = createMockSession();
  assert.equal(Object.keys(SKILLS).length, 3);
  assert.equal(cast.length, 10);
  assert.equal(director.state().coffeeHolderId, 'riley');
  assert.equal(cast[0].hasCoffee, true);

  // Clicking the current coffee holder still triggers a nearby interceptor so every click has drama.
  assert.ok(director.issueSkill('riley', 'snatch_coffee'));
  advance(2.0);
  const firstHolder = director.state().coffeeHolderId;
  assert.notEqual(firstHolder, 'riley');
  assert.equal(director.state().snatchCount, 1);

  // Relay snatch #2: Leo intercepts from across the street.
  assert.ok(director.issueSkill('leo', 'snatch_coffee'));
  advance(4.5);
  assert.equal(director.state().coffeeHolderId, 'leo');
  assert.equal(director.state().snatchCount, 2);
  assert.equal(director.state().challenges[0], true);

  // Relay snatch #3: Nora cuts in and snowballs the chasing pack.
  assert.ok(director.issueSkill('nora', 'snatch_coffee'));
  advance(5.0);
  const st = director.state();
  assert.equal(st.coffeeHolderId, 'nora');
  assert.ok(st.snatchCount >= 3);
  assert.ok(st.chaserCount >= 3);
  assert.ok(cast.some(c => c.bubble?.en && c.bubble?.zh));

  const counts = fx();
  assert.ok(counts.splashes >= 3);
  assert.ok(counts.spills >= 3);
  assert.ok(counts.shakes >= 3);
  assert.ok(counts.sfxHistory.includes('snatch'));
});

test('Blocked coffee runner gets caught after >1.5s, spills coffee on pavement, and street auto-refills', () => {
  const { director, advance, fx } = createMockSession();
  assert.ok(director.issueSkill('jia', 'snatch_coffee'));
  advance(2.8);
  assert.equal(director.state().coffeeHolderId, 'jia');

  // Freeze holder past the 1.5s grace window so Riley catches up (< 0.95m) and causes a wipeout.
  advance(3.2, { freezeHolder: true });
  assert.equal(director.state().spillCount, 1);
  assert.equal(director.state().coffeeHolderId, null);
  assert.ok(fx().sfxHistory.includes('spill'));

  // Wait ~4.5s and confirm a fresh coffee spawns automatically so play never stalls.
  advance(4.8);
  assert.ok(director.state().coffeeHolderId);
});

test('Shove and scare stampede push pedestrians onto lanes, triggering emergency car brakes and horns', () => {
  const { cast, director, advance, fx } = createMockSession();

  assert.ok(director.issueSkill('mika', 'shove_chaos'));
  assert.ok(fx().sfxHistory.includes('shove'));
  assert.ok(cast.some(c => c.relations.mika === 'rivals'));

  assert.ok(director.issueSkill('riley', 'scare_crowd'));
  assert.ok(director.issueSkill('morgan', 'scare_crowd'));
  assert.ok(fx().sfxHistory.includes('scare'));
  assert.ok(cast.some(c => c.gesture?.pose === 'hands_up_cower'));

  // Advance traffic while panicked pedestrians bolt onto x = -1.7 and x = +1.7 lanes.
  let maxNoseDive = 0;
  for (let i = 0; i < 16; i++) {
    advance(0.25, { stepTraffic: true });
    for (const car of director.state().carsStopped ? [{ pitch: 0.05 }] : []) {
      maxNoseDive = Math.max(maxNoseDive, car.pitch);
    }
  }

  const st = director.state();
  const history = fx().sfxHistory;
  assert.ok(st.involvedCount >= 6, `expected >=6 involved, got ${st.involvedCount}`);
  assert.equal(st.challenges[2], true);
  assert.ok(st.carsStopped >= 1, `expected >=1 carsStopped, got ${st.carsStopped}`);
  assert.equal(st.challenges[1], true);
  assert.ok(history.includes('tire_screech'));
  assert.ok(history.includes('traffic_horn'));
  assert.ok(maxNoseDive > 0);
});

test('30-second Chaos Rush generates a bilingual Mercer Tabloid and reset restores clean baseline', () => {
  const { director, traffic, sfx, advance } = createMockSession();
  director.startRush(30);
  assert.equal(director.state().rushActive, true);

  director.issueSkill('jia', 'snatch_coffee');
  advance(2.5, { stepTraffic: true });
  director.issueSkill('leo', 'snatch_coffee');
  advance(4.5, { stepTraffic: true });
  director.issueSkill('morgan', 'scare_crowd');
  advance(23.5, { stepTraffic: true });

  const finished = director.state();
  assert.equal(finished.rushActive, false);
  assert.equal(finished.rushRemaining, 0);
  assert.ok(finished.tabloid);
  assert.ok(['S', 'A', 'B', 'C'].includes(finished.tabloid.grade));
  assert.equal(finished.tabloid.snatchCount, finished.snatchCount);
  assert.equal(finished.tabloid.carsStopped, finished.carsStopped);
  assert.equal(finished.tabloid.involvedCount, finished.involvedCount);
  assert.ok(finished.tabloid.headline.en && finished.tabloid.headline.zh);

  director.reset();
  traffic.reset();
  sfx.clearHistory();
  const clean = director.state();
  assert.equal(clean.snatchCount, 0);
  assert.equal(clean.spillCount, 0);
  assert.equal(clean.carsStopped, 0);
  assert.equal(clean.involvedCount, 0);
  assert.equal(clean.tabloid, null);
  assert.equal(clean.coffeeHolderId, 'riley');
  assert.deepEqual(clean.challenges, [false, false, false]);
  sfx.dispose();
  traffic.dispose();
});
