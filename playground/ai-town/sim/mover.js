// Pedestrian steering, local separation, and detour planning extracted from
// commit dd6a63f4 (src/lake/life/street.js).

import { PLACES } from './data.js';
import { createFootpaths, PEDESTRIAN_GAP } from './map.js';

const HEADINGS = [0, 0.27, -0.27, 0.55, -0.55, 0.88, -0.88, 1.2, -1.2, 1.57, -1.57, 2, -2];
const gap = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const toPoint = ([x, z]) => ({ x, z });

export function createMoverSystem(walk, peopleList, savedMover = null) {
  const nav = createFootpaths(walk);
  const bodies = new Map();

  let lastObstacle = savedMover?.lastObstacle
    ? { x: savedMover.lastObstacle.x, z: savedMover.lastObstacle.z }
    : null;
  let alternate = lastObstacle ? createFootpaths(walk, [lastObstacle]) : null;
  function detour(from, target, obstacle) {
    if (!lastObstacle || gap(lastObstacle, obstacle) > 0.24) {
      lastObstacle = { x: obstacle.x, z: obstacle.z };
      alternate = createFootpaths(walk, [lastObstacle]);
    }
    return alternate.route(from, target);
  }

  const savedBodies = savedMover?.bodies ?? null;
  const allBodies = [];
  for (const person of peopleList) {
    const saved = savedBodies?.[person.id];
    const [hx, hz] = PLACES[person.home];
    const body = saved
      ? {
          person,
          x: saved.x,
          z: saved.z,
          yaw: saved.yaw,
          moving: Boolean(saved.moving),
          route: Array.isArray(saved.route) ? saved.route.map((pt) => ({ x: pt.x, z: pt.z })) : [],
          job: saved.hasJob ? person.task : null,
          heading: saved.heading === null ? null : saved.heading,
          speed: saved.speed,
          blocked: saved.blocked,
          bestLeft: saved.bestLeft === null ? Infinity : saved.bestLeft,
        }
      : {
          person,
          x: hx,
          z: hz,
          yaw: 0,
          moving: false,
          route: [],
          job: null,
          heading: null,
          speed: 0,
          blocked: 0,
          bestLeft: Infinity,
        };
    bodies.set(person.id, body);
    allBodies.push(body);
  }

  function resetToHomes() {
    lastObstacle = null;
    alternate = null;
    for (const body of allBodies) {
      const [hx, hz] = PLACES[body.person.home];
      body.x = hx;
      body.z = hz;
      body.yaw = 0;
      body.moving = false;
      body.route = [];
      body.job = null;
      body.heading = null;
      body.speed = 0;
      body.blocked = 0;
      body.bestLeft = Infinity;
    }
  }

  function exportState() {
    const serializedBodies = {};
    for (const body of allBodies) {
      serializedBodies[body.person.id] = {
        x: body.x,
        z: body.z,
        yaw: body.yaw,
        moving: body.moving,
        route: body.route.map((pt) => ({ x: pt.x, z: pt.z })),
        hasJob: Boolean(body.job && body.job === body.person.task),
        heading: body.heading,
        speed: body.speed,
        blocked: body.blocked,
        bestLeft: Number.isFinite(body.bestLeft) ? body.bestLeft : null,
      };
    }
    return {
      lastObstacle: lastObstacle ? { x: lastObstacle.x, z: lastObstacle.z } : null,
      bodies: serializedBodies,
    };
  }

  function plan(body) {
    const { person } = body;
    const job = person.task;
    body.job = job;
    const target = PLACES[job.place].slice(0, 2);
    const from = [body.x, body.z];
    if (!walk.test(target[0], target[1], 0.245)) {
      job.unreachable = true;
      body.route = [toPoint(from)];
      body.blocked = 0;
      return;
    }

    let obstacle = { x: 500, z: 500 };
    if (body.blocked > 0.85) {
      for (const other of allBodies) {
        if (other === body || !other.person.task?.arrived) continue;
        if (gap(body, other) < gap(body, obstacle)) obstacle = other;
      }
    }

    const path =
      (body.blocked > 0.85 && gap(body, obstacle) < 2.6 && detour(from, target, obstacle)) ||
      nav.route(from, target);

    body.bestLeft = Infinity;
    body.route = path?.points.slice(1).map(toPoint) ?? [];

    // Keep the Flower Bridge crossing lane smooth for west-to-east flower visits.
    if (job.place === 'flower' && body.x < -5.8 && !body.blocked) {
      const across = [
        [-5.7, -7.68],
        [0.4, -7.75],
        [5.7, -7.75],
        target,
      ];
      if (across.every((end, k) => nav.line(k ? across[k - 1] : from, end))) {
        body.route = across.map(toPoint);
      }
    }

    if (!path && !nav.line(from, target)) {
      job.unreachable = true;
      body.route = [toPoint(from)];
    }
    if (!body.route.length) body.route.push(toPoint(target));
    body.blocked = 0;
  }

  function stepBody(body, dt) {
    const { person } = body;
    if (person.done) {
      body.moving = false;
      body.speed = 0;
      return;
    }
    if (body.job !== person.task || body.blocked > 0.85) plan(body);

    while (body.route.length > 1 && gap(body, body.route[0]) < 0.087) {
      body.route.shift();
      body.bestLeft = Infinity;
      body.blocked = 0;
    }

    const dest = body.route[0];
    const left = gap(body, dest);
    const goal = toPoint(PLACES[body.job.place]);
    const end = gap(body, goal);
    const stopped = end <= 0.11;

    const years = Math.max(0, person.age - Math.max(55, person.startAge));
    const pace = (person.pace + 0.13) * (person.energy < 24 ? 0.78 : 1) * (1 - years * 0.005);
    body.speed += (Math.min(pace, left * 4.4) - body.speed) * (1 - Math.exp(-dt * 9));

    let stride = 0;
    let aim = Math.atan2(dest.x - body.x, dest.z - body.z);

    if (!stopped && dt > 0) {
      const obstacles = [];
      for (const other of allBodies) {
        if (other !== body && gap(body, other) < 1.72) {
          obstacles.push([other, PEDESTRIAN_GAP + 0.014]);
        }
      }

      const step = Math.min(body.speed * dt, left);
      let best = -Infinity;
      let next = null;
      const currentHeading = body.heading ?? aim;

      for (const turn of HEADINGS) {
        const yaw = aim + turn;
        const u = Math.sin(yaw);
        const v = Math.cos(yaw);
        const px = body.x + step * u;
        const pz = body.z + step * v;
        if (!walk.test(px, pz, 0.245)) continue;

        let free = true;
        let score = Math.cos(turn);
        for (const [o, r] of obstacles) {
          const dx = o.x - body.x;
          const dz = o.z - body.z;
          const d = Math.hypot(px - o.x, pz - o.z);
          if (d < r && d < Math.hypot(dx, dz) + 0.00001) {
            free = false;
            break;
          }
          const along = Math.max(0, Math.min(dx * u + dz * v, 0.78, left));
          const clearance = Math.hypot(dx - u * along, dz - v * along);
          if (clearance < r + 0.14) score -= Math.min(1.62, 6 * (r + 0.14 - clearance));
        }
        if (!free) continue;

        score += 0.36 * Math.cos(yaw - currentHeading);
        if (!walk.test(px + u * 0.16, pz + v * 0.16, 0.235)) score -= 0.38;
        if (score > best) {
          best = score;
          next = { px, pz, yaw };
        }
        if (!turn && score > 1.28) break;
      }

      if (next) {
        body.x = next.px;
        body.z = next.pz;
        aim = next.yaw;
        stride = step / dt;
      }
      if (left < body.bestLeft - 0.09) {
        body.bestLeft = left;
        body.blocked = 0;
      } else {
        body.blocked += dt;
      }
    } else {
      body.speed = 0;
      const focus = body.job.face ? bodies.get(body.job.face) : null;
      if (focus && gap(body, focus) < 3.5) aim = Math.atan2(focus.x - body.x, focus.z - body.z);
      else if (person.id === 'Gabriella') aim = 1.5;
      else if (body.job.place === 'portrait') aim = Math.PI;
      else if (body.job.place === 'rail') aim = 0;
      else if (body.job.place === 'quay' || body.job.place === 'books') aim = 1.3;
      else aim = body.heading ?? 0;
    }

    if (body.heading === null) body.heading = aim;
    const delta = Math.atan2(Math.sin(aim - body.heading), Math.cos(aim - body.heading));
    body.heading += Math.max(-4.9 * dt, Math.min(4.9 * dt, delta * (1 - Math.exp(-11 * dt))));
    body.heading = Math.atan2(Math.sin(body.heading), Math.cos(body.heading));
    body.yaw = body.heading;
    body.moving = stride > 0.13;
  }

  function advance(dt) {
    for (const body of allBodies) {
      stepBody(body, dt);
    }
  }

  const position = (p) => {
    const b = bodies.get(p.id);
    return { x: b.x, z: b.z };
  };

  const arrived = (p) => {
    const b = bodies.get(p.id);
    return gap(b, toPoint(PLACES[p.task.place])) < 0.19;
  };

  const near = (a, b, radius) => {
    const pa = bodies.get(a.id);
    const pb = bodies.get(b.id);
    return gap(pa, pb) <= radius && nav.line([pa.x, pa.z], [pb.x, pb.z], 0);
  };

  return {
    bodies,
    advance,
    position,
    arrived,
    near,
    resetToHomes,
    exportState,
  };
}
