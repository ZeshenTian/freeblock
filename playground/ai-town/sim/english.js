// Pure English display translator for FreeBlock 2.0 simulation frames (P6).
// Exported function english(frame) returns a deep-cloned frame with all user-facing
// Chinese text translated cleanly to natural English without mutating the input.

const RESIDENT_NAME_EN = {
  玛尔塔: 'Marta',
  吉诺: 'Gino',
  莱奥: 'Leo',
  加布里埃拉: 'Gabriella',
  阿图罗: 'Arturo',
  比安卡: 'Bianca',
  阿达: 'Ada',
  诺拉: 'Nora',
  卢卡: 'Luca',
  索菲娅: 'Sofia',
};

const SHOP_NAME_EN = {
  面包店: 'Bakery',
  面包房: 'Bakery',
  旧书摊: 'Used Books',
  花店: 'Florist',
  河岸咖啡馆: 'Riverside Café',
  杂货铺: 'Corner Market',
  湖滨旅馆: 'Lakeside Inn',
  裁缝铺: 'Tailor Shop',
  河岸茶馆: 'Teahouse',
  陶器坊: 'Pottery Studio',
};

const VENTURE_NAME_EN = {
  面包作坊: 'Bakery Workshop',
  旧书小铺: 'Used Bookshop',
  花车生意: 'Flower Cart Venture',
  咖啡小站: 'Coffee Stand',
  杂货摊: 'Market Stall',
  河岸客栈: 'Riverside Inn',
  裁缝铺: 'Tailor Shop',
  茶室: 'Tea Room',
  陶艺坊: 'Pottery Studio',
};

const PLACE_LABEL_EN = {
  // Base & district places (sim/data.js)
  咖啡馆前: 'Café Steps',
  面包店门口: 'Bakery Door',
  面包橱窗: 'Bakery Window',
  面包店柜台: 'Bakery Counter',
  面包店: 'Bakery',
  面包店外炉: 'Bakery Hearth',
  河边栏杆: 'River Rail',
  梧桐树下: 'Plane Tree',
  花桥: 'Flower Bridge',
  花桥西头: 'Bridge West End',
  钟楼石阶: 'Bell Tower Steps',
  旧书摊: 'Used Books',
  钟楼广场: 'Bell Tower Square',
  西岸小巷: 'West Bank Lane',
  花车旁: 'Flower Cart',
  码头装货点: 'Pier Loading Dock',
  码头路口: 'Pier Crossing',
  花店货箱: 'Florist Crates',
  花店货车: 'Florist Cart',
  陶器巷口: 'Pottery Alley',
  杂货铺廊下: 'Market Arcade',
  杂货铺门前: 'Corner Market Front',
  东岸河堤: 'East Bank Quay',
  西岸街道: 'West Bank Street',
  东岸街道: 'East Bank Street',
  // Resident homes
  咖啡馆楼上: 'Above the Café',
  '西岸 10 号': '10 West Quay',
  '西岸 16 号南门': '16 West Quay South',
  '西岸 16 号': '16 West Quay',
  '西岸 12 号南门': '12 West Quay South',
  '西岸 12 号': '12 West Quay',
  '东岸 15 号': '15 East Quay',
  '东岸 11 号': '11 East Quay',
  '东岸 17 号北门': '17 East Quay North',
  '东岸 17 号': '17 East Quay',
  // Twelve walk-in shop interiors (scene/shops.js)
  面包店案台: 'Bakery Workbench',
  旧书摊印版台: 'Used Books Press Table',
  旧书摊柜台: 'Used Books Counter',
  花店整理台: 'Florist Prep Bench',
  花店花艺台: 'Florist Bouquet Table',
  河岸咖啡馆内: 'Inside Riverside Café',
  杂货铺内: 'Inside Corner Market',
  湖滨旅馆大堂: 'Lakeside Inn Lobby',
  裁缝铺内: 'Inside Tailor Shop',
  河岸茶馆内: 'Inside Teahouse',
  陶器坊内: 'Inside Pottery Studio',
};

const GOAL_EN = {
  和街坊合印一本老照片: 'Print a photo book with neighbors',
  把磨坊留下的酵头交给能接手的人: 'Pass the old mill sourdough starter to a successor',
  独自守一班早炉: 'Run an early oven shift solo',
  教会一个人接早炉: 'Teach someone to take over the early oven',
  给花店送完三车花: 'Deliver three flower carts for the florist',
  和搭档一起整理完两批旧明信片: 'Catalog two batches of vintage postcards with a partner',
  用老酵头烤一炉自己的面包: 'Bake a batch of bread with the old starter',
  在书摊学会独立编目: 'Learn to catalog books independently at the stall',
  用搬花工钱买手推车: 'Save flower-hauling wages to buy a handcart',
  在书摊和面包店各挣一份工钱: 'Earn a shift at both Used Books and the Bakery',
};

const ACTION_EN = {
  去面包店上工: 'Work at Bakery',
  去旧书摊上工: 'Work at Used Books',
  去花店上工: 'Work at Florist',
  买早餐: 'Buy breakfast',
  买小面包: 'Buy a small bun',
  歇脚: 'Take a rest',
  找人聊聊: 'Chat with neighbors',
  散步: 'Go for a walk',
  回去休息: 'Head home to rest',
  在家休息: 'Resting at home',
  就地歇脚: 'Rest in place',
  去花桥赴约: 'Meet at Flower Bridge',
};

const WORK_VERB_EN = {
  烤面包: 'Baking bread',
  整理旧书: 'Sorting used books',
  搬花箱: 'Hauling flower crates',
};

function trName(zh) {
  return RESIDENT_NAME_EN[zh] ?? zh;
}

function trShop(zh) {
  return SHOP_NAME_EN[zh] ?? VENTURE_NAME_EN[zh] ?? zh;
}

function trPlace(zh) {
  return PLACE_LABEL_EN[zh] ?? SHOP_NAME_EN[zh] ?? zh;
}

function trAction(zh) {
  if (zh in ACTION_EN) return ACTION_EN[zh];
  const mWork = /^去(.+)上工$/.exec(zh);
  if (mWork) return `Work at ${trShop(mWork[1])}`;
  return zh;
}

function trWhy(zh) {
  if (!zh) return '';
  if (zh === '刚到新的一天。') return 'A new day has just begun.';
  if (zh === '天晚了，回住处歇一晚。') return 'Getting late; heading home for the night.';
  if (zh === '天黑了，不再赶路。') return 'Too dark to keep walking.';
  if (zh === '喜欢热闹，去街坊常聚的地方等一等。') return 'Enjoys company; waiting where neighbors gather.';
  if (zh === '想听听街坊的近况。') return 'Wants to catch up with neighbors.';
  if (zh === '惦记着熟悉的伙伴，去街坊常聚的地方看看。') return 'Thinking of close friends; checking the usual gathering spots.';
  if (zh === '还有精神，换个地方看看。') return 'Still energetic; strolling somewhere new.';
  if (zh === '还有精神，去河岸另一边转转看新鲜。') return 'Still energetic; exploring across the riverbank.';
  if (zh === '答应了今天在花桥见面。') return 'Promised to meet at Flower Bridge today.';

  if (zh.startsWith('已经接下这班。')) {
    return 'Already on the schedule. ' + trWhy(zh.slice('已经接下这班。'.length));
  }

  let m = /^花 (\d+) 元吃点东西，补点体力。$/.exec(zh);
  if (m) return `Spend ${m[1]} yuan on food to restore energy.`;

  m = /^体力还剩 (\d+)，坐一会儿。$/.exec(zh);
  if (m) return `Energy is at ${m[1]}; sitting down for a while.`;

  m = /^(?:(手里只剩 (\d+) 元，)|(想多攒些本钱，)|(看重手头职责，)|(精打细算，))?(烤面包|整理旧书|搬花箱)一班能挣 (\d+) 元(?:（税后 (\d+) 元）)?。$/.exec(zh);
  if (m) {
    let prefix = '';
    if (m[2]) prefix = `Only ¥${m[2]} left. `;
    else if (m[3]) prefix = 'Saving up. ';
    else if (m[4]) prefix = 'Committed to the job. ';
    else if (m[5]) prefix = 'Watching expenses. ';
    const verb = WORK_VERB_EN[m[6]] ?? m[6];
    const taxPart = m[8] ? ` (${m[8]} yuan after tax)` : '';
    return `${prefix}${verb} pays ¥${m[7]} a shift${taxPart}.`;
  }

  return fallbackTranslate(zh);
}

function trMemory(zh) {
  if (!zh) return '';
  let m = /^第(\d+)天到花桥赴约$/.exec(zh);
  if (m) return `Day ${m[1]}: kept an appointment at Flower Bridge`;

  m = /^第(\d+)天在(.+)收工领了 (\d+) 元$/.exec(zh);
  if (m) return `Day ${m[1]}: earned ${m[3]} yuan finishing a shift at ${trShop(m[2])}`;

  m = /^第(\d+)天在(.+)没排上班$/.exec(zh);
  if (m) return `Day ${m[1]}: could not get a shift at ${trShop(m[2])}`;

  m = /^第(\d+)天在(.+)遇上预算不足没招人$/.exec(zh);
  if (m) return `Day ${m[1]}: ${trShop(m[2])} paused hiring due to low budget`;

  m = /^第(\d+)天在(.+)遇上无订单暂停招人$/.exec(zh);
  if (m) return `Day ${m[1]}: ${trShop(m[2])} paused hiring with no outside orders`;

  m = /^第(\d+)天在(.+)和(.+)碰面$/.exec(zh);
  if (m) return `Day ${m[1]}: met ${trName(m[3])} at ${trPlace(m[2])}`;

  m = /^第(\d+)天在(.+)和(.+)一起干完了活$/.exec(zh);
  if (m) return `Day ${m[1]}: completed a shift alongside ${trName(m[3])} at ${trPlace(m[2])}`;

  m = /^第(\d+)天收到镇库拨款 (\d+) 元$/.exec(zh);
  if (m) return `Day ${m[1]}: received a ${m[2]} yuan grant from the Town Treasury`;

  m = /^第(\d+)天从(.+)辞职$/.exec(zh);
  if (m) return `Day ${m[1]}: quit ${trShop(m[2])}`;

  m = /^第(\d+)天出资 (\d+) 元创办(.+)$/.exec(zh);
  if (m) return `Day ${m[1]}: invested ${m[2]} yuan to launch ${trShop(m[3])}`;

  m = /^第(\d+)天搬家到(.+)$/.exec(zh);
  if (m) return `Day ${m[1]}: moved home to ${trPlace(m[2])}`;

  m = /^第(\d+)天和(.+)结成亲密伙伴$/.exec(zh);
  if (m) return `Day ${m[1]}: formed a close bond with ${trName(m[2])}`;

  m = /^第(\d+)天收到(.+)分来的 (\d+) 元家用$/.exec(zh);
  if (m) return `Day ${m[1]}: received ${m[3]} yuan in household support from ${trName(m[2])}`;

  m = /^第(\d+)天分给(.+) (\d+) 元家用$/.exec(zh);
  if (m) return `Day ${m[1]}: shared ${m[3]} yuan in household support with ${trName(m[2])}`;

  return fallbackTranslate(zh);
}

function trBlockedReason(zh) {
  let m = /^(.+)班次已满$/.exec(zh);
  if (m) return `${trShop(m[1])} shifts are full`;

  m = /^(.+)预算不足，暂停招人$/.exec(zh);
  if (m) return `${trShop(m[1])} paused hiring due to low budget`;

  m = /^(.+)暂无外部订单，暂停招人$/.exec(zh);
  if (m) return `${trShop(m[1])} paused hiring with no outside orders`;

  m = /^(.+)的地方都有人了$/.exec(zh);
  if (m) return `All spots for ${trAction(m[1]).toLowerCase()} are occupied`;

  if (zh === '买早餐的钱不够了') return 'Not enough cash left for breakfast';
  if (zh === '面包店库存卖空了') return 'Bakery is out of stock';

  m = /^路不通，没法去(.+)$/.exec(zh);
  if (m) return `Path blocked; cannot reach ${trPlace(m[1])}`;

  m = /^绕路太久，没赶到(.+)$/.exec(zh);
  if (m) return `Detour took too long; missed ${trPlace(m[1])}`;

  return fallbackTranslate(zh);
}

function trEventText(e) {
  const zh = e.text;
  if (!zh) return '';

  // Exact common phrases
  if (zh === '天色暗了，重新打算') return 'Evening fell; reconsidering plans';
  if (zh === '结束等候') return 'Finished waiting';
  if (zh === '就地歇脚') return 'Resting in place';
  if (zh === '去花桥赴约') return 'Meet at Flower Bridge';
  if (zh === '答应了今天在花桥见面。') return 'Promised to meet at Flower Bridge today.';

  let m;

  // Choice summary: primary action + backup action.
  m = /^(.+)，备选(.+)$/.exec(zh);
  if (m) return `${trAction(m[1])}, backup: ${trAction(m[2])}`;

  // apply / reserve
  m = /^申请(.+)班次$/.exec(zh);
  if (m) return `Applied for a ${trShop(m[1])} shift`;

  m = /^接下(.+)的班$/.exec(zh);
  if (m) return `Accepted a ${trShop(m[1])} shift`;

  // depart: "<label> · <place>"
  if (e.kind === 'depart' && zh.includes(' · ')) {
    const [act, place] = zh.split(' · ');
    return `${trAction(act)} · ${trPlace(place)}`;
  }

  // blocked: "<person> · <reason>"
  if (e.kind === 'blocked' && zh.includes(' · ')) {
    const [who, reason] = zh.split(' · ');
    return `${trName(who)} · ${trBlockedReason(reason)}`;
  }

  // arrival / cross / complete
  m = /^抵达(.+)$/.exec(zh);
  if (m) return `Arrived at ${trPlace(m[1])}`;

  m = /^过花桥去(.+)$/.exec(zh);
  if (m) return `Crossed Flower Bridge toward ${trPlace(m[1])}`;

  m = /^在(.+)收工$/.exec(zh);
  if (m) return `Finished shift at ${trShop(m[1])}`;

  m = /^(.+)结束$/.exec(zh);
  if (m) return `Finished: ${trAction(m[1])}`;

  // Ledger transfers
  m = /^(.+)领到(.+)工钱 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} earned ${m[3]} yuan in wages from ${trShop(m[2])}`;

  m = /^(.+)收到镇外货款 (\d+) 元$/.exec(zh);
  if (m) return `${trShop(m[1])} received ${m[2]} yuan from outside orders`;

  m = /^(.+)(买小面包|买早餐)花了 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} spent ${m[3]} yuan on ${m[2] === '买小面包' ? 'a small bun' : 'breakfast'}`;

  m = /^镇库拨款给(.+) (\d+) 元$/.exec(zh);
  if (m) return `Town Treasury granted ${m[2]} yuan to ${trName(m[1])}`;

  m = /^(.+)缴纳工资税给镇库 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} paid ${m[2]} yuan in wage tax to Town Treasury`;

  m = /^镇库发放每日补贴给(.+) (\d+) 元$/.exec(zh);
  if (m) return `Town Treasury paid ${m[2]} yuan daily subsidy to ${trName(m[1])}`;

  m = /^(.+)投入创业启动资金 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} invested ${m[2]} yuan in startup capital`;

  m = /^(.+)收到小生意收入 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} earned ${m[2]} yuan from their venture`;

  m = /^(.+)支付搬家安家费 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} paid ${m[2]} yuan in moving costs`;

  m = /^(.+)分给(.+)家用 (\d+) 元$/.exec(zh);
  if (m) return `${trName(m[1])} shared ${m[3]} yuan in household support with ${trName(m[2])}`;

  // Interventions (checked before shorter action patterns such as move).
  m = /^调整(.+)日薪：(\d+) → (\d+) 元（下轮招聘生效）$/.exec(zh);
  if (m) return `Adjusted ${trShop(m[1])} wage: ${m[2]} -> ${m[3]} yuan (next hiring round)`;

  m = /^调整全镇每店岗位数：(\d+) → (\d+)（下轮招聘生效）$/.exec(zh);
  if (m) return `Adjusted shop shift capacity: ${m[1]} -> ${m[2]} (next hiring round)`;

  m = /^镇库批准向(.+)拨款 (\d+) 元$/.exec(zh);
  if (m) return `Town Treasury approved a ${m[2]} yuan grant to ${trName(m[1])}`;

  m = /^调整(.+)社交倾向：(\d+) → (\d+)（下次决策生效）$/.exec(zh);
  if (m) return `Adjusted ${trName(m[1])}'s sociability: ${m[2]} -> ${m[3]} (next decision)`;

  m = /^更新(.+)六维性格设定（下次决策生效）$/.exec(zh);
  if (m) return `Updated ${trName(m[1])}'s six-trait profile (next decision)`;

  m = /^调整(.+)对(.+)的信任：(-?\d+) → (-?\d+)$/.exec(zh);
  if (m) return `Adjusted ${trName(m[1])}'s trust in ${trName(m[2])}: ${m[3]} -> ${m[4]}`;

  m = /^调整早餐价格：(\d+) → (\d+) 元$/.exec(zh);
  if (m) return `Adjusted breakfast price: ${m[1]} -> ${m[2]} yuan`;

  m = /^调整工资税率：(\d+)% → (\d+)%$/.exec(zh);
  if (m) return `Adjusted wage tax rate: ${m[1]}% -> ${m[2]}%`;

  m = /^调整每日每人补贴：(\d+) → (\d+) 元$/.exec(zh);
  if (m) return `Adjusted daily per-resident subsidy: ${m[1]} -> ${m[2]} yuan`;

  m = /^(.+)决定从(.+)辞职$/.exec(zh);
  if (m) return `${trName(m[1])} decided to quit ${trShop(m[2])}`;

  m = /^(.+)准备创业开办(.+)$/.exec(zh);
  if (m) return `${trName(m[1])} prepared to launch ${trShop(m[2])}`;

  m = /^(.+)准备搬家到(.+)$/.exec(zh);
  if (m) return `${trName(m[1])} prepared to move to ${trPlace(m[2])}`;

  m = /^(.+)向(.+)提出结为亲密伙伴$/.exec(zh);
  if (m) return `${trName(m[1])} proposed a close bond with ${trName(m[2])}`;

  // Social & major choices
  m = /^(.+)和(.+)在(.+)碰面$/.exec(zh);
  if (m) return `${trName(m[1])} and ${trName(m[2])} met at ${trPlace(m[3])}`;

  m = /^(.+)和(.+)在(.+)一起干完了活$/.exec(zh);
  if (m) return `${trName(m[1])} and ${trName(m[2])} finished working together at ${trPlace(m[3])}`;

  m = /^(.+)辞去了(.+)的活$/.exec(zh);
  if (m) return `${trName(m[1])} quit their job at ${trShop(m[2])}`;

  m = /^(.+)出资 (\d+) 元创办了(.+)$/.exec(zh);
  if (m) return `${trName(m[1])} invested ${m[2]} yuan to start ${trShop(m[3])}`;

  m = /^(.+)搬家到(.+)$/.exec(zh);
  if (m) return `${trName(m[1])} moved home to ${trPlace(m[2])}`;

  m = /^(.+)和(.+)结为亲密伙伴$/.exec(zh);
  if (m) return `${trName(m[1])} and ${trName(m[2])} formed a close bond`;

  m = /^第(\d+)天到花桥赴约$/.exec(zh);
  if (m) return `Day ${m[1]}: kept an appointment at Flower Bridge`;

  return fallbackTranslate(zh);
}

// Ordered dictionary sweep for any custom or Router-injected Chinese text so no CJK remains.
const FALLBACK_TOKENS = [
  ...Object.entries(PLACE_LABEL_EN),
  ...Object.entries(SHOP_NAME_EN),
  ...Object.entries(VENTURE_NAME_EN),
  ...Object.entries(RESIDENT_NAME_EN),
  ...Object.entries(ACTION_EN),
  ['镇外客商', 'Outside Merchants'],
  ['镇库', 'Town Treasury'],
  ['元', ' yuan'],
  ['天', ' day'],
  ['第', 'Day '],
  ['赴约', 'appointment'],
  ['约定', 'promise'],
  ['见面', 'meet'],
].sort((a, b) => b[0].length - a[0].length);

function fallbackTranslate(text) {
  let out = String(text);
  for (const [zh, en] of FALLBACK_TOKENS) {
    if (out.includes(zh)) out = out.split(zh).join(en);
  }
  return out;
}

// Pure function: returns a new English-localized frame without mutating input.
export function english(frame) {
  if (!frame || typeof frame !== 'object') return frame;

  const shops = {};
  if (frame.shops && typeof frame.shops === 'object') {
    for (const [id, store] of Object.entries(frame.shops)) {
      shops[id] = {
        ...store,
        name: trShop(store.name),
      };
    }
  }

  const people = Array.isArray(frame.people)
    ? frame.people.map((p) => ({
        ...p,
        name: trName(p.name),
        action: trAction(p.action),
        why: trWhy(p.why),
        goal: GOAL_EN[p.goal] ?? fallbackTranslate(p.goal),
        place: trPlace(p.place),
        trust: p.trust ? { ...p.trust } : {},
        traits: p.traits ? { ...p.traits } : {},
        memories: Array.isArray(p.memories) ? p.memories.map(trMemory) : [],
      }))
    : [];

  const events = Array.isArray(frame.events)
    ? frame.events.map((e) => {
        const copy = {
          ...e,
          who: Array.isArray(e.who) ? [...e.who] : [],
          text: trEventText(e),
        };
        if (e.before !== undefined) copy.before = structuredClone(e.before);
        if (e.after !== undefined) copy.after = structuredClone(e.after);
        return copy;
      })
    : [];

  return {
    ...frame,
    shops,
    people,
    events,
  };
}
