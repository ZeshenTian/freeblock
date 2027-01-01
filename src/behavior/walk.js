import { createTown, places } from '../lake/life/town.js';

// A smaller representation of the same locations. Keep crossings on the bridge.
const coords = (place) => places[place].slice(0, 2);
const gap = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
function route(actor, place) {
  const [x, z] = coords(place),
    points = [];
  const west = -5.8,
    east = 5.8;
  if (actor.x < west && x > west) points.push([west, -8.1]);
  if (actor.x > east && x < east) points.push([east, -7.8]);
  if (x < west && actor.x > west) points.push([west, -7.9]);
  if (x > east && actor.x < east) points.push([east, -7.8]);
  if (place === 'west' && actor.x < -3.3) points.push([-1.7, -7.93]);
  return [...points, [x, z]];
}
export function miniTown(values) {
  const town = createTown({ settings: values });
  const people = Object.values(town.state.people);
  const actors = people.map((p) => {
    const [x, z] = coords(p.home);
    return { p, x, z, yaw: 1.3, phase: 0, moving: false };
  });
  const byId = Object.fromEntries(actors.map((a) => [a.p.id, a]));
  const pos = (p) => byId[p.id];
  const ctx = {
    arrived: (p) => pos(p).job === p.task && !pos(p).path.length,
    near: (a, b, r) => gap(pos(a), pos(b)) <= r,
  };
  function advance(a, dt) {
    const { p } = a,
      job = p.task;
    if (a.job !== job) {
      a.job = job;
      a.path = route(a, job.place);
    }
    let yaw = a.yaw;
    a.moving = false;
    if (a.path.length) {
      const [x, z] = a.path[0];
      const d = Math.hypot(x - a.x, z - a.z);
      if (d < (a.path.length > 1 ? 0.78 : 0.07)) a.path.shift();
      else {
        const angle = Math.atan2(x - a.x, z - a.z);
        const step = Math.min(d, dt * (p.energy < 24 ? 0.9 : 1.18));
        const others = actors.filter((q) => q !== a && gap(q, a) < 1.5);
        let best = -Infinity,
          target;
        for (const offset of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.65, -1.65, 2, -2]) {
          const dir = angle + offset,
            u = Math.sin(dir),
            v = Math.cos(dir);
          const next = { x: a.x + step * u, z: a.z + step * v };
          if (Math.abs(next.x) < 5.03 && Math.abs(next.z + 8) > 1.39) continue;
          if (Math.abs(next.z + 8) > 2 && Math.abs(next.x) < 5.4) continue;
          let score = Math.cos(offset) + 0.32 * Math.cos(dir - a.yaw);
          for (const q of others) {
            const r = gap(q, next);
            if (r < 0.57 && r <= gap(q, a)) {
              score = -Infinity;
              break;
            }
            const t = Math.max(0, Math.min(0.67, d, (q.x - a.x) * u + (q.z - a.z) * v));
            score -= Math.max(0, 0.62 - Math.hypot(q.x - a.x - t * u, q.z - a.z - t * v)) * 3;
          }
          if (score > best) {
            target = next;
            best = score;
            yaw = dir;
          }
        }
        if (target) {
          Object.assign(a, target);
          a.phase += step * 6.6;
          a.moving = true;
        }
      }
    } else if (job.together && job.age > 2.5) yaw = Math.PI;
    else if (job.face && gap(a, byId[job.face]) < 3.5) {
      const other = byId[job.face];
      yaw = Math.atan2(other.x - a.x, other.z - a.z);
    } else yaw = job.place === 'portrait' || job.place === 'rail' ? Math.PI : 1.3;
    a.yaw += Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw)) * (1 - Math.exp(-dt * 12));
  }
  return {
    state: town.state,
    actors,
    byId,
    tick(dt) {
      if (!(dt > 0)) return;
      for (const a of actors) advance(a, dt);
      town.step(dt, ctx);
    },
  };
}
