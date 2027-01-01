// Private resident perception and six-dimension trait + memory decision scoring (P3).
// Residents only observe public town facts and their own private state/memories/trust.

import { DEFAULT_PRICE, EVENING_TIME, TRADES, WORK_VERB } from './data.js';

export const TRAIT_DIMS = ['extraversion', 'ambition', 'risk', 'altruism', 'thrift', 'duty'];

// Build a strictly isolated private view for resident p.
// Never exposes other residents' private memories, cash, or third-party trust.
export function buildPrivateView(w, p, outgoingTrust) {
  const publicShops = {};
  for (const [id, store] of Object.entries(w.shops)) {
    publicShops[id] = {
      name: store.name,
      wage: store.wage,
      stock: store.stock,
      orders: store.orders,
    };
  }
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    retired: p.retired,
    cash: p.cash,
    energy: p.energy,
    home: p.home,
    at: p.at,
    skills: { ...p.skills },
    traits: { ...p.traits },
    social: p.preferences.social,
    job: p.job ?? null,
    last: p.last,
    ate: p.ate,
    paid: p.paid,
    tried: [...p.tried],
    quitShops: [...(p.quitShops ?? [])],
    bonds: [...(p.bonds ?? [])],
    venture: p.venture ? { ...p.venture } : null,
    memories: [...p.memories],
    trust: { ...outgoingTrust },
    public: {
      day: w.day,
      t: w.t,
      price: w.price,
      tax: w.tax,
      subsidy: w.subsidy,
      shops: publicShops,
    },
  };
}

// Compute memory-derived shop affinity from a resident's own private memories.
function memoryShopAdjustment(memories, shopName) {
  let adj = 0;
  for (const m of memories) {
    if (!m.includes(shopName)) continue;
    if (m.includes('辞职')) adj -= 2.5;
    else if (m.includes('没排上班') || m.includes('预算不足')) adj -= 1.0;
    else if (m.includes('收工领了')) adj += 0.9;
  }
  return Math.max(-4, Math.min(3, adj));
}

// Evaluate and rank candidate actions using six-dimension Soul traits, private memories,
// directed trust, and current economic incentives.
export function scoreChoices(view, { shift, turn, seed, draw }) {
  const list = [];
  const { traits, memories, trust, bonds, public: pub } = view;
  const social = traits.extraversion ?? view.social;
  const ambition = traits.ambition ?? 3;
  const risk = traits.risk ?? 3;
  const altruism = traits.altruism ?? 3;
  const thrift = traits.thrift ?? 3;
  const duty = traits.duty ?? 3;

  function add(kind, score, label, why, seconds, energy, more = {}) {
    const key = more.shop || kind;
    const noise = draw(seed, pub.day, view.id, 'choice/' + turn + '/' + key);
    list.push({ kind, score: score + noise * 4, label, why, seconds, energy, ...more });
  }

  if (shift) {
    const { option, place, id } = shift;
    list.push({
      ...option,
      score: 90,
      place,
      reason: id,
      why: '已经接下这班。' + option.why,
    });
  } else if (
    !view.retired &&
    !view.paid &&
    !(view.venture && view.venture.day === pub.day) &&
    view.energy >= 30 &&
    pub.t < 50 &&
    view.tried.length < 2
  ) {
    for (const [shop, trade] of Object.entries(TRADES)) {
      if (view.tried.includes(shop) || view.quitShops.includes(shop)) continue;
      const store = pub.shops[shop];
      const wage = store.wage;
      const afterTax = wage - Math.floor((wage * pub.tax) / 100);
      const skill = view.skills[shop];
      const need = Math.max(0, 20 - view.cash);
      const wageDelta = (afterTax - trade.wage) * 0.45;

      // Six-dimension trait contributions centered at neutral (3).
      const ambitionBonus = (ambition - 3) * 0.7 + (ambition - 3) * Math.max(0, afterTax - 12) * 0.1;
      const dutyBonus = (duty - 3) * 0.6;
      const riskBonus = skill <= 2 ? (risk - 3) * 0.6 : 0;
      const thriftBonus = view.cash < 25 ? (thrift - 3) * 0.45 : 0;
      const memBonus = memoryShopAdjustment(memories, trade.name);

      const traitCue =
        ambition >= 5
          ? '想多攒些本钱，'
          : duty >= 5
            ? '看重手头职责，'
            : thrift >= 5 && view.cash < 25
              ? '精打细算，'
              : '';
      const reason =
        (need ? '手里只剩 ' + view.cash + ' 元，' : traitCue) +
        WORK_VERB[shop] +
        '一班能挣 ' +
        wage +
        ' 元' +
        (pub.tax > 0 ? '（税后 ' + afterTax + ' 元）' : '') +
        '。';
      add(
        'work',
        skill * 3 + need / 2 + view.energy / 16 + wageDelta + ambitionBonus + dutyBonus + riskBonus + thriftBonus + memBonus,
        '去' + trade.name + '上工',
        reason,
        24,
        -34,
        { shop },
      );
    }
  }

  const mealCost =
    pub.price === DEFAULT_PRICE
      ? view.cash >= 3
        ? 3
        : view.cash >= 2
          ? 2
          : null
      : view.cash >= pub.price
        ? pub.price
        : null;

  if (!view.ate && mealCost !== null && pub.t < 40 && (pub.shops.bakery?.stock ?? 1) > 0) {
    const pricePenalty = Math.max(0, mealCost - DEFAULT_PRICE) * 1.2;
    const thriftMealAdj =
      view.energy >= 45 ? -(thrift - 3) * (0.65 + Math.max(0, mealCost - DEFAULT_PRICE) * 0.4) : 0;
    add(
      'meal',
      9 + (100 - view.energy) / 6 - pricePenalty + thriftMealAdj,
      mealCost === 2 ? '买小面包' : '买早餐',
      '花 ' + mealCost + ' 元吃点东西，补点体力。',
      6,
      mealCost === 2 ? 12 : 20,
      { cost: mealCost },
    );
  }

  const restDutyAdj = view.energy >= 50 ? -(duty - 3) * 0.45 : 0;
  add(
    'rest',
    (100 - view.energy) / 4 + restDutyAdj,
    '歇脚',
    '体力还剩 ' + Math.round(view.energy) + '，坐一会儿。',
    12,
    32,
  );

  // Outgoing trust and altruism shape social motivation.
  const trustValues = Object.values(trust);
  const maxTrust = trustValues.length ? Math.max(...trustValues) : 0;
  const avgTrust = trustValues.length ? trustValues.reduce((a, b) => a + b, 0) / trustValues.length : 0;
  const socialMemoryBonus =
    (maxTrust >= 2 ? Math.min(3, maxTrust * 0.5) : 0) +
    bonds.length * 1.2 +
    (avgTrust < -0.5 ? -1.5 : 0);
  const altruismBonus = (altruism - 3) * 0.65;
  add(
    'visit',
    4 + 2 * social + altruismBonus + socialMemoryBonus - (view.last === 'visit' ? 10 : 0),
    '找人聊聊',
    bonds.length > 0
      ? '惦记着熟悉的伙伴，去街坊常聚的地方看看。'
      : social > 3
        ? '喜欢热闹，去街坊常聚的地方等一等。'
        : '想听听街坊的近况。',
    12,
    -8,
  );

  const riskWalkBonus = (risk - 3) * 0.5;
  add(
    'walk',
    5 + view.energy / 12 + riskWalkBonus - (view.last === 'walk' ? 9 : 0),
    '散步',
    risk >= 4 ? '还有精神，去河岸另一边转转看新鲜。' : '还有精神，换个地方看看。',
    7,
    -10,
  );

  if (pub.t >= EVENING_TIME) {
    const dutyHomeBonus = (duty - 3) * 0.4;
    add('home', 80 + dutyHomeBonus, '回去休息', '天晚了，回住处歇一晚。', 5, 20, { place: view.home });
  }

  return list.sort((a, b) => b.score - a.score);
}
