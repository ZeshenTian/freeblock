// Walkable pavement geometry, river bank boundaries, Flower Bridge crossing,
// walk-in shop wall/interior collision, and A* footpath routing extracted from
// commit dd6a63f4 (plan.js & directions.js).

import { getBuildingColliders } from '../scene/shops.js';

export const FLOWER_BRIDGE = { z: -8, w: 3.86, h: 0, span: 5.8 };
export const PLAYER_RADIUS = 0.25;
export const SHOULDER = 0.31;
export const PEDESTRIAN_GAP = 2 * SHOULDER;

const TOWN_BOUNDS = { west: -24, east: 38, north: -36, south: 22 };
const EMPTY = [];

function bend(z) {
  return z <= -5 || z >= 19 ? 0 : 0.574 * Math.sin(((z + 5) * Math.PI) / 24) ** 2;
}

// River bank x-coordinate for side = -1 (west) or +1 (east).
export function bank(side, z) {
  if (z < -10) {
    const t = Math.min(1, (-10 - z) / 28);
    const apron = side < 0 ? 1.389 * Math.exp(-(((z + 28.33) / 5.93) ** 2)) : 0;
    return side * 4.65 + (side < 0 ? 2.36 : 5.85) * t * t * (3 - 2 * t) + apron;
  }
  const curve = z > -6 && z < 22 ? Math.sin(((z + 6) * Math.PI) / 28) ** 2 * (-0.31 + 0.42 * side) : 0;
  return side * 4.65 + curve - (side < 0 ? bend(z) : 0);
}

export function onFlowerBridge(x, z, margin = 0) {
  return Math.abs(z - FLOWER_BRIDGE.z) <= FLOWER_BRIDGE.w / 2 - margin && Math.abs(x) <= FLOWER_BRIDGE.span + margin;
}

export function height(x, z) {
  if (Math.abs(z - FLOWER_BRIDGE.z) < FLOWER_BRIDGE.w / 2 + 0.06 && Math.abs(x) <= FLOWER_BRIDGE.span) {
    return FLOWER_BRIDGE.h * Math.max(0, 1 - (x / FLOWER_BRIDGE.span) ** 2);
  }
  return 0;
}

// Walkable ground test for the two-bank district with nine walk-in shops,
// interior furniture obstacles, solid residences, and the Flower Bridge at z = -8.
export class Walkway {
  constructor() {
    this.shapes = [];
    this.bins = new Map();
    for (const r of getBuildingColliders()) {
      this.rect(r.x, r.z, r.w, r.d, 0);
    }
  }

  add(ob) {
    this.shapes.push(ob);
    const dx = ob.w ? Math.abs(ob.u) * ob.w + Math.abs(ob.v) * ob.d : ob.r;
    const dz = ob.w ? Math.abs(ob.v) * ob.w + Math.abs(ob.u) * ob.d : ob.r;
    for (let i = Math.floor((ob.x - dx - 1) / 4); i <= Math.floor((ob.x + dx + 1) / 4); i++) {
      for (let j = Math.floor((ob.z - dz - 1) / 4); j <= Math.floor((ob.z + dz + 1) / 4); j++) {
        const id = i + j * 1024;
        if (!this.bins.has(id)) this.bins.set(id, []);
        this.bins.get(id).push(ob);
      }
    }
  }

  near(x, z, r) {
    return r > 1 ? this.shapes : this.bins.get(Math.floor(x / 4) + 1024 * Math.floor(z / 4)) || EMPTY;
  }

  rect(x, z, w, d, yaw = 0) {
    this.add({
      x,
      z,
      u: Math.cos(yaw),
      v: Math.sin(yaw),
      w: w * 0.5,
      d: d * 0.5,
      r: Math.hypot(w, d) * 0.5,
    });
  }

  circle(x, z, r) {
    this.add({ x, z, r });
  }

  unobstructed(x, z, r) {
    for (const ob of this.near(x, z, r)) {
      const dx = x - ob.x;
      const dz = z - ob.z;
      if (dx * dx + dz * dz >= (ob.r + r) ** 2) continue;
      if (!ob.w) return false;
      const u = Math.max(0, Math.abs(dx * ob.u - dz * ob.v) - ob.w);
      const v = Math.max(0, Math.abs(dx * ob.v + dz * ob.u) - ob.d);
      if (u * u + v * v < r * r) return false;
    }
    return true;
  }

  test(x, z, r = PLAYER_RADIUS) {
    if (
      x < TOWN_BOUNDS.west + r ||
      x > TOWN_BOUNDS.east - r ||
      z < TOWN_BOUNDS.north + r ||
      z > TOWN_BOUNDS.south - r
    ) {
      return false;
    }
    const nearBridge =
      Math.abs(z - FLOWER_BRIDGE.z) < FLOWER_BRIDGE.w / 2 + 0.1 && Math.abs(x) < FLOWER_BRIDGE.span + r;
    if (nearBridge) {
      return Math.abs(z - FLOWER_BRIDGE.z) <= FLOWER_BRIDGE.w / 2 - r - 0.22;
    }
    if (x > bank(-1, z) - r - 0.18 && x < bank(1, z) + r + 0.18) {
      return false;
    }
    return this.unobstructed(x, z, r);
  }
}

// Grid aligned to integer coordinates at 1/3 m resolution (same grid lattice as dd6a63f4).
const STRIDE = 3;
const ORIGIN_X = -28;
const ORIGIN_Z = -38;
const COLS = 211; // [-28, 42]
const ROWS = 187; // [-38, 24]
const COUNT = COLS * ROWS;
const OFFSETS = [1, -1, COLS, -COLS, COLS + 1, COLS - 1, -COLS + 1, -COLS - 1];
const EXTRA = 0.079;

export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function toGrid(x, z) {
  const gx = Math.round((x - ORIGIN_X) * STRIDE);
  const gz = Math.round((z - ORIGIN_Z) * STRIDE);
  if (gx < 0 || gx >= COLS || gz < 0 || gz >= ROWS) return -1;
  return gz * COLS + gx;
}

function toPoint(i) {
  return [(i % COLS) / STRIDE + ORIGIN_X, Math.floor(i / COLS) / STRIDE + ORIGIN_Z];
}

// Lazy A* footpath router with line-of-sight string pulling and optional point obstacles.
export function createFootpaths(walk, fixed = []) {
  const cells = new Uint8Array(COUNT);
  const g = new Float32Array(COUNT);
  const prev = new Int32Array(COUNT);
  const seen = new Uint32Array(COUNT);
  let visit = 0;

  function open(x, z, r) {
    for (const p of fixed) {
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < (r + (p.clearance ?? SHOULDER)) ** 2) return false;
    }
    return walk.test(x, z, r);
  }

  function clear(i) {
    if (i < 0 || i >= COUNT) return false;
    if (!cells[i]) {
      const pt = toPoint(i);
      cells[i] = open(pt[0], pt[1], PLAYER_RADIUS + EXTRA) ? 1 : 2;
    }
    return cells[i] === 1;
  }

  function line(a, b, margin = 0.044) {
    const n = Math.max(1, Math.ceil(distance(a, b) / 0.064));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = a[0] + (b[0] - a[0]) * t;
      const z = a[1] + (b[1] - a[1]) * t;
      if (!open(x, z, PLAYER_RADIUS + Math.min(0.054, margin + i * 0.006))) return false;
    }
    return true;
  }

  function snap(p) {
    const at = toGrid(p[0], p[1]);
    if (at >= 0 && clear(at)) return at;
    const gx0 = Math.round((p[0] - ORIGIN_X) * STRIDE);
    const gz0 = Math.round((p[1] - ORIGIN_Z) * STRIDE);
    let id = -1;
    let best = 1.419;
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        const gx = gx0 + dx;
        const gz = gz0 + dz;
        if (gx < 0 || gx >= COLS || gz < 0 || gz >= ROWS) continue;
        const i = gz * COLS + gx;
        if (!clear(i)) continue;
        const q = toPoint(i);
        const m = distance(q, p);
        if (m < best && (!open(p[0], p[1], PLAYER_RADIUS) || line(p, q, 0))) {
          id = i;
          best = m;
        }
      }
    }
    return id;
  }

  function pocket(to, from) {
    if (to < 0) return null;
    const queue = [to];
    const visited = new Set(queue);
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      if (p === from || queue.length >= 96) return null;
      const px = p % COLS;
      const pz = Math.floor(p / COLS);
      for (let j = 0; j < 4; j++) {
        const k = p + OFFSETS[j];
        if (k < 0 || k >= COUNT) continue;
        const kx = k % COLS;
        const kz = Math.floor(k / COLS);
        if (Math.abs(kx - px) + Math.abs(kz - pz) !== 1) continue;
        if (visited.has(k) || !clear(k)) continue;
        visited.add(k);
        queue.push(k);
      }
    }
    return visited;
  }

  function coarse(start, end) {
    const from = snap(start);
    const to = snap(end);
    if (from < 0 || to < 0) return null;
    const toX = to % COLS;
    const toZ = Math.floor(to / COLS);
    const queue = [];

    function heuristic(i) {
      const dx = Math.abs((i % COLS) - toX);
      const dz = Math.abs(Math.floor(i / COLS) - toZ);
      return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz);
    }

    function push(i, cost, parent) {
      seen[i] = visit;
      prev[i] = parent;
      g[i] = cost;
      const node = { id: i, score: g[i] + heuristic(i) * 1.068, cost: g[i] };
      let k = queue.length;
      while (k) {
        const up = (k - 1) >> 1;
        if (queue[up].score <= node.score) break;
        queue[k] = queue[up];
        k = up;
      }
      queue[k] = node;
    }

    function pop() {
      const top = queue[0];
      const last = queue.pop();
      if (!queue.length) return top;
      let i = 0;
      while (2 * i + 1 < queue.length) {
        let kid = 2 * i + 1;
        if (kid + 1 < queue.length && queue[kid + 1].score < queue[kid].score) kid++;
        if (queue[kid].score >= last.score) break;
        queue[i] = queue[kid];
        i = kid;
      }
      queue[i] = last;
      return top;
    }

    if (++visit === 4294967296) {
      seen.fill(0);
      visit = 1;
    }
    push(from, 0, -1);

    while (queue.length) {
      const { id, cost } = pop();
      if (id === to) break;
      if (cost > g[id]) continue;
      const ix = id % COLS;
      for (let k = 0; k < 8; k++) {
        const j = id + OFFSETS[k];
        if (j < 0 || j >= COUNT) continue;
        const jx = j % COLS;
        if (Math.abs(jx - ix) > 1) continue;
        const w = cost + (k < 4 ? 1 : Math.SQRT2);
        if ((seen[j] === visit && w + 0.0001 >= g[j]) || !clear(j)) continue;
        if (k >= 4) {
          const dx = k % 2 ? -1 : 1;
          if (!clear(id + dx) || !clear(j - dx)) continue;
        }
        push(j, w, id);
      }
    }

    if (seen[to] !== visit) return null;
    const raw = [];
    for (let j = to; j >= 0; j = prev[j]) raw.push(toPoint(j));
    raw.reverse();
    if (open(start[0], start[1], PLAYER_RADIUS)) raw.unshift(start);
    if (open(end[0], end[1], PLAYER_RADIUS)) raw.push(end);

    const points = [raw[0]];
    let metres = 0;
    for (let i = 0; i < raw.length - 1;) {
      let j = i + 1;
      let beyond = raw.length;
      const visible = (k) => line(raw[i], raw[k], i === 0 ? 0 : 0.038);
      for (let step = 2; j + 1 < beyond; step *= 2) {
        const k = Math.min(raw.length - 1, i + step);
        if (!visible(k)) {
          beyond = k;
          break;
        }
        j = k;
      }
      while (j + 1 < beyond) {
        const k = (j + beyond) >> 1;
        if (visible(k)) j = k;
        else beyond = k;
      }
      const a = raw[i];
      const b = raw[j];
      const d = distance(a, b);
      const n = Math.max(1, Math.ceil(d / 0.2));
      let y = height(a[0], a[1]);
      for (let l = 1; l <= n; l++) {
        const t = l / n;
        const h = height(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]));
        metres += Math.hypot(h - y, d / n);
        y = h;
      }
      if (d > 0.0001) points.push(b);
      i = j;
    }
    return { points, metres };
  }

  function escape(start, end, exclude) {
    const used = new Set([0]);
    const tried = new Set();
    const queue = [{ p: start, x: 0, z: 0, parent: null }];
    for (let j = 0; j < Math.min(6000, queue.length); j++) {
      const current = queue[j];
      const { p, x, z } = current;
      const i = toGrid(p[0], p[1]);
      if (i >= 0 && !exclude?.has(i) && !tried.has(i) && open(p[0], p[1], 0.406)) {
        tried.add(i);
        if (pocket(i, snap(end))) continue;
        const tail = coarse(p, end);
        if (tail) {
          let last = p;
          for (let n = current.parent; n; n = n.parent) {
            tail.points.unshift(n.p);
            tail.metres += distance(last, n.p);
            last = n.p;
          }
          return tail;
        }
      }
      if (Math.abs(x) + Math.abs(z) > 128) continue;
      for (let k = 0; k < 4; k++) {
        const dx = k === 0 ? 1 : k === 1 ? -1 : 0;
        const dz = k === 2 ? 1 : k === 3 ? -1 : 0;
        const nx = x + dx;
        const nz = z + dz;
        const key = nx + nz * 512;
        if (used.has(key)) continue;
        used.add(key);
        const q = [start[0] + nx / 24, start[1] + nz / 24];
        if (open(q[0], q[1], PLAYER_RADIUS + 0.001)) {
          queue.push({ x: nx, z: nz, p: q, parent: current });
        }
      }
    }
    return null;
  }

  function route(start, end) {
    const goal = snap(end);
    const from = snap(start);
    const nearby = pocket(goal, from);
    const fast = nearby || goal < 0 ? null : coarse(start, end);
    if (fast || !open(start[0], start[1], PLAYER_RADIUS) || !open(end[0], end[1], PLAYER_RADIUS)) return fast;
    if (goal < 0 || nearby) {
      const reverse = escape(end, start, nearby);
      if (reverse) reverse.points.reverse();
      return reverse;
    }
    return escape(start, end, pocket(from, goal));
  }

  return { route, line };
}
