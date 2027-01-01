// Public entry point for FreeBlock 2.0 ten-resident simulation.
// Exports createSimulation({ seed, capacity, save }) -> { advance, snapshot, finishDay, save, nextDay, intervene }.

import {
  BEDTIME,
  BEDTIME_STEPS,
  FIXED_HZ,
  FIXED_STEP,
  RESIDENTS,
  SAVE_VERSION,
} from './data.js';
import { createTownEngine } from './engine.js';
import { Walkway } from './map.js';
import { createMoverSystem } from './mover.js';

export { english } from './english.js';

function isPlainObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function validateSave(raw) {
  if (!isPlainObject(raw)) {
    throw new RangeError('Save payload must be a plain object');
  }
  if (raw.version !== SAVE_VERSION) {
    throw new RangeError(`Unsupported save version: ${String(raw.version)}`);
  }
  const { clock, engine, mover } = raw;
  if (!isPlainObject(clock) || !isPlainObject(engine) || !isPlainObject(mover)) {
    throw new RangeError('Save payload missing clock, engine, or mover section');
  }
  if (
    !Number.isFinite(clock.elapsedSeconds) ||
    clock.elapsedSeconds < 0 ||
    clock.elapsedSeconds > BEDTIME ||
    !Number.isInteger(clock.stepCount) ||
    clock.stepCount < 0 ||
    clock.stepCount > BEDTIME_STEPS
  ) {
    throw new RangeError('Save payload has invalid clock state');
  }
  if (
    !Number.isFinite(engine.seed) ||
    (engine.capacity !== 1 && engine.capacity !== 2) ||
    !Number.isInteger(engine.day) ||
    engine.day < 1 ||
    !Number.isFinite(engine.t) ||
    engine.t < 0 ||
    engine.t > BEDTIME ||
    !Number.isInteger(engine.serial) ||
    engine.serial < 0 ||
    !Array.isArray(engine.events) ||
    !Array.isArray(engine.seats) ||
    !isPlainObject(engine.people) ||
    !isPlainObject(engine.shops) ||
    !isPlainObject(engine.treasury) ||
    !Number.isSafeInteger(engine.treasury.cash) ||
    engine.treasury.cash < 0 ||
    !isPlainObject(engine.outside) ||
    !isPlainObject(engine.ledger) ||
    !isPlainObject(engine.relations)
  ) {
    throw new RangeError('Save payload has invalid engine state');
  }
  if (
    !Number.isInteger(engine.price) ||
    engine.price < 2 ||
    engine.price > 10 ||
    !Number.isInteger(engine.tax) ||
    engine.tax < 0 ||
    engine.tax > 50 ||
    !Number.isInteger(engine.subsidy) ||
    engine.subsidy < 0 ||
    engine.subsidy > 5
  ) {
    throw new RangeError('Save payload has invalid policy state');
  }
  for (const shopId of ['bakery', 'books', 'dock']) {
    const s = engine.shops[shopId];
    if (
      !isPlainObject(s) ||
      !Number.isSafeInteger(s.cash) ||
      s.cash < 0 ||
      !Number.isInteger(s.wage) ||
      s.wage < 1 ||
      s.wage > 40 ||
      !Number.isInteger(s.stock) ||
      s.stock < 0 ||
      !Number.isInteger(s.orders) ||
      s.orders < 0
    ) {
      throw new RangeError(`Save payload missing or invalid shop: ${shopId}`);
    }
  }
  if (!isPlainObject(mover.bodies)) {
    throw new RangeError('Save payload has invalid mover state');
  }
  for (const def of RESIDENTS) {
    const p = engine.people[def.id];
    const b = mover.bodies[def.id];
    if (!isPlainObject(p) || p.id !== def.id || !Number.isSafeInteger(p.cash) || p.cash < 0) {
      throw new RangeError(`Save payload missing or invalid resident: ${def.id}`);
    }
    if (
      !isPlainObject(b) ||
      !Number.isFinite(b.x) ||
      !Number.isFinite(b.z) ||
      !Number.isFinite(b.yaw) ||
      !Number.isFinite(b.speed) ||
      !Number.isFinite(b.blocked)
    ) {
      throw new RangeError(`Save payload missing or invalid mover body: ${def.id}`);
    }
  }
}

export function createSimulation({ seed = 23, capacity = 2, save: savedPayload = null, compact = false } = {}) {
  let engine;
  let mover;
  let elapsedSeconds = 0;
  let stepCount = 0;

  const walk = new Walkway();

  if (savedPayload !== null && savedPayload !== undefined) {
    validateSave(savedPayload);
    const cloned = structuredClone(savedPayload);
    engine = createTownEngine({
      seed: cloned.engine.seed,
      capacity: cloned.engine.capacity,
      saved: cloned.engine, compact,
    });
    mover = createMoverSystem(walk, engine.state.list, cloned.mover);
    elapsedSeconds = cloned.clock.elapsedSeconds;
    stepCount = cloned.clock.stepCount;
  } else {
    if (!Number.isFinite(seed)) {
      throw new RangeError('Simulation seed must be a finite number');
    }
    if (capacity !== 1 && capacity !== 2) {
      throw new RangeError('Shift capacity must be 1 or 2');
    }
    engine = createTownEngine({ seed, capacity, compact });
    mover = createMoverSystem(walk, engine.state.list);
  }

  function stepOnce() {
    if (engine.state.ended) return;
    stepCount++;
    const nextTime = stepCount >= BEDTIME_STEPS ? BEDTIME : stepCount / FIXED_HZ;
    mover.advance(FIXED_STEP);
    engine.step(FIXED_STEP, nextTime, {
      arrived: mover.arrived,
      near: mover.near,
      position: mover.position,
    });
  }

  function advance(seconds) {
    if (engine.state.ended || !Number.isFinite(seconds) || seconds <= 0) return;
    elapsedSeconds = Math.min(BEDTIME, elapsedSeconds + seconds);
    const targetSteps = Math.min(BEDTIME_STEPS, Math.floor(elapsedSeconds * FIXED_HZ + 1e-9));
    while (stepCount < targetSteps && !engine.state.ended) {
      stepOnce();
    }
  }

  function finishDay() {
    if (engine.state.ended) return;
    elapsedSeconds = BEDTIME;
    while (stepCount < BEDTIME_STEPS && !engine.state.ended) {
      stepOnce();
    }
  }

  function nextDay() {
    if (!engine.state.ended) return false;
    elapsedSeconds = 0;
    stepCount = 0;
    return engine.nextDay(() => mover.resetToHomes());
  }

  function save() {
    return {
      version: SAVE_VERSION,
      clock: {
        elapsedSeconds,
        stepCount,
      },
      engine: engine.exportState(),
      mover: mover.exportState(),
    };
  }

  function intervene(cmd) {
    return engine.intervene(cmd);
  }

  function snapshot() {
    return engine.snapshot(mover.bodies);
  }

  function setAppointment(id, day) {
    if (!Object.hasOwn(engine.state.people,id) || (day !== null && day !== engine.state.day+1)) return false;
    engine.state.people[id].appointment = day;
    return true;
  }

  return { advance, snapshot, finishDay, save, nextDay, intervene, setAppointment };
}
