// Day-1 autonomous ten-resident simulation engine extracted from commit dd6a63f4
// (src/lake/life/ten/town.js, choices.js, accounts.js, relations.js).

import {
  ACTIVITY_STOPS,
  BEDTIME,
  DEFAULT_PRICE,
  DEFAULT_SUBSIDY,
  DEFAULT_TAX,
  EVENING_TIME,
  INITIAL_SHOP_CASH,
  INITIAL_TREASURY,
  PLACES,
  RESIDENTS,
  TRADES,
  WORK_VERB,
  timeOfDay,
} from './data.js';
import { buildPrivateView, scoreChoices, TRAIT_DIMS } from './decision.js';
import {rankPlans} from './commitments.js';
import { onFlowerBridge } from './map.js';

const START_COST = 15;
const MOVE_COST = 5;
const MAX_MEMORIES = 24;

const VENTURE_LABELS = {
  bakery: '面包作坊',
  books: '旧书小铺',
  dock: '花车生意',
  cafe: '咖啡小站',
  market: '杂货摊',
  inn: '河岸客栈',
  tailor: '裁缝铺',
  tea: '茶室',
  pottery: '陶艺坊',
};

function addMemory(person, text) {
  if (!text) return;
  if (person.memories[person.memories.length - 1] === text) return;
  person.memories.push(text);
  if (person.memories.length > MAX_MEMORIES) {
    person.memories.splice(0, person.memories.length - MAX_MEMORIES);
  }
}

// Stateless FNV-1a + Murmur finalizer draw so one decision never shifts later draws.
export function draw(seed, day, id, purpose) {
  let h = 2166136261;
  for (const c of [seed, day, id, purpose].join('/')) {
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  }
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function priority(w, p, shop) {
  return p.skills[shop] * 2 + draw(w.seed, w.day, p.id, 'tie/' + shop);
}

// Estimate street distance via the Flower Bridge mouths.
function distanceViaBridge([x, z], [u, v]) {
  if (x * u >= 0) return Math.hypot(x - u, z - v);
  return Math.hypot(Math.abs(x) - 6, z + 8) + 12 + Math.hypot(Math.abs(u) - 6, v + 8);
}

function choices(w, p, outgoingTrust) {
  const view = buildPrivateView(w, p, outgoingTrust);
  return rankPlans(w,p,scoreChoices(view, { shift: p.shift, turn: p.turn, seed: w.seed, draw }));
}

function destination(w, p, action) {
  if (action.place) return action.place;
  const pool = ACTIVITY_STOPS[action.kind];
  let free = pool.filter(
    (spot) =>
      // Leisure shops open at 10:00, after the early hiring rush.
      (w.t >= 30 || !spot.endsWith('In')) &&
      spot !== p.at &&
      spot !== p.failed &&
      !w.list.some((q) => q.task?.place === spot),
  );
  if (action.kind !== 'meal') {
    const here = PLACES[p.at];
    const nearby = free.filter((spot) => distanceViaBridge(here, PLACES[spot]) < 18);
    if (nearby.length) free = nearby;
  }
  if (!free.length) return null;
  const pick = Math.floor(draw(w.seed, w.day, p.id, 'place/' + p.turn + '/' + action.kind) * free.length);
  return free[pick];
}

function createLedger(w, record, saved = null) {
  const shops = saved?.shops
    ? structuredClone(saved.shops)
    : Object.fromEntries(
        Object.entries(TRADES).map(([id, trade]) => [
          id,
          {
            id,
            name: trade.name,
            cash: INITIAL_SHOP_CASH,
            wage: trade.wage,
            quote: trade.quote,
            stock: trade.initStock,
            orders: trade.dailyOrders,
          },
        ]),
      );
  const treasury = saved?.treasury
    ? structuredClone(saved.treasury)
    : { id: 'treasury', name: '镇库', cash: INITIAL_TREASURY };
  const outside = saved?.outside
    ? structuredClone(saved.outside)
    : { id: 'outside', name: '镇外客商', cash: 100000 };
  const all = { ...w.people, ...shops, treasury, outside };
  w.shops = shops;
  w.treasury = treasury;
  w.outside = outside;

  const balances = () => Object.fromEntries(Object.values(all).map((a) => [a.id, a.cash]));
  let opening = saved?.ledger?.opening ? { ...saved.ledger.opening } : null;
  let startSerial = saved?.ledger?.startSerial ?? 0;

  function open() {
    opening = balances();
    startSerial = w.serial;
  }

  function transfer(kind, from, to, amount, place, cause, extra = {}) {
    if (!Number.isSafeInteger(amount) || amount <= 0 || from.cash < amount) {
      throw new Error('Unfunded or invalid transfer: ' + kind);
    }
    const before = [from.cash, to.cash];
    from.cash -= amount;
    to.cash += amount;
    const textMap = {
      wage: to.name + '领到' + from.name + '工钱',
      purchase: from.name + (amount === 2 ? '买小面包花了' : '买早餐花了'),
      sale: to.name + '收到镇外货款',
      grant: '镇库拨款给' + to.name,
      tax: from.name + '缴纳工资税给镇库',
      subsidy: '镇库发放每日补贴给' + to.name,
      venture: from.name + '投入创业启动资金',
      ventureIncome: to.name + '收到小生意收入',
      moveCost: from.name + '支付搬家安家费',
      household: from.name + '分给' + to.name + '家用',
    };
    const text = (textMap[kind] ?? from.name + '向' + to.name + '付款') + ' ' + amount + ' 元';
    return record(kind, [from.id, to.id], place, text, cause, {
      ...extra,
      amount,
      before,
      after: [from.cash, to.cash],
    });
  }

  function close() {
    const rows = Object.fromEntries(
      Object.entries(opening).map(([id, cash]) => [
        id,
        { opening: cash, income: 0, expense: 0, closing: all[id].cash },
      ]),
    );
    for (const e of w.events.filter(e => e.id > startSerial)) {
      if (!e.amount) continue;
      const [debit, credit] = e.who.map((id) => rows[id]);
      debit.expense += e.amount;
      credit.income += e.amount;
    }
    for (const row of Object.values(rows)) {
      if (row.closing !== row.opening + row.income - row.expense || row.closing < 0) {
        throw new Error('Unbalanced day ledger');
      }
    }
  }

  function exportState() {
    return {
      opening: opening ? { ...opening } : null,
      startSerial,
    };
  }

  return { open, transfer, close, exportState };
}

function createRelations(w, record, saved = null) {
  const edge = () => ({ meets: 0, jobs: 0, trust: 0, first: null, last: null });
  const ties = saved?.ties
    ? structuredClone(saved.ties)
    : Object.fromEntries(
        w.list.map((a) => [
          a.id,
          Object.fromEntries(w.list.filter((b) => b !== a).map((b) => [b.id, edge()])),
        ]),
      );
  const dwell = new Map(
    Array.isArray(saved?.dwell) ? saved.dwell.map(([k, v]) => [k, { ...v }]) : [],
  );
  const jobs = new Map(
    Array.isArray(saved?.jobs)
      ? saved.jobs.map(([k, v]) => [
          k,
          { a: w.people[v.aId], b: w.people[v.bId], met: v.met, place: v.place, other: v.other },
        ])
      : [],
  );

  function change(kind, a, b, place, text, cause, delta, details = {}) {
    const edges = [ties[a.id][b.id], ties[b.id][a.id]];
    const before = edges.map((r) => r.trust);
    const after = before.map((v, i) => v + delta[i]);
    const id = record(kind, [a.id, b.id], place, text, cause, { ...details, before, after });
    edges.forEach((r, i) => {
      r.trust = after[i];
      if (delta[i]) r.last = id;
      if (kind === 'meet') {
        r.meets++;
        r.first ??= id;
      }
      if (kind === 'cooperate') r.jobs++;
    });
    return id;
  }

  function encounters(dt, near) {
    const list = w.list;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.done || !a.task.arrived) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (b.done || !b.task.arrived) continue;
        const key = i + '/' + j;
        const prev = dwell.get(key);
        const sameShop = Boolean(a.task.shop && a.task.shop === b.task.shop);
        if (prev?.met && (!sameShop || jobs.has(key))) continue;

        const continuous =
          prev &&
          prev.x === a.task.arrival &&
          prev.y === b.task.arrival &&
          Math.abs(w.t - dt - prev.at) < 1e-8;
        const age = near(a, b, 1.65) ? dt + (continuous ? prev.age : 0) : 0;
        let met = prev?.met;
        if (age >= 2) {
          if (!met) {
            const placeLabel = PLACES[a.task.place][2];
            met = change(
              'meet',
              a,
              b,
              a.task.place,
              a.name + '和' + b.name + '在' + placeLabel + '碰面',
              a.task.arrival,
              [1, 1],
              { other: b.task.arrival, seconds: age },
            );
            addMemory(a, '第' + w.day + '天在' + placeLabel + '和' + b.name + '碰面');
            addMemory(b, '第' + w.day + '天在' + placeLabel + '和' + a.name + '碰面');
          }
          if (sameShop) {
            jobs.set(key, { a, b, met, place: a.task.place, other: b.task.place });
          }
        }
        dwell.set(key, { at: w.t, age, met, x: a.task.arrival, y: b.task.arrival });
      }
    }
  }

  function paid() {
    for (const [key, { a, b, met, place, other }] of jobs) {
      if (!a.paid || !b.paid) continue;
      if (w.events.findLast(e => e.id === a.paid).place !== place || w.events.findLast(e => e.id === b.paid).place !== other) continue;
      const placeLabel = PLACES[place][2];
      change(
        'cooperate',
        a,
        b,
        place,
        a.name + '和' + b.name + '在' + placeLabel + '一起干完了活',
        met,
        [2, 2],
        { wages: [a.paid, b.paid] },
      );
      addMemory(a, '第' + w.day + '天在' + placeLabel + '和' + b.name + '一起干完了活');
      addMemory(b, '第' + w.day + '天在' + placeLabel + '和' + a.name + '一起干完了活');
      jobs.delete(key);
    }
  }

  function setDirectedTrust(a, b, value, place, text, cause) {
    const edge = ties[a.id][b.id];
    const before = edge.trust;
    edge.trust = value;
    const id = record('intervene', [a.id, b.id], place, text, cause, {
      interventionKind: 'trust',
      target: b.id,
      before: [before],
      after: [value],
    });
    if (before !== value) edge.last = id;
    return id;
  }

  function snapshotTrust(personId) {
    const out = {};
    for (const [otherId, edge] of Object.entries(ties[personId])) {
      out[otherId] = edge.trust;
    }
    return out;
  }

  function morning() {
    dwell.clear();
    jobs.clear();
  }

  function exportState() {
    return {
      ties: structuredClone(ties),
      dwell: [...dwell.entries()].map(([k, v]) => [k, { ...v }]),
      jobs: [...jobs.entries()].map(([k, v]) => [
        k,
        { aId: v.a.id, bId: v.b.id, met: v.met, place: v.place, other: v.other },
      ]),
    };
  }

  return { ties, change, setDirectedTrust, snapshotTrust, encounters, paid, morning, exportState };
}

export function createTownEngine({ seed, capacity, saved = null, compact = false }) {
  const people = {};
  if (saved) {
    for (const def of RESIDENTS) {
      const sp = structuredClone(saved.people[def.id]);
      sp.quitShops ??= [];
      sp.bonds ??= [];
      sp.venture ??= null;
      people[def.id] = sp;
    }
  } else {
    for (const def of RESIDENTS) {
      people[def.id] = {
        id: def.id,
        name: def.name,
        age: def.age,
        startAge: def.age,
        retired: def.age >= 65,
        home: def.home,
        at: def.home,
        cash: def.cash,
        energy: def.energy,
        pace: def.pace,
        goal: def.goal,
        skills: { ...def.skills },
        preferences: { social: def.social },
        traits: { ...def.traits },
        attendance: { bakery: 0, books: 0, dock: 0 },
        turn: 0,
        task: null,
        shift: null,
        tried: [],
        quitShops: [],
        bonds: [],
        venture: null,
        paid: null,
        ate: false,
        failed: null,
        change: '',
        changePending: false,
        last: '',
        done: false,
        job: null,
        prevJob: null,
        memories: [],
        policyCause: null,
        subsidizedDay: 0,
      };
    }
  }

  const list = Object.values(people);
  const w = saved
    ? {
        seed: saved.seed,
        capacity: saved.capacity,
        day: saved.day,
        t: saved.t,
        ended: Boolean(saved.ended),
        serial: saved.serial,
        price: saved.price ?? DEFAULT_PRICE,
        tax: saved.tax ?? DEFAULT_TAX,
        subsidy: saved.subsidy ?? DEFAULT_SUBSIDY,
        policyCauses: structuredClone(
          saved.policyCauses ?? {
            wage: { bakery: null, books: null, dock: null },
            capacity: null,
            price: null,
            tax: null,
            subsidy: null,
          },
        ),
        people,
        list,
        events: structuredClone(saved.events),
        seats: structuredClone(saved.seats),
      }
    : {
        seed,
        capacity,
        day: 1,
        t: 0,
        ended: false,
        serial: 0,
        price: DEFAULT_PRICE,
        tax: DEFAULT_TAX,
        subsidy: DEFAULT_SUBSIDY,
        policyCauses: {
          wage: { bakery: null, books: null, dock: null },
          capacity: null,
          price: null,
          tax: null,
          subsidy: null,
        },
        people,
        list,
        events: [],
        seats: [],
      };

  let locate = null;

  function record(kind, who, place, text, cause = null, details = {}) {
    const id = ++w.serial;
    const entry = {
      id,
      day: w.day,
      time: timeOfDay(w.t),
      t: w.t,
      kind,
      who: [...who],
      place,
      text,
      cause: cause ?? null,
      ...details,
    };
    w.events.push(entry);
    return id;
  }

  const ledger = createLedger(w, record, saved);
  const social = createRelations(w, record, saved?.relations);

  function depart(p, action, place, cause) {
    const fromX = locate?.(p).x ?? PLACES[p.at][0];
    const toX = PLACES[place][0];
    const crossing = fromX * toX < 0 && Math.abs(fromX) > 4.65 && Math.abs(toX) > 4.65;
    const taskAction = { ...action, from: p.at, crossing, originX: fromX };
    const id = record('depart', [p.id], place, taskAction.label + ' · ' + PLACES[place][2], cause, {
      action: taskAction.kind,
      why: taskAction.why,
      from: taskAction.from,
      crossing,
    });
    if (p.changePending) {
      p.change += '，改为' + taskAction.label;
      p.changePending = false;
    }
    p.task = { ...taskAction, place, id, age: 0, arrived: false, deadline: w.t + 39 };
  }

  function blocked(p, place, reason, cause) {
    p.failed = place;
    p.change = reason;
    p.changePending = true;
    return record('blocked', [p.id], place, p.name + ' · ' + reason, cause);
  }

  function reservedWagesFor(shop) {
    let sum = 0;
    for (const s of w.seats) {
      if (s.shop === shop && s.owner && !s.paid) {
        sum += s.lockedWage ?? w.shops[shop].wage;
      }
    }
    return sum;
  }

  // All shift applications in a tick enter one pool and compete by priority.
  function decide(queue) {
    while (queue.length) {
      const requests = [];
      for (const { p, cause } of queue) {
        const options = choices(w, p, social.snapshotTrust(p.id));
        p.turn++;
        const [first, second] = options;
        const choiceDetails = {
          first,
          second,
          cash: p.cash,
          energy: p.energy,
        };
        if (p.policyCause) {
          choiceDetails.policyCause = p.policyCause;
          p.policyCause = null;
        }
        let basis = record('choice', [p.id], p.at, first.label + '，备选' + second.label, cause, choiceDetails);
        for (const option of options) {
          const { shop, label } = option;
          if (shop && !option.place) {
            p.tried.push(shop);
            const rank = priority(w, p, shop);
            const applyDetails = {
              shop,
              rank,
              skill: p.skills[shop],
              attendance: p.attendance[shop],
              wage: w.shops[shop].wage,
            };
            if (w.policyCauses.wage[shop]) {
              applyDetails.policyCause = w.policyCauses.wage[shop];
            }
            const apply = record('apply', [p.id], TRADES[shop].stops[0], '申请' + TRADES[shop].name + '班次', basis, applyDetails);
            requests.push({ p, option, apply, rank });
            break;
          }
          const place = destination(w, p, option);
          if (place) {
            depart(p, option, place, basis);
            break;
          }
          basis = blocked(p, p.at, label + '的地方都有人了', basis);
        }
      }
      queue = [];
      requests.sort((a, b) => b.rank - a.rank || a.p.id.localeCompare(b.p.id));
      for (const { p, option, apply } of requests) {
        const { shop } = option;
        const trade = TRADES[shop];
        const store = w.shops[shop];
        const seat = w.seats.find((s) => s.shop === shop && !s.owner && !s.paid);
        if (!seat) {
          const cause = blocked(p, trade.stops[0], trade.name + '班次已满', apply);
          if (w.policyCauses.capacity) {
            w.events.at(-1).policyCause = w.policyCauses.capacity;
          }
          addMemory(p, '第' + w.day + '天在' + trade.name + '没排上班');
          queue.push({ p, cause });
          continue;
        }
        const offerWage = store.wage;
        const availableBudget = store.cash - reservedWagesFor(shop);
        if (availableBudget < offerWage) {
          const cause = blocked(p, trade.stops[0], trade.name + '预算不足，暂停招人', apply);
          if (w.policyCauses.wage[shop]) {
            w.events.at(-1).policyCause = w.policyCauses.wage[shop];
          }
          addMemory(p, '第' + w.day + '天在' + trade.name + '遇上预算不足没招人');
          queue.push({ p, cause });
          continue;
        }
        if (store.orders <= 0 && store.stock >= 6) {
          const cause = blocked(p, trade.stops[0], trade.name + '暂无外部订单，暂停招人', apply);
          addMemory(p, '第' + w.day + '天在' + trade.name + '遇上无订单暂停招人');
          queue.push({ p, cause });
          continue;
        }
        seat.owner = p.id;
        seat.lockedWage = offerWage;
        seat.wageCause = w.policyCauses.wage[shop];
        const reserveDetails = { shop, wage: offerWage };
        if (seat.wageCause) reserveDetails.policyCause = seat.wageCause;
        else if (w.policyCauses.capacity) reserveDetails.policyCause = w.policyCauses.capacity;
        const accepted = record('reserve', [p.id], seat.place, '接下' + trade.name + '的班', apply, reserveDetails);
        p.shift = { id: accepted, place: seat.place, option, lockedWage: offerWage, wageCause: seat.wageCause };
        p.prevJob = p.job;
        p.job = shop;
        queue.push({ p, cause: accepted });
      }
    }
  }

  function release(p, reason) {
    const { place, id, shop } = p.task;
    if (shop) {
      const seat = w.seats.find((s) => s.owner === p.id);
      if (seat) {
        seat.owner = null;
        seat.lockedWage = null;
        seat.wageCause = null;
      }
      p.shift = null;
      if (p.job === shop && !p.paid) {
        p.job = p.prevJob ?? null;
      }
    }
    return blocked(p, place, reason, id);
  }

  function finish(p) {
    const { place, kind, shop, arrival, energy, label, cost } = p.task;
    if (kind === 'meal') {
      if (p.cash < cost) return release(p, '买早餐的钱不够了');
      if (w.shops.bakery.stock <= 0) return release(p, '面包店库存卖空了');
    }
    const before = p.energy;
    p.energy = Math.max(0, Math.min(100, p.energy + energy));
    p.last = kind;
    const text = shop ? '在' + TRADES[shop].name + '收工' : kind === 'visit' ? '结束等候' : label + '结束';
    const complete = record('complete', [p.id], place, text, arrival, {
      action: kind,
      before,
      after: p.energy,
    });
    if (shop) {
      // Authoritative shift settlement: seat must belong to resident and never be paid twice.
      const seat = w.seats.find((s) => s.shop === shop && s.owner === p.id && s.place === place);
      if (!seat || seat.paid || p.paid) {
        throw new Error('Invalid or duplicate shift settlement for ' + p.id);
      }
      const store = w.shops[shop];
      const wage = seat.lockedWage ?? store.wage;
      // Completing a shift produces inventory (bakery produces 2: 1 external + 1 counter stock).
      store.stock += shop === 'bakery' ? 2 : 1;
      // External order revenue is constrained by both available orders and stock, at fixed quote.
      if (store.orders > 0 && store.stock > 0 && w.outside.cash >= store.quote) {
        store.orders -= 1;
        store.stock -= 1;
        ledger.transfer('sale', w.outside, store, store.quote, place, complete);
      }
      const wageExtra = seat.wageCause ? { policyCause: seat.wageCause } : {};
      seat.paid = p.paid = ledger.transfer('wage', store, p, wage, place, complete, wageExtra);
      seat.owner = null;
      seat.lockedWage = null;
      seat.wageCause = null;
      p.shift = null;
      p.prevJob = shop;
      p.job = shop;
      p.attendance[shop]++;
      addMemory(p, '第' + w.day + '天在' + store.name + '收工领了 ' + wage + ' 元');
      if (w.tax > 0) {
        const taxAmount = Math.floor((wage * w.tax) / 100);
        if (taxAmount > 0 && p.cash >= taxAmount) {
          const taxExtra = w.policyCauses.tax ? { policyCause: w.policyCauses.tax } : {};
          ledger.transfer('tax', p, w.treasury, taxAmount, place, p.paid, taxExtra);
        }
      }
      social.paid();
      return p.paid;
    }
    if (kind === 'meal') {
      p.ate = true;
      w.shops.bakery.stock = Math.max(0, w.shops.bakery.stock - 1);
      const mealExtra = w.policyCauses.price ? { policyCause: w.policyCauses.price } : {};
      return ledger.transfer('purchase', p, w.shops.bakery, cost, place, complete, mealExtra);
    }
    if (kind === 'home') p.done = true;
    return complete;
  }

  function disburseSubsidies(cause) {
    if (w.ended || w.subsidy <= 0) return;
    for (const p of list) {
      if (p.subsidizedDay >= w.day) continue;
      if (w.treasury.cash < w.subsidy) break;
      ledger.transfer('subsidy', w.treasury, p, w.subsidy, p.at, cause);
      p.subsidizedDay = w.day;
    }
  }

  function settleHouseholdAndVentures() {
    if (w.day <= 1) return;
    // Venture owners earn modest external revenue on subsequent days.
    for (const p of list) {
      if (p.venture && p.venture.day < w.day && !p.retired && w.outside.cash >= 6) {
        const incId = ledger.transfer('ventureIncome', w.outside, p, 6, p.at, null);
        if (w.tax > 0) {
          const taxAmount = Math.floor((6 * w.tax) / 100);
          if (taxAmount > 0 && p.cash >= taxAmount) {
            const taxExtra = w.policyCauses.tax ? { policyCause: w.policyCauses.tax } : {};
            ledger.transfer('tax', p, w.treasury, taxAmount, p.at, incId, taxExtra);
          }
        }
      }
    }
    // Bonded household mutual aid: a partner with surplus shares breakfast money with a partner in need.
    for (const p of list) {
      if (!p.bonds.length || p.cash >= w.price) continue;
      const supporter = p.bonds
        .map((bid) => people[bid])
        .find((q) => q && q.cash >= Math.max(20, w.price * 3));
      if (supporter) {
        ledger.transfer('household', supporter, p, w.price, p.at, null);
        addMemory(p, '第' + w.day + '天收到' + supporter.name + '分来的 ' + w.price + ' 元家用');
        addMemory(supporter, '第' + w.day + '天分给' + p.name + ' ' + w.price + ' 元家用');
      }
    }
  }

  function startMorning() {
    ledger.open();
    if (w.day > 1) {
      for (const [shopId, trade] of Object.entries(TRADES)) {
        const store = w.shops[shopId];
        // Inventory-aware daily external order replenishment.
        const freshOrders = store.stock >= 8 ? 1 : trade.dailyOrders;
        store.orders = Math.min(4, Math.max(store.orders, freshOrders));
      }
      settleHouseholdAndVentures();
    }
    if (w.subsidy > 0) {
      disburseSubsidies(w.policyCauses.subsidy);
    }
    w.seats = Object.entries(TRADES).flatMap(([shop, trade]) =>
      trade.stops
        .slice(0, w.capacity)
        .map((place) => ({ shop, place, owner: null, paid: null, lockedWage: null, wageCause: null })),
    );
    social.morning();
    decide(list.map((p) => ({ p, cause: null })));
  }

  if (!saved) {
    startMorning();
  }

  function nextDay(onResetBodies) {
    if (!w.ended) return false;
    if (compact) {
      // Retain the previous day and any older decisions still referenced by live policies.
      // IDs are monotonic, even when old daily movement receipts leave the display window.
      const keep = new Set([...Object.values(w.policyCauses), ...Object.values(w.policyCauses.wage),
        ...list.map(person=>person.policyCause)]);
      for (const e of w.events) if (e.day === w.day && e.policyCause) keep.add(e.policyCause);
      w.events = w.events.filter(e=>e.day===w.day || keep.has(e.id));
    }
    w.day += 1;
    w.t = 0;
    w.ended = false;
    for (const p of list) {
      p.at = p.home;
      p.energy = p.retired
        ? Math.min(60, Math.max(32, p.energy + 20))
        : Math.min(100, Math.max(50, p.energy + 35));
      p.turn = 0;
      p.task = null;
      p.shift = null;
      p.tried = [];
      p.quitShops = [];
      p.paid = null;
      p.ate = false;
      p.failed = null;
      p.change = '';
      p.changePending = false;
      p.last = '';
      p.done = false;
    }
    if (onResetBodies) onResetBodies();
    locate = null;
    startMorning();
    return true;
  }

  function intervene(cmd) {
    if (!cmd || typeof cmd !== 'object') return false;
    const { kind, value, id, target, shop, traits } = cmd;
    if (id != null && !Object.hasOwn(people,id)) return false;
    if (target != null && !Object.hasOwn(people,target) &&
        !(kind === 'move' && RESIDENTS.some(p=>p.home===target))) return false;

    if (kind === 'wage') {
      if (!Object.hasOwn(w.shops, shop)) return false;
      if (!Number.isInteger(value) || value < 1 || value > 40) return false;
      const store = w.shops[shop];
      const before = store.wage;
      store.wage = value;
      const evId = record(
        'intervene',
        [shop],
        TRADES[shop].stops[0],
        '调整' + store.name + '日薪：' + before + ' → ' + value + ' 元（下轮招聘生效）',
        null,
        { interventionKind: 'wage', shop, before: [before], after: [value] },
      );
      w.policyCauses.wage[shop] = evId;
      return true;
    }

    if (kind === 'capacity') {
      if (value !== 1 && value !== 2) return false;
      const before = w.capacity;
      w.capacity = value;
      const evId = record(
        'intervene',
        ['town'],
        'square',
        '调整全镇每店岗位数：' + before + ' → ' + value + '（下轮招聘生效）',
        null,
        { interventionKind: 'capacity', before: [before], after: [value] },
      );
      w.policyCauses.capacity = evId;
      if (!w.ended) {
        for (const [shopId, trade] of Object.entries(TRADES)) {
          const shopSeats = w.seats.filter((s) => s.shop === shopId);
          if (value === 2 && shopSeats.length < 2) {
            const place = trade.stops.find(key => !shopSeats.some(s => s.place === key));
            w.seats.push({ shop: shopId, place, owner: null, paid: null, lockedWage: null, wageCause: null });
          } else if (value === 1 && shopSeats.length > 1) {
            const idx = w.seats.findIndex((s) => s.shop === shopId && !s.owner && !s.paid);
            if (idx >= 0) w.seats.splice(idx, 1);
          }
        }
      }
      return true;
    }

    if (kind === 'grant') {
      if (w.ended) return false;
      const person = id ? people[id] : null;
      if (!person) return false;
      if (!Number.isInteger(value) || value < 1 || value > 50) return false;
      if (w.treasury.cash < value) return false;
      const evId = record(
        'intervene',
        ['treasury', person.id],
        person.at,
        '镇库批准向' + person.name + '拨款 ' + value + ' 元',
        null,
        { interventionKind: 'grant', before: [w.treasury.cash, person.cash], after: [w.treasury.cash - value, person.cash + value] },
      );
      ledger.transfer('grant', w.treasury, person, value, person.at, evId);
      addMemory(person, '第' + w.day + '天收到镇库拨款 ' + value + ' 元');
      person.policyCause = evId;
      return true;
    }

    if (kind === 'social') {
      const person = id ? people[id] : null;
      if (!person) return false;
      if (!Number.isInteger(value) || value < 1 || value > 5) return false;
      const before = person.preferences.social;
      person.preferences.social = value;
      person.traits.extraversion = value;
      const evId = record(
        'intervene',
        [person.id],
        person.at,
        '调整' + person.name + '社交倾向：' + before + ' → ' + value + '（下次决策生效）',
        null,
        { interventionKind: 'social', before: [before], after: [value] },
      );
      person.policyCause = evId;
      return true;
    }

    if (kind === 'profile') {
      const person = id ? people[id] : null;
      if (!person || !traits || typeof traits !== 'object' || Array.isArray(traits)) return false;
      for (const dim of TRAIT_DIMS) {
        if (!Number.isInteger(traits[dim]) || traits[dim] < 1 || traits[dim] > 5) return false;
      }
      const before = { ...person.traits };
      const after = Object.fromEntries(TRAIT_DIMS.map((dim) => [dim, traits[dim]]));
      person.traits = after;
      person.preferences.social = after.extraversion;
      const evId = record(
        'intervene',
        [person.id],
        person.at,
        '更新' + person.name + '六维性格设定（下次决策生效）',
        null,
        { interventionKind: 'profile', before, after },
      );
      person.policyCause = evId;
      return true;
    }

    if (kind === 'trust') {
      const a = id ? people[id] : null;
      const b = target ? people[target] : null;
      if (!a || !b || a === b) return false;
      if (!Number.isInteger(value) || value < -5 || value > 5) return false;
      const before = social.ties[a.id][b.id].trust;
      const evId = social.setDirectedTrust(
        a,
        b,
        value,
        a.at,
        '调整' + a.name + '对' + b.name + '的信任：' + before + ' → ' + value,
        null,
      );
      a.policyCause = evId;
      return true;
    }

    if (kind === 'price') {
      if (!Number.isInteger(value) || value < 2 || value > 10) return false;
      const before = w.price;
      w.price = value;
      const evId = record(
        'intervene',
        ['bakery'],
        'order',
        '调整早餐价格：' + before + ' → ' + value + ' 元',
        null,
        { interventionKind: 'price', before: [before], after: [value] },
      );
      w.policyCauses.price = evId;
      return true;
    }

    if (kind === 'tax') {
      if (!Number.isInteger(value) || value < 0 || value > 50) return false;
      const before = w.tax;
      w.tax = value;
      const evId = record(
        'intervene',
        ['treasury'],
        'square',
        '调整工资税率：' + before + '% → ' + value + '%',
        null,
        { interventionKind: 'tax', before: [before], after: [value] },
      );
      w.policyCauses.tax = evId;
      return true;
    }

    if (kind === 'subsidy') {
      if (!Number.isInteger(value) || value < 0 || value > 5) return false;
      const before = w.subsidy;
      w.subsidy = value;
      const evId = record(
        'intervene',
        ['treasury'],
        'square',
        '调整每日每人补贴：' + before + ' → ' + value + ' 元',
        null,
        { interventionKind: 'subsidy', before: [before], after: [value] },
      );
      w.policyCauses.subsidy = evId;
      if (!w.ended && value > 0) {
        disburseSubsidies(evId);
      }
      return true;
    }

    if (kind === 'quit') {
      if (w.ended) return false;
      const person = id ? people[id] : null;
      if (!person || person.done) return false;
      const activeShop = person.shift?.option?.shop ?? person.task?.shop ?? person.job;
      if (!activeShop) return false;
      if (shop && shop !== activeShop) return false;
      const storeName = TRADES[activeShop]?.name ?? VENTURE_LABELS[activeShop] ?? activeShop;
      const evId = record(
        'intervene',
        [person.id],
        person.at,
        person.name + '决定从' + storeName + '辞职',
        null,
        { interventionKind: 'quit', shop: activeShop, before: [activeShop], after: [null] },
      );
      const seat = w.seats.find((s) => s.owner === person.id);
      if (seat) {
        seat.owner = null;
        seat.lockedWage = null;
        seat.wageCause = null;
      }
      const wasWorkingShop = person.task?.shop === activeShop;
      person.shift = null;
      person.job = null;
      person.prevJob = null;
      if (person.venture?.shop === activeShop) person.venture = null;
      if (!person.quitShops.includes(activeShop)) person.quitShops.push(activeShop);
      const quitId = record('quit', [person.id], person.at, person.name + '辞去了' + storeName + '的活', evId, {
        shop: activeShop,
      });
      addMemory(person, '第' + w.day + '天从' + storeName + '辞职');
      if (wasWorkingShop) {
        decide([{ p: person, cause: quitId }]);
      }
      return true;
    }

    if (kind === 'start') {
      if (w.ended) return false;
      const person = id ? people[id] : null;
      if (!person || person.done || person.retired || person.venture) return false;
      if (person.cash < START_COST) return false;
      let targetShop = shop;
      if (targetShop !== undefined && targetShop !== null) {
        if (typeof targetShop !== 'string' || !Object.hasOwn(VENTURE_LABELS, targetShop)) return false;
      } else {
        targetShop = Object.entries(person.skills).sort((a, b) => b[1] - a[1])[0][0];
      }
      const ventureLabel = VENTURE_LABELS[targetShop] ?? targetShop;
      const evId = record(
        'intervene',
        [person.id],
        person.at,
        person.name + '准备创业开办' + ventureLabel,
        null,
        { interventionKind: 'start', shop: targetShop, before: [person.job ?? null], after: [targetShop] },
      );
      // Release any active shift before launching own venture.
      const seat = w.seats.find((s) => s.owner === person.id);
      if (seat) {
        seat.owner = null;
        seat.lockedWage = null;
        seat.wageCause = null;
      }
      const hadWorkTask = Boolean(person.task?.shop);
      person.shift = null;
      const paidId = ledger.transfer('venture', person, w.outside, START_COST, person.at, evId);
      person.venture = { shop: targetShop, day: w.day };
      person.prevJob = person.job;
      person.job = targetShop;
      if (Object.hasOwn(person.skills, targetShop) && person.skills[targetShop] < 5) {
        person.skills[targetShop]++;
      }
      const startId = record('start', [person.id], person.at, person.name + '出资 ' + START_COST + ' 元创办了' + ventureLabel, paidId, {
        shop: targetShop,
      });
      addMemory(person, '第' + w.day + '天出资 ' + START_COST + ' 元创办' + ventureLabel);
      if (hadWorkTask) {
        decide([{ p: person, cause: startId }]);
      }
      return true;
    }

    if (kind === 'move') {
      if (w.ended) return false;
      const person = id ? people[id] : null;
      if (!person || person.done || person.cash < MOVE_COST) return false;
      const homeKeys = RESIDENTS.map((r) => r.home);
      let newHome = null;
      if (homeKeys.includes(target) && target !== person.home) {
        newHome = target;
      } else if (Object.hasOwn(people, target) && people[target].home !== person.home) {
        newHome = people[target].home;
      } else if (Object.hasOwn(TRADES, shop)) {
        const shopX = PLACES[TRADES[shop].stops[0]][0];
        const candidates = homeKeys.filter((h) => h !== person.home && PLACES[h][0] * shopX > 0);
        if (candidates.length) {
          newHome = candidates[Math.floor(draw(w.seed, w.day, person.id, 'move/' + shop) * candidates.length)];
        }
      } else {
        const curX = PLACES[person.home][0];
        const opposite = homeKeys.filter((h) => PLACES[h][0] * curX < 0);
        if (opposite.length) {
          newHome = opposite[Math.floor(draw(w.seed, w.day, person.id, 'move/opposite') * opposite.length)];
        }
      }
      if (!newHome || newHome === person.home || !(newHome in PLACES)) return false;
      const oldHome = person.home;
      const evId = record(
        'intervene',
        [person.id],
        newHome,
        person.name + '准备搬家到' + PLACES[newHome][2],
        null,
        { interventionKind: 'move', before: [oldHome], after: [newHome] },
      );
      const paidId = ledger.transfer('moveCost', person, w.outside, MOVE_COST, person.at, evId);
      person.home = newHome;
      if (person.task?.kind === 'home') {
        person.task.place = newHome;
      }
      record('move', [person.id], newHome, person.name + '搬家到' + PLACES[newHome][2], paidId, {
        before: [oldHome],
        after: [newHome],
      });
      addMemory(person, '第' + w.day + '天搬家到' + PLACES[newHome][2]);
      return true;
    }

    if (kind === 'bond') {
      if (w.ended) return false;
      const a = id ? people[id] : null;
      const b = target ? people[target] : null;
      if (!a || !b || a === b || a.done || b.done) return false;
      if (a.bonds.includes(b.id)) return false;
      // Check mutual willingness: either resident with negative trust refuses the bond.
      if (social.ties[a.id][b.id].trust < 0 || social.ties[b.id][a.id].trust < 0) return false;
      const evId = record(
        'intervene',
        [a.id, b.id],
        a.at,
        a.name + '向' + b.name + '提出结为亲密伙伴',
        null,
        { interventionKind: 'bond', target: b.id },
      );
      a.bonds.push(b.id);
      b.bonds.push(a.id);
      social.change(
        'bond',
        a,
        b,
        a.at,
        a.name + '和' + b.name + '结为亲密伙伴',
        evId,
        [2, 2],
      );
      addMemory(a, '第' + w.day + '天和' + b.name + '结成亲密伙伴');
      addMemory(b, '第' + w.day + '天和' + a.name + '结成亲密伙伴');
      return true;
    }

    return false;
  }

  function exportState() {
    return {
      seed: w.seed,
      capacity: w.capacity,
      day: w.day,
      t: w.t,
      ended: w.ended,
      serial: w.serial,
      price: w.price,
      tax: w.tax,
      subsidy: w.subsidy,
      policyCauses: structuredClone(w.policyCauses),
      people: structuredClone(people),
      shops: structuredClone(w.shops),
      treasury: structuredClone(w.treasury),
      outside: structuredClone(w.outside),
      seats: structuredClone(w.seats),
      events: structuredClone(w.events),
      ledger: ledger.exportState(),
      relations: social.exportState(),
    };
  }

  function step(dt, nextTime, { arrived, near, position }) {
    locate = position;
    if (w.ended) return;
    const prevTime = w.t;
    w.t = nextTime;
    const evening = w.t >= EVENING_TIME && prevTime < EVENING_TIME;
    const queue = [];

    for (const p of list) {
      if (p.done) continue;
      const task = p.task;
      if (task.crossing && !task.crossed) {
        const { x, z } = position(p);
        if (x * task.originX <= 0 && Math.abs(z + 8) < 1.93) {
          task.crossed = record('cross', [p.id], 'rail', '过花桥去' + PLACES[task.place][2], task.id, { x, z });
        }
      }
      if (evening && task.kind !== 'work' && task.kind !== 'home') {
        queue.push({ p, cause: record('evening', [p.id], p.at, '天色暗了，重新打算', task.id) });
        continue;
      }
      if (!arrived(p)) {
        task.age = 0;
        task.arrived = false;
        if (task.unreachable || w.t >= task.deadline) {
          const cause = release(
            p,
            (task.unreachable ? '路不通，没法去' : '绕路太久，没赶到') + PLACES[task.place][2],
          );
          if (task.kind === 'home') {
            p.changePending = false;
            p.done = true;
            p.task = { ...task, kind: 'rest', label: '就地歇脚', why: '天黑了，不再赶路。' };
            record('shelter', [p.id], p.at, '就地歇脚', cause);
          } else {
            queue.push({ p, cause });
          }
        }
        continue;
      }
      if (!task.arrived) {
        task.arrived = true;
        p.at = task.place;
        if (task.appointment) {
          p.appointment = null;
          addMemory(p,'第'+w.day+'天到花桥赴约');
        }
        task.arrival = record('arrival', [p.id], p.at, '抵达' + PLACES[p.at][2], task.id);
      }
      task.age += dt;
    }

    social.encounters(dt, near);

    for (const p of list) {
      if (p.done || !p.task.arrived || p.task.age + 1e-8 < p.task.seconds || queue.some((q) => q.p === p)) {
        continue;
      }
      const cause = finish(p);
      if (!p.done) queue.push({ p, cause });
    }

    decide(queue);

    if (w.t >= BEDTIME - 1e-8) {
      w.t = BEDTIME;
      ledger.close();
      w.ended = true;
    }
  }

  function describePlace(p, body) {
    if (p.task?.arrived || p.done) return PLACES[p.at][2];
    if (onFlowerBridge(body.x, body.z)) return '花桥';
    const [ax, az, label] = PLACES[p.at];
    if (Math.hypot(body.x - ax, body.z - az) < 0.8) return label;
    return body.x < 0 ? '西岸街道' : '东岸街道';
  }

  function formatEvent(e) {
    const out = {
      id: e.id,
      day: e.day,
      kind: e.kind,
      who: [...e.who],
      text: e.text,
      cause: e.cause,
      time: e.time,
    };
    if (e.amount !== undefined) out.amount = e.amount;
    if (e.before !== undefined) out.before = structuredClone(e.before);
    if (e.after !== undefined) out.after = structuredClone(e.after);
    if (e.policyCause !== undefined && e.policyCause !== null) out.policyCause = e.policyCause;
    return out;
  }

  function snapshot(bodies) {
    const shops = {};
    for (const [id, store] of Object.entries(w.shops)) {
      shops[id] = {
        cash: store.cash,
        name: store.name,
        wage: store.wage,
        stock: store.stock,
        orders: store.orders,
      };
    }
    return {
      day: w.day,
      time: timeOfDay(w.t),
      ended: w.ended,
      capacity: w.capacity,
      shops,
      treasury: w.treasury.cash,
      price: w.price,
      tax: w.tax,
      subsidy: w.subsidy,
      people: list.map((p) => {
        const body = bodies.get(p.id);
        return {
          id: p.id,
          name: p.name,
          age: p.age,
          cash: p.cash,
          energy: Math.round(p.energy),
          x: body.x,
          z: body.z,
          yaw: body.yaw,
          moving: w.ended ? false : body.moving,
          action: p.done && p.task?.kind === 'home' ? '在家休息' : p.task ? p.task.label : '在家休息',
          why: p.task ? p.task.why : '刚到新的一天。',
          goal: p.goal,
          place: describePlace(p, body),
          social: p.preferences.social,
          trust: social.snapshotTrust(p.id),
          memories: [...p.memories],
          traits: { ...p.traits },
          job: p.job ?? null,
        };
      }),
      events: w.events.map(formatEvent),
    };
  }

  return { state: w, step, snapshot, nextDay, intervene, exportState };
}
