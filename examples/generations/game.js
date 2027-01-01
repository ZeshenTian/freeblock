import { birthday, date, change, clamp, record, checkStory, choose } from './story.js';
export { birthday, date, stamp, choose, fresh, stage, role, nextStage, nextGeneration } from './story.js';

export const priorities = {
  habit: '照平时的习惯',
  study: '专心学习和工作',
  friend: '多陪朋友和家人',
  money: '兼职攒钱',
  fun: '兴趣与健康',
  custom: '自定优先事项',
};
export const fields = {
  energy: '精力',
  health: '健康',
  money: '余额',
  study: '学业',
  work: '事业',
  friend: '友情',
  family: '亲情',
  love: '感情',
  care: '亲子',
  fun: '兴趣',
};
export const student = (s) => s.age < 18 || s.college;
export const term = (md) => md >= 914 || md <= 110 || (md >= 214 && md <= 610);
const examDay = (md) => md === 110 || md === 610;
const hash = (s, day = s.day) => Math.imul(day + s.seed, 2654435761) >>> 0;
const activeWeek = (s) => {
  if (!s.college) return false;
  const monday = s.day - date(s.day).wd;
  return (
    term(date(monday).md) &&
    !examDay(date(monday).md) &&
    term(date(monday + 4).md) &&
    !examDay(date(monday + 4).md)
  );
};
const deadline = (s) => (s.extension ? 5 : 4);
const titles = ['河岸客流调查', '旧城改造提案', '小店定价分析', '社区交通调研'];
const weekday = '一二三四五六日';
export function calendar(s) {
  const { wd, md } = date(s.day);
  const due = deadline(s) - wd;
  let notes = [];
  if (student(s)) {
    const exam = [110, 610, 110]
      .map((v, i) => Date.UTC(date(s.day).y + Number(i === 2), v === 110 ? 0 : 5, 10) / 86400000)
      .find((d) => d >= s.day);
    notes.push(
      '距期末 ' +
        (exam - s.day) +
        ' 天 · ' +
        (s.college ? '已修 ' + s.passed + ' / 8 学期' : '平时分 ' + s.study),
    );
    if (activeWeek(s) && due >= 0)
      notes.push(
        titles[s.weeks % 4] +
          ' · 周' +
          weekday[deadline(s)] +
          ' 23:59 截止 · 合作 ' +
          s.team +
          '/2，论文 ' +
          s.paper +
          '/2',
      );
    if (s.college && term(md)) notes.push('奖学金 ¥1200 · 期末需全勤、90 分、复习 ' + s.reviewed + '/12 次');
    if (s.resit) notes.push('本学期未通过 · 新学期前可补考，平时分需达到 50');
    if (s.misses) notes.push('本学期缺勤 ' + s.misses + ' 次 · 满 8 次须补课才能及格');
  } else if (!s.retired)
    notes.push(
      '每月 1 日结算食宿及收入 · ' +
        (s.job ? '到岗每次 ¥160，主管 ¥185，次月发放' : s.business ? '当日结算营业额' : '按次结算'),
    );
  if (activeWeek(s) && wd === 2 && !s.meeting && s.team < 2)
    notes.push('阿禾来信「周五前把数据分析发给我吧。」');
  if (s.lastPay) notes.push('本月到账工资 ¥' + s.lastPay);
  if (s.money < 0) notes.push('正在欠款 · 每次月结仍未还清会损失 3 点健康');
  if (s.ill) notes.push('身体不适 · 还需休养 ' + s.ill + ' 天，去门诊可提前恢复');
  return notes;
}
// Timed appointments and flexible activities consume the same finite day.
export function actions(s) {
  if (s.pending || s.dead) return [];
  const { wd, md } = date(s.day),
    rows = [],
    weekend = wd >= 5,
    young = student(s);
  function add(id, title, where, at, hours, effect, hint = '', until = 24) {
    const start = Math.max(s.hour, at || 0),
      end = start + hours;
    const done = s.done.includes(id);
    const reason = done
      ? '已完成'
      : at && s.hour > at
        ? '已错过'
        : end > until
          ? '时间不足'
          : s.energy + (effect.energy || 0) < 0
            ? '精力不足'
            : '';
    rows.push({ id, title, where, at, hours, effect, hint, start, end, reason });
  }
  if (young && examDay(md)) {
    add('exam', '参加期末考试', '考场', 14, 3, { energy: -32 }, '平时分至少 45，缺勤少于 8 次。缺考可补考。');
  } else if (young && term(md) && !weekend) {
    const classes =
      s.age < 12
        ? ['语文课', '自然课', '美术课', '数学课', '体育课']
        : s.college
          ? ['高等数学', '微观经济学', '设计基础', '统计学', '市场营销']
          : ['物理实验', '英语课', '几何课', '写作课', '化学课'];
    if (!s.college || wd !== 2)
      add(
        'class',
        classes[wd],
        s.college ? '教学楼 A203' : '学校',
        9,
        2,
        { study: 3, energy: -18 },
        '缺席会记入考勤',
      );
    if (s.college && wd === 0)
      add(
        'lecture',
        '市场营销案例课',
        '教学楼 B102',
        14,
        2,
        { study: 4, energy: -16 },
        '带着案例去讨论，能加平时分',
      );
    if (activeWeek(s) && wd === 0)
      add(
        'meeting',
        '小组分工 · ' + titles[s.weeks % 4],
        '图书馆',
        19,
        2,
        { friend: 5, energy: -20 },
        '和阿禾分工，完成一半合作进度',
      );
    if (!s.college)
      add(
        'homework',
        s.age < 12 ? '写完今天的作业' : '整理错题本',
        '书桌',
        0,
        2,
        { study: 3, energy: -14 },
        '放到明天会扣平时分',
      );
    if (!s.college && wd === 2)
      add('club', s.fun >= 50 ? '校报采风' : '参加社团', '操场', 16, 2, { fun: 5, friend: 4, energy: -12 });
  } else if (!young && !weekend && !s.retired) {
    if (s.job || s.business)
      add(
        'shift',
        s.business ? '开门营业' : s.promoted ? '带团队做项目' : '准时上班',
        s.business ? '河畔小店' : '工作室',
        9,
        8,
        { energy: -48, work: 3, ...(s.business ? { money: s.work >= 50 ? 160 : 50 } : {}) },
        s.business ? '客源随事业变化' : '旷工会影响工资和去留',
      );
    else add('apply', '投简历去面试', '工坊', 10, 3, { energy: -25, work: 8 }, '事业达到 40 可入职');
    if (wd === 4 && s.job)
      add('pitch', '争取项目负责人', '公司', 18, 3, { work: 6, energy: -24 }, '事业达到 75 可升职加薪');
  }
  if (s.college && s.age >= s.enrolled + 2 && !term(md) && wd === 2 && s.friend >= 45)
    add(
      'intern',
      '阿禾推荐的实习',
      '设计所',
      9,
      7,
      { money: 130, energy: -42, work: 8 },
      '假期跟项目，毕业后能更快独当一面',
    );
  if (s.retired && wd === 2)
    add('classArt', '教邻居画画', '文化馆', 10, 3, { fun: 5, friend: 4, energy: -16 });
  if (s.child && s.age - s.child >= 3 && s.age - s.child < 18 && !weekend)
    add('pick', '去接孩子', '校门口', 17, 2, { care: 5, energy: -12 }, '迟到会让孩子失望');
  if (s.partner && (wd === 3 || wd === 6))
    add(
      'date',
      '林夏约你吃晚饭',
      '河畔餐厅',
      18,
      3,
      { money: -45, love: 6, energy: -12 },
      '“今晚留给我们俩，好吗？”',
    );
  if (s.friend >= 35 && (wd === 0 || hash(s) % 13 === 1))
    add(
      'ball',
      s.age >= 55 ? '阿禾约你去散步' : '阿禾约你打球',
      '花桥边',
      19,
      2,
      { energy: -16, health: 3, friend: 5 },
      '“老地方等你！”',
    );
  if ((s.mom || s.dad) && wd === 6)
    add(
      'home',
      '回家吃饭',
      '老家',
      17,
      4,
      { energy: 12, family: 8 },
      s.mom ? '妈妈又做了你最爱吃的菜。' : '爸爸在等你。',
    );
  if (activeWeek(s) && wd <= deadline(s)) {
    if (s.team < 2 && wd >= 1)
      add(
        'team',
        !s.meeting && wd >= 2 ? '补做数据分析' : '整理小组数据',
        '图书馆',
        0,
        s.meeting ? 2 : 4,
        { energy: -24, friend: 4 },
        !s.meeting ? '没参加分工，只能独自做完整份分析。' : '把数据发给阿禾，完成合作。',
      );
    if (s.paper < 2)
      add(
        s.paper ? 'submit' : 'paper',
        s.paper ? '定稿并交论文' : '写论文初稿',
        '书桌',
        0,
        3,
        { energy: -22, study: 2 },
        '进度 ' + s.paper + '/2，交稿才算完成',
      );
    if (wd === 4 && !examDay(date(s.day + 1).md) && !s.extension && (s.team < 2 || s.paper < 2))
      add('extend', '找老师申请延期', '办公室', 0, 1, { study: -3, energy: -5 }, '扣 3 分，延到周六深夜', 18);
  }
  if (young) {
    if (s.misses) add('makeup', '找老师补课', '办公室', 0, 3, { study: 4, energy: -22 }, '抵消两次缺勤');
    if (s.resit) add('resit', '参加补考', '教务处', 0, 3, { energy: -25 }, '平时分达到 50 就能补回本学期');
    add('study', '复习功课', '图书馆', 0, 2, { study: 5, energy: -16 });
  }
  if (s.age >= 16 && !s.retired && ((!s.job && !s.business) || weekend || wd === 4))
    add(
      'cash',
      wd === 4 ? '咖啡馆双薪替班' : '去咖啡馆兼职',
      '咖啡馆',
      wd === 4 ? 17 : 0,
      5,
      { money: wd === 4 ? 180 : 90, energy: -36 },
      wd === 4 ? '“今晚缺人，你能来吗？”' : '当日结清',
    );
  if (s.ill || s.health < 60)
    add('clinic', '去门诊看病', '医院', 0, 3, { money: -90, health: 15, energy: 10 }, '休养期提前结束');
  if (s.age >= 16 && hash(s) % 113 === 4 && !s.ill && s.friend >= 35)
    add(
      'rain',
      '暴雨中帮阿禾搬家',
      '河边',
      14,
      4,
      { friend: 16, energy: -38, health: -3 },
      '阿禾发来定位，搬家车陷在泥里了。',
    );
  if (s.age >= 18 && hash(s) % 57 === 7 && !s.retired)
    add(
      'offer',
      '给小镇拍宣传照',
      '花桥',
      10,
      5,
      { money: 300, work: 5, energy: -38 },
      '摄影师临时请假，今天有人能顶上吗？',
    );
  if (s.partner) add('talk', '给林夏留段语音', '家', 0, 1, { love: 3, energy: -4 });
  if (s.child)
    add(
      'child',
      s.age - s.child < 3 ? '给宝宝洗澡哄睡' : s.age - s.child < 18 ? '陪孩子读书' : '和孩子视频',
      '家',
      0,
      2,
      { care: 6, energy: -8 },
    );
  if (s.mom || s.dad)
    add('call', s.age < 18 ? '帮爸妈做家务' : s.mom ? '给妈妈打电话' : '给爸爸打电话', '家', 0, 1, {
      family: 5,
      energy: -4,
    });
  add('friend', s.friend < 35 ? '带点心去找阿禾和好' : '约阿禾喝茶', '茶馆', 0, 2, {
    friend: 8,
    money: -10,
    energy: -6,
  });
  const show = s.fun >= 70 && wd === 5;
  add('art', show ? '在花桥办小画展' : '沿河写生', '河岸', 0, 3, {
    fun: 6,
    energy: -12,
    ...(show ? { money: 65 } : {}),
  });
  add('rest', '回家歇一会儿', '家', 0, 2, { energy: 30, health: 3 });
  return rows.sort((a, b) => (a.at || 25) - (b.at || 25));
}
function exam(s, pass) {
  s.resit = !pass;
  if (pass && s.college) {
    s.passed++;
    if (s.study >= 90 && s.misses === 0 && s.reviewed >= 12) {
      s.money += 1200;
      record(s, '全勤，复习了 ' + s.reviewed + ' 次。拿到学期奖学金 ¥1200。', true);
    }
  }
  if (!pass) s.failed++;
  record(s, (pass ? '通过了' : '没通过') + '期末考试。' + (pass ? '' : '复习到 50 分后还能补考。'), true);
}
function evict(s) {
  s.job = false;
  s.freelance = false;
  s.promoted = false;
  s.work = 20;
  record(s, '接连缺勤，丢了工作。可以重新面试或去接零工。', true);
}
export function act(s, id) {
  return perform(s, id, false, actions(s));
}
function perform(s, id, auto, rows) {
  const a = rows.find((r) => r.id === id);
  if (!a || a.reason || s.dead || s.pending) return false;
  s.hour = a.end;
  s.location = a.where;
  s.done.push(id);
  change(s, a.effect);
  if (!auto) s.habits[id] = (s.habits[id] || 0) + 1;
  switch (id) {
    case 'study':
      s.reviewed++;
      break;
    case 'meeting':
      s.team = 1;
      s.meeting = true;
      break;
    case 'submit':
    case 'paper':
      s.paper++;
      break;
    case 'team':
      s.team = 2;
      break;
    case 'extend':
      s.extension = true;
      break;
    case 'makeup':
      s.misses = Math.max(0, s.misses - 2);
      break;
    case 'exam':
      exam(s, s.study >= 45 && s.misses < 8);
      break;
    case 'resit':
      if (s.study >= 50) {
        s.resit = false;
        if (s.college) s.passed++;
        record(s, '补考通过，终于能放下书包。', true);
      } else record(s, '补考没过，复习到 50 分再试。');
      break;
    case 'shift':
      if (s.job) s.wages += s.promoted ? 185 : 160;
      break;
    case 'pitch':
      if (s.work >= 75 && !s.promoted) {
        s.promoted = true;
        record(s, '第一次带团队，工资也涨了。', true);
      }
      break;
    case 'apply':
      if (s.work >= 40) {
        s.job = true;
        s.freelance = false;
        record(s, '工坊打电话来了，明早九点上班。', true);
      }
      break;
    case 'clinic':
      s.ill = 0;
      break;
    case 'call':
      if (!auto && !s.seen.voice) {
        s.seen.voice = true;
        record(s, s.mom ? '妈妈说「今晚回家吃饭吗？」' : '爸爸说「别忘了带伞。」', true);
      }
      break;
    case 'art':
      if (s.fun >= 70 && !s.seen.show) {
        s.seen.show = true;
        record(s, '终于攒够办画展的作品，周六可以在桥边展出了。', true);
      }
      break;
  }
  if (!auto) record(s, a.where + ' · ' + a.title);
  return true;
}
function settle(s) {
  const { wd, md } = date(s.day),
    did = (id) => s.done.includes(id);
  const outcome = (effect, text) => {
    change(s, effect);
    record(s, text);
  };
  if (student(s) && term(md)) {
    if (examDay(md)) {
      if (!did('exam')) exam(s, false);
    } else if (wd < 5) {
      if ((!s.college || wd !== 2) && !did('class')) {
        s.misses++;
        outcome({ study: -5 }, '上午没去上课，记了一次缺勤。');
      }
      if (s.college && wd === 0 && !did('lecture')) outcome({ study: -3 }, '落下了案例课，扣掉 3 分。');
      if (!s.college && !did('homework')) outcome({ study: -2 }, '作业没交，明天要更努力了。');
      if (activeWeek(s) && wd === 0 && !s.meeting)
        outcome({ friend: -4 }, '错过分工，阿禾把数据分析留给了你。');
    }
    if (activeWeek(s) && wd === deadline(s)) {
      if (s.paper < 2) outcome({ study: -12 }, '论文逾期，扣掉 12 分。');
      if (s.team < 2) outcome({ friend: -16, study: -6 }, '阿禾熬夜补完数据，下次不想再约你了。');
      if (s.paper === 2 && s.team === 2) outcome({ study: 4, friend: 1 }, '按时交齐了！阿禾想下次继续组队。');
    }
  }
  if ((s.job || s.business) && wd < 5 && !did('shift') && !did('apply')) {
    outcome({ work: -9 }, '今天没能到岗。');
    if (s.job && s.work < 10) evict(s);
  }
  if (s.child && s.age - s.child >= 3 && s.age - s.child < 18 && wd < 5 && !did('pick'))
    outcome({ care: -4 }, '孩子在门卫室等到天黑。');
  if (s.partner && (wd === 3 || wd === 6) && !did('date')) outcome({ love: -3 }, '林夏取消了餐厅订位。');
  if (wd === 6) {
    change(s, { family: s.dad || s.mom ? -5 : 0, friend: -7, fun: -3, health: s.age >= 55 ? -6 : -3 });
    if (s.child && !did('child')) change(s, { care: -4 });
    if (student(s) && term(md) && !examDay(md)) change(s, { study: -10 });
    s.weeks++;
    s.paper = s.team = 0;
    s.extension = s.meeting = false;
  }
  if (s.hour > 22) outcome({ health: -4 }, '熬夜让身体吃不消。');
}
function firstOfMonth(s) {
  let income = s.retired ? 1750 : s.age < 12 ? 50 : s.age < 18 ? 150 : s.college ? 1400 : 0;
  s.lastPay = s.wages;
  income += s.lastPay;
  const cost =
    s.age < 18
      ? 0
      : (s.college ? 1250 : s.retired ? 1500 : 2800) + (s.child && s.age - s.child < 20 ? 550 : 0);
  s.money += income - cost;
  s.wages = 0;
  record(s, '月结 · 收入 ¥' + income + '，生活开销 ¥' + cost + '。');
  if (s.money < 0) {
    change(s, { health: -3 });
    record(s, '欠款在身，睡得不好。可以接零工或卖画补贴家用。');
  }
}
export function sleep(s) {
  if (s.dead || s.pending) return false;
  settle(s);
  const late = Math.max(0, s.hour - 22);
  s.day++;
  const { age, n, md, wd } = date(s.day);
  s.age = age;
  s.hour = 8;
  s.done = [];
  s.location = '家';
  if (s.ill) {
    s.ill--;
    if (!s.ill) change(s, { health: 3 });
  }
  if (!s.ill && hash(s) % 121 === 0) {
    s.ill = 3;
    change(s, { health: -8 });
    record(s, '一觉醒来发烧了，今天精力有限。');
  }
  s.energy = clamp(84 + Math.floor(s.health / 6) - late * 15 - (s.ill ? 35 : 0));
  if (n === 1) firstOfMonth(s);
  if (md === 914 && age > 6 && age % 5 === 0)
    record(
      s,
      '今天满 ' +
        age +
        ' 岁。' +
        (s.friend >= 40 ? '阿禾照旧在花桥等我吹蜡烛。' : '阿禾没有像以前那样打来电话。'),
      true,
    );
  if (md === 914 || md === 214) {
    s.reviewed = 0;
    s.misses = 0;
    s.resit = false;
    s.study = clamp(25 + s.study * 0.45);
    s.paper = s.team = 0;
    s.extension = s.meeting = false;
  }
  if (activeWeek(s) && wd === 2 && !s.meeting && s.team < 2)
    record(s, '阿禾来信「我们分完工了，周五前把数据分析给我吧。」');
  if (md === 914 && s.child && s.age === s.child + 18)
    record(s, s.care >= 50 ? '孩子离家读书，给你留了长长一封信。' : '孩子自己搬走了，没告诉我新地址。', true);
  checkStory(s);
  return true;
}

const weights = {
  study: [
    'intern',
    'study',
    'makeup',
    'paper',
    'submit',
    'class',
    'shift',
    'pitch',
    'lecture',
    'apply',
    'homework',
    'team',
    'meeting',
  ],
  friend: ['rain', 'pick', 'home', 'call', 'friend', 'ball', 'talk', 'date', 'child', 'meeting'],
  money: ['shift', 'apply', 'cash', 'pitch', 'offer'],
  fun: ['art', 'ball', 'classArt', 'rest', 'club', 'clinic'],
};
function autoDay(s, plan, custom) {
  // Keep appointments in clock order, filling the gaps around the preferred ones.
  const rows = actions(s),
    preferred = plan === 'custom' ? custom.flatMap((k) => weights[k]) : weights[plan],
    rank = (a) => {
      if (a.id === 'apply' && s.freelance && plan !== 'study') return 0;
      // Leave time unplanned. Once a relationship is doing well, the player
      // must explicitly prioritize it to keep investing at the same rate.
      const focus = preferred?.includes(a.id) || (plan === 'habit' && s.habits[a.id]);
      const busy = plan === 'money' || plan === 'study';
      if (!focus) {
        if (['friend', 'ball', 'rain'].includes(a.id) && s.friend >= (busy ? 43 : 68)) return 0;
        if (['call', 'home'].includes(a.id) && s.family >= (busy ? 42 : 71)) return 0;
        if (['date', 'talk'].includes(a.id) && s.love >= (plan === 'money' ? 28 : busy ? 58 : 77)) return 0;
        if (a.id === 'child' && s.care >= (busy ? 50 : 76)) return 0;
        if (['art', 'classArt'].includes(a.id) && s.fun >= (busy ? 30 : 62)) return 0;
        if (a.id === 'study' && s.study >= 65) return 0;
        if (a.id === 'pitch' && plan !== 'habit') return 0;
      }
      if (
        a.id === 'exam' ||
        (a.id === 'resit' && s.study >= 50) ||
        (a.id === 'clinic' && s.ill && plan !== 'money')
      )
        return 100;
      if (
        a.id === 'cash' &&
        !preferred?.includes('cash') &&
        s.money > 500 &&
        hash(s) % 12 !== 0 &&
        !s.habits.cash
      )
        return 0;
      if (a.id === 'rest' && !focus && s.health >= (busy ? 52 : 70)) return 0;
      if (a.id === 'art' && !preferred?.includes('art') && hash(s) % 5 !== 1 && !s.habits.art) return 0;
      const base =
        {
          intern: 10,
          rain: 8,
          offer: 9,
          shift: 13,
          class: 12,
          meeting: 12,
          team: 11,
          paper: 11,
          submit: 11,
          apply: 10,
          homework: 10,
          pick: 10,
          date: 9,
          home: 9,
          lecture: 8,
          ball: 7,
          rest: 6,
          art: 5,
          call: 4,
          friend: 4,
          child: 4,
          study: 4,
          makeup: 8,
          club: 6,
          classArt: 9,
          pitch: 6,
          talk: 3,
          cash: 3,
          clinic: 8,
        }[a.id] || 0;
      return (
        base +
        (plan === 'habit' ? Math.min(15, (s.habits[a.id] || 0) * 4) : preferred?.includes(a.id) ? 12 : 0)
      );
    };
  const sorted = rows
    .filter((a) => !a.reason && a.id !== 'extend')
    .map((a) => ({ ...a, score: rank(a) }))
    .sort((a, b) => b.score - a.score || a.start - b.start);
  const schedule = [];
  let budget = Math.max(
    0,
    Math.min(22 - s.hour, (plan === 'fun' ? 9 : plan === 'money' ? 13 : 11) - Math.max(0, s.hour - 8)),
  );
  for (const a of sorted) {
    if (!a.score || (a.score < 100 && a.hours > budget)) continue;
    while (!a.at && schedule.some((b) => a.start < b.end && a.end > b.start)) {
      a.start++;
      a.end++;
    }
    if (a.end > (a.at ? 24 : 22) || schedule.some((b) => a.start < b.end && a.end > b.start)) continue;
    schedule.push(a);
    budget -= a.hours;
  }
  for (const a of schedule.sort((a, b) => a.start - b.start)) {
    if (s.energy + (a.effect.energy || 0) >= 0) perform(s, a.id, true, [a]);
  }
  sleep(s);
}
export function destination(s, key, age) {
  if (key === 'year') {
    const { y, m, n } = date(s.day);
    return Date.UTC(y + 1, m - 1, n) / 86400000;
  }
  if (key === 'week') return s.day + 7 - date(s.day).wd;
  if (key === 'term') {
    let day = s.day;
    while (!examDay(date(day).md)) day++;
    return day + 1;
  }
  if (key === 'next') return s.day + 8;
  return birthday(age);
}
export function run(s, until, plan = 'habit', stop = true, next = false, custom = []) {
  if (plan === 'custom' && (!custom.length || !custom.every((k) => Object.hasOwn(weights, k)))) return false;
  if (
    !Object.hasOwn(priorities, plan) ||
    !Number.isInteger(until) ||
    until <= s.day ||
    until > birthday(101) ||
    s.dead
  )
    return false;
  const before = { ...s },
    start = s.day;
  while (!s.dead && s.day < until) {
    if (s.pending) {
      if (stop) break;
      // Never silently commit to marriage or parenthood.
      const keep = ['date', 'wedding', 'baby', 'shop', 'return'].includes(s.pending.id);
      choose(s, keep ? 1 : 0);
      continue;
    }
    autoDay(s, plan, custom);
    if (next && (s.ill || s.pending || actions(s).some((a) => a.at))) break;
  }
  s.report = {
    start,
    until,
    plan,
    stop,
    next,
    custom,
    delta: Object.fromEntries(Object.keys(fields).map((k) => [k, s[k] - before[k]])),
    events: s.book.filter((e) => e.day >= start && !before.book.includes(e)).slice(0, 10),
  };
  return true;
}
