// P4 economy ledger auditor and single-variable policy experiments.
// Compares wage, breakfast price, and tax/subsidy interventions against baseline
// and records economic counterexamples with full double-entry reconciliation.

import { INITIAL_SHOP_CASH, INITIAL_TREASURY, RESIDENTS } from './data.js';
import { createSimulation } from './index.js';

const INITIAL_OUTSIDE = 100000;

export function getInitialBalances() {
  const map = {
    bakery: INITIAL_SHOP_CASH,
    books: INITIAL_SHOP_CASH,
    dock: INITIAL_SHOP_CASH,
    treasury: INITIAL_TREASURY,
    outside: INITIAL_OUTSIDE,
  };
  for (const r of RESIDENTS) map[r.id] = r.cash;
  return map;
}

// Reconcile every single money transfer in frame.events against all accounts
// (10 residents + 3 shops + treasury + outside).
export function auditEconomyLedger(frame, initial = getInitialBalances()) {
  const rows = Object.fromEntries(
    Object.entries(initial).map(([id, opening]) => [
      id,
      { opening, income: 0, expense: 0, expected: opening },
    ]),
  );

  let transferCount = 0;
  for (const e of frame.events) {
    if (!e.amount) continue;
    transferCount++;
    if (!Number.isSafeInteger(e.amount) || e.amount <= 0) {
      return { ok: false, reason: `Invalid amount on event #${e.id}` };
    }
    if (!Array.isArray(e.before) || !Array.isArray(e.after) || e.before.length !== 2 || e.after.length !== 2) {
      return { ok: false, reason: `Missing before/after balances on event #${e.id}` };
    }
    if (e.after[0] !== e.before[0] - e.amount || e.after[1] !== e.before[1] + e.amount) {
      return { ok: false, reason: `Before/after mismatch on event #${e.id}` };
    }
    const [fromId, toId] = e.who;
    if (!(fromId in rows) || !(toId in rows)) {
      return { ok: false, reason: `Unknown ledger account on event #${e.id}: ${fromId} -> ${toId}` };
    }
    if (rows[fromId].expected !== e.before[0] || rows[toId].expected !== e.before[1]) {
      return {ok:false, reason:'Discontinuous balances at event #' + e.id};
    }
    rows[fromId].expense += e.amount;
    rows[fromId].expected -= e.amount;
    rows[toId].income += e.amount;
    rows[toId].expected += e.amount;
    if (e.after[0] < 0 || e.after[1] < 0) {
      return { ok: false, reason: `Negative balance on event #${e.id}` };
    }
  }

  // Verify actual ending balances on all exposed accounts (residents, shops, treasury).
  const actual = {
    bakery: frame.shops.bakery.cash,
    books: frame.shops.books.cash,
    dock: frame.shops.dock.cash,
    treasury: frame.treasury,
  };
  for (const p of frame.people) actual[p.id] = p.cash;

  for (const [id, closing] of Object.entries(actual)) {
    if (closing < 0 || closing !== rows[id].expected) {
      return {
        ok: false,
        reason: `Account ${id} closing ${closing} !== expected ${rows[id].expected}`,
      };
    }
  }

  // Verify total system cash conservation across all accounts including outside.
  const totalOpening = Object.values(rows).reduce((sum, r) => sum + r.opening, 0);
  const totalClosing = Object.values(rows).reduce((sum, r) => sum + r.expected, 0);
  if (totalOpening !== totalClosing) {
    return { ok: false, reason: `System cash drift: ${totalOpening} -> ${totalClosing}` };
  }

  return {
    ok: true,
    transferCount,
    totalOpening,
    totalClosing,
    outsideClosing: rows.outside.expected,
    rows,
  };
}

function summarizeRun(sim, days) {
  for (let d = 1; d <= days; d++) {
    sim.finishDay();
    if (d < days) sim.nextDay();
  }
  const frame = sim.snapshot();
  const audit = auditEconomyLedger(frame);
  const events = frame.events;
  const wages = events.filter((e) => e.kind === 'wage');
  const bakeryWages = wages.filter((e) => e.who[0] === 'bakery');
  const budgetRejects = events.filter((e) => e.kind === 'blocked' && e.text.includes('预算不足'));
  const meals = events.filter((e) => e.kind === 'purchase');
  const taxes = events.filter((e) => e.kind === 'tax');
  const subsidies = events.filter((e) => e.kind === 'subsidy');
  const household = events.filter((e) => e.kind === 'household');

  return {
    days,
    auditOk: audit.ok,
    transferCount: audit.transferCount,
    treasury: frame.treasury,
    shops: structuredClone(frame.shops),
    totalResidentCash: frame.people.reduce((s, p) => s + p.cash, 0),
    avgEnergy: Math.round(frame.people.reduce((s, p) => s + p.energy, 0) / frame.people.length),
    totalShifts: wages.length,
    totalWagesPaid: wages.reduce((s, e) => s + e.amount, 0),
    bakeryShifts: bakeryWages.length,
    bakeryWagesPaid: bakeryWages.reduce((s, e) => s + e.amount, 0),
    bakeryBudgetRejects: budgetRejects.filter((e) => e.text.includes('面包店')).length,
    mealCount: meals.length,
    mealRevenue: meals.reduce((s, e) => s + e.amount, 0),
    taxCollected: taxes.reduce((s, e) => s + e.amount, 0),
    subsidyPaid: subsidies.reduce((s, e) => s + e.amount, 0),
    subsidyEvents: subsidies.length,
    householdTransfers: household.length,
  };
}

function runScenario({ seed, capacity = 2, days = 4, setup }) {
  const sim = createSimulation({ seed, capacity });
  if (setup) setup(sim);
  return summarizeRun(sim, days);
}

// Run single-variable experiments across wage, price, and tax/subsidy.
export function runSingleVariableExperiments({ seed = 23, days = 4 } = {}) {
  const baseline = runScenario({ seed, days });

  // 1) Wage experiment: raise bakery wage above its fixed external quote (14).
  const wageHigh = runScenario({
    seed,
    days,
    setup: (sim) => sim.intervene({ kind: 'wage', shop: 'bakery', value: 28 }),
  });
  const wageExtreme = runScenario({
    seed,
    days,
    setup: (sim) => sim.intervene({ kind: 'wage', shop: 'bakery', value: 40 }),
  });

  // 2) Price experiment: raise breakfast price from 3 to 9.
  const priceHigh = runScenario({
    seed,
    days,
    setup: (sim) => sim.intervene({ kind: 'price', value: 9 }),
  });

  // 3) Tax and subsidy experiments.
  const taxHigh = runScenario({
    seed,
    days,
    setup: (sim) => sim.intervene({ kind: 'tax', value: 40 }),
  });
  const subsidyHigh = runScenario({
    seed,
    days: 5,
    setup: (sim) => sim.intervene({ kind: 'subsidy', value: 5 }),
  });
  const taxAndSubsidy = runScenario({
    seed,
    days,
    setup: (sim) => {
      sim.intervene({ kind: 'tax', value: 30 });
      sim.intervene({ kind: 'subsidy', value: 3 });
    },
  });

  const counterexamples = [];
  if (wageExtreme.bakeryShifts < baseline.bakeryShifts && wageExtreme.bakeryBudgetRejects > 0) {
    counterexamples.push({
      experiment: 'wage',
      finding:
        `Raising bakery wage from 12 to 40 (above fixed quote 14) cut bakery shifts from ${baseline.bakeryShifts} to ${wageExtreme.bakeryShifts} with ${wageExtreme.bakeryBudgetRejects} budget rejections.`,
    });
  }
  if (priceHigh.mealCount < baseline.mealCount) {
    counterexamples.push({
      experiment: 'price',
      finding:
        `Tripling breakfast price from 3 to 9 shrank meal volume from ${baseline.mealCount} to ${priceHigh.mealCount} (revenue ${baseline.mealRevenue} -> ${priceHigh.mealRevenue}).`,
    });
  }
  if (subsidyHigh.treasury < 5 && subsidyHigh.subsidyEvents < 5 * RESIDENTS.length) {
    counterexamples.push({
      experiment: 'subsidy',
      finding:
        `Daily subsidy of 5 per resident depleted treasury to ${subsidyHigh.treasury} and halted payouts at ${subsidyHigh.subsidyEvents}/${5 * RESIDENTS.length} without printing money.`,
    });
  }

  return {
    seed,
    days,
    baseline,
    wage: { baseline, wage28: wageHigh, wage40: wageExtreme },
    price: { baseline, price9: priceHigh },
    fiscal: { baseline, tax40: taxHigh, subsidy5x5d: subsidyHigh, tax30Subsidy3: taxAndSubsidy },
    counterexamples,
  };
}
