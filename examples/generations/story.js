// Dates are civil days, independent of the browser's timezone and daylight saving.
const epoch = 86400000;
export const birthday = (age) => Date.UTC(2007 + age, 8, 14) / epoch;
export function date(day) {
  const d = new Date(day * epoch),
    y = d.getUTCFullYear(),
    m = d.getUTCMonth() + 1,
    n = d.getUTCDate();
  return { y, m, n, md: m * 100 + n, wd: (d.getUTCDay() + 6) % 7, age: y - 2007 - Number(m * 100 + n < 914) };
}
export function stamp(day) {
  const { y, m, n } = date(day);
  return y + '年' + m + '月' + n + '日';
}
export const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
export function change(s, effect) {
  for (const [key, value] of Object.entries(effect))
    s[key] =
      typeof value === 'number' && key !== 'money'
        ? clamp(s[key] + value)
        : key === 'money'
          ? s.money + value
          : value;
}
export function stage(s) {
  if (s.dead) return '一生回望';
  if (s.age < 12) return '童年';
  if (s.age < 18) return '中学';
  if (s.college) return '大学';
  if (s.retired || s.age >= 65) return '晚年';
  if (s.age >= 40) return '中年';
  return s.child || s.married ? '成家' : '初入社会';
}
export function role(s) {
  if (s.dead) return '往事';
  if (s.age < 12) return '小学生';
  if (s.age < 18) return '中学生';
  if (s.college) return '大学' + (['一年级', '二年级', '三年级', '四年级'][s.age - s.enrolled] || '补修');
  if (s.retired) return '退休生活';
  if (s.business) return '小店店主';
  if (!s.job) return '自由接活';
  if (s.promoted) return '项目主管';
  return s.degree ? '设计师' : '面包师';
}
export function record(s, text, major = false) {
  const a = major ? s.book : s.diary;
  a.unshift({ day: s.day, text });
  if (a.length > (major ? 240 : 40)) a.pop();
}
export function fresh(age = 19, seed = Math.floor(Math.random() * 1000000)) {
  const s = {
    version: 1,
    seed,
    day: birthday(age),
    age,
    hour: 8,
    energy: 92,
    money: age < 12 ? 60 : age < 18 ? 260 : 823,
    health: 85,
    study: 52,
    reviewed: 0,
    work: 36,
    friend: 52,
    family: 72,
    love: 0,
    fun: 22,
    care: 55,
    misses: 0,
    passed: age === 19 ? 2 : 0,
    enrolled: 18,
    college: age >= 18,
    degree: false,
    job: false,
    retired: false,
    business: false,
    partner: false,
    mom: true,
    dad: true,
    married: false,
    child: 0,
    dead: false,
    ill: 0,
    done: [],
    habits: {},
    book: [],
    diary: [],
    seen: {},
    pending: null,
    weeks: 0,
    team: 0,
    paper: 0,
    meeting: false,
    extension: false,
    failed: 0,
    wages: 0,
    location: '家',
    endAge: 82 + (seed % 10),
    lastPay: 0,
    generation: 1,
    lineage: [],
  };
  record(s, '妈妈把我出生那天戴的小手环，夹进了家庭相册。', true);
  s.book[0].day = birthday(0);
  if (s.college)
    record(s, age === 18 ? '第一天搬进宿舍，阿禾帮我铺好了床。' : '大二开学，阿禾在图书馆给我留了座。', true);
  else record(s, '开学了，和阿禾约好放学一起走。', true);
  return s;
}

export function nextGeneration(prev, startAge = 18) {
  const prevGen = prev.generation || 1;
  const nextSeed = (Math.imul(prev.seed + prevGen * 7919, 1664525) + 1013904223) >>> 0;
  const next = fresh(startAge, nextSeed % 1000000);
  const heir = prev.heir || (prev.child ? '孩子' : prev.partner ? '伴侣' : '阿禾');
  const familyKept = heir !== '小镇图书馆';
  const inherited = familyKept && prev.money > 0 ? Math.min(20000, Math.round(prev.money * 0.6)) : 0;
  next.money += inherited;
  next.generation = prevGen + 1;
  next.lineage = [
    ...(prev.lineage || []),
    {
      generation: prevGen,
      age: prev.age,
      role: prev.business ? '小店店主' : prev.promoted ? '项目主管' : prev.degree ? '设计师' : prev.job ? '面包师' : '自由接活',
      heir,
      money: prev.money,
      diedYear: date(prev.day).y,
    },
  ];
  record(
    next,
    '第 ' +
      next.generation +
      ' 代接过了相册' +
      (inherited > 0 ? '与 ¥' + inherited + ' 家产' : '') +
      '，在小镇开始新的人生。',
    true,
  );
  return next;
}
export function nextStage(s) {
  if (s.age < 12) return [12, '上中学'];
  if (s.age < 18) return [18, '毕业选路'];
  if (s.college) return [Math.max(s.age + 1, s.enrolled + 4), '毕业审核'];
  if (s.age < 30) return [30, '三十岁'];
  if (s.age < 40) return [40, '四十岁'];
  if (!s.retired && s.age < 60) return [60, '退休选择'];
  if (!s.retired && s.age < 65) return [65, '退休宴'];
  return [101, '生命终点'];
}
function applyChoice(s, id, i) {
  switch (id) {
    case 'school':
      if (i === 0) s.study = 80;
      else s.fun = 75;
      break;
    case 'future':
    case 'return':
      if (!i) {
        s.college = true;
        s.enrolled = s.age;
        s.passed = 0;
        s.job = false;
        s.business = false;
        s.promoted = false;
        s.study = Math.max(48, s.study);
        s.money += 800;
      } else if (id === 'future') {
        s.job = i === 1;
        s.freelance = i === 2;
        s.money += 1500;
      }
      break;
    case 'degree':
      if (!i) {
        s.passed = Math.min(7, s.passed + 1);
        s.study = 65;
      } else {
        s.college = false;
        s.job = true;
      }
      break;
    case 'career':
      s.freelance = i === 2;
      s.job = !i;
      s.business = i === 1;
      if (i === 1) s.money -= 2500;
      break;
    case 'date':
      s.partner = !i;
      s.love = !i ? 60 : 0;
      break;
    case 'away':
      if (i === 0) change(s, { love: 12, money: -500 });
      if (i === 1) change(s, { love: -12, study: 12 });
      if (i === 2) s.partner = false;
      break;
    case 'wedding':
      s.married = !i;
      if (i === 2) s.partner = false;
      break;
    case 'baby':
      if (!i) {
        s.child = s.age;
        s.money -= 1200;
      }
      break;
    case 'split':
      if (i) {
        s.married = false;
        s.partner = false;
        s.love = 0;
      } else change(s, { love: 38, work: -12 });
      break;
    case 'layoff':
      s.freelance = !!i;
      s.job = !i;
      s.promoted = false;
      s.work = i ? 32 : 55;
      break;
    case 'shop':
      if (!i) {
        s.freelance = false;
        s.money -= 3000;
        s.job = false;
        s.business = true;
        s.promoted = false;
        s.work = 55;
      } else if (s.job && s.work >= 60) s.promoted = true;
      break;
    case 'parent':
      if (!i) change(s, { family: 20, work: -14 });
      else change(s, { family: -12, work: 10 });
      break;
    case 'dad':
      s.dad = false;
      if (!i) {
        s.location = '老家';
        s.family = clamp(s.family + 10);
      }
      break;
    case 'mom':
      s.mom = false;
      if (!i) {
        s.location = '老家';
        s.fun = clamp(s.fun + 12);
      }
      break;
    case 'ill':
      if (!i) change(s, { health: 22, money: -600, work: -10 });
      else change(s, { health: -8 });
      break;
    case 'retire':
    case 'late':
      if (!i) {
        s.retired = true;
        s.job = false;
        s.business = false;
        s.promoted = false;
      }
      break;
    case 'will':
      s.heir = i ? '小镇图书馆' : s.child ? '孩子' : s.partner ? '伴侣' : '阿禾';
      break;
  }
  if (!s.partner) s.love = 0;
}
// The choice itself is persisted as plain data. A pause cannot consume a second decision.
export function choose(s, i) {
  const p = s.pending;
  if (!p || !Number.isInteger(i) || !p.answers[i]) return false;
  applyChoice(s, p.id, i);
  s.seen[p.id] = true;
  s.pending = null;
  record(s, p.title + ' · ' + p.answers[i], true);
  checkStory(s);
  return true;
}
export function checkStory(s) {
  if (s.pending || s.dead) return;
  const { age: a, seen: v } = s;
  function ask(id, title, body, ...answers) {
    s.pending = { id, title, body, answers };
  }
  if (a >= s.endAge - Math.floor((100 - s.health) / 15)) {
    s.dead = true;
    if (s.child)
      record(
        s,
        s.care >= 50 ? '孩子把这些年一起读过的书放回了老书架。' : '孩子收到消息才匆匆赶回镇上。',
        true,
      );
    if (s.partner) record(s, '林夏把露台的另一把椅子留在了原地。', true);
    if (s.friend >= 50) record(s, '阿禾带来一张旧照片，背后写着「老地方等你」。', true);
    record(
      s,
      '在小镇走完了 ' +
        a +
        ' 年。' +
        (s.heir || '阿禾') +
        '接过了相册。' +
        (s.money > 0 ? '留下了 ¥' + s.money + '。' : '最后一页是花桥的照片。'),
      true,
    );
    return;
  }
  if (a === 12 && !v.school)
    return ask(
      'school',
      '换上新校服',
      '同桌要去竞赛班，阿禾却想和你办一份手写校报。周三下午只能去一个地方。',
      '和同桌准备竞赛',
      '跟阿禾一起办报',
    );
  if (a === 18 && !v.future && !s.college)
    return ask(
      'future',
      '毕业后的第一站',
      '录取通知书到了。面包房也留着一个学徒的位置。',
      '去大学报到',
      '留在镇上当学徒',
      '先靠零工生活',
    );
  if (s.college && a >= s.enrolled + 4 && s.day === birthday(a) && !v['review' + a]) {
    v['review' + a] = true;
    if (s.passed < 8)
      return ask(
        'degree',
        '没能和同学一起毕业',
        '修满了 ' + s.passed + ' / 8 学期。可以留校补修，也可以带着作品集去面试。',
        '延毕一年，先补一门',
        '肄业，到工坊上班',
      );
    s.degree = true;
    s.college = false;
    record(s, '拿到毕业证，阿禾在礼堂外等我合影。', true);
    return ask(
      'career',
      '毕业照拍完了',
      '设计所给了你一份合同，河边也有一间小铺正在转租。',
      '去设计所上班',
      '拿出 ¥2500 开店',
      '做自由职业者',
    );
  }
  if (a === 19 && !v.date && s.day >= birthday(19) + 10)
    return ask(
      'date',
      '电影散场后',
      '林夏没去赶末班车。走到第二座桥时，才问你愿不愿意牵手。',
      '牵住林夏的手',
      '说好继续做朋友',
    );
  if (a >= 20 && s.partner && !v.away)
    return ask(
      'away',
      '隔着八小时时差',
      '林夏拿到了交换名额，明年才回来。',
      '花 ¥500 去探望',
      '留在镇上，约好每周通话',
      '在车站告别，结束恋爱',
    );
  if (a >= 26 && s.partner && !v.wedding)
    return ask(
      'wedding',
      '两把钥匙',
      '租约到期了，林夏在看一套有露台的房子。',
      '登记结婚，一起搬家',
      '继续恋爱，不结婚',
      '分开生活，各自重新开始',
    );
  if (a >= 29 && s.partner && !v.baby)
    return ask(
      'baby',
      '露台旁的小房间',
      '一起养育一个孩子，还是把房间留给彼此的爱好？',
      '迎接孩子，添置用品 ¥1200',
      '把小房间改成画室',
    );
  if (s.partner && a >= 32 && s.love < 35 && !v.split)
    return ask(
      'split',
      '餐桌上的两只冷碗',
      '林夏说，已经记不清上次一起吃饭是哪天了。',
      '减少工作，试着修复关系',
      s.married ? '离婚，各自生活' : '结束这段关系',
    );
  if (s.job && a >= 34 && a < 40 && !v.layoff)
    return ask(
      'layoff',
      '部门解散了',
      '新团队愿意从头带你。也可以离开公司，自己找客户。',
      '转岗，从新人重新做起',
      '离职，靠零工过渡',
    );
  if (a >= 37 && !s.business && !v.shop && !s.college && !s.retired)
    return ask(
      'shop',
      '空出来的临街铺面',
      '街角的铺子空了。你可以接手，也可以继续眼下的工作。',
      '投入 ¥3000，自己开店',
      '留下来争取升职',
    );
  if (a === 40 && !s.degree && !s.college && !v.return)
    return ask(
      'return',
      '四十岁的入学信',
      '夜校接受你的申请，脱产读完需要四年。',
      '放下工作，重回大学',
      '继续现在的生活',
    );
  if (a >= 45 && !v.parent)
    return ask(
      'parent',
      '妈妈打来三通电话',
      '爸爸在医院等检查，你正要去做一场重要汇报。',
      '请假去陪爸爸',
      '请阿禾帮忙，先做汇报',
    );
  if (a >= 51 + (s.seed % 4) && s.dad)
    return ask(
      'dad',
      '爸爸的最后一程',
      '电话那头，妈妈说爸爸快撑不住了。',
      '赶最后一班车回家告别',
      '在电话里陪他到最后',
    );
  if (a >= 55 && !v.ill)
    return ask(
      'ill',
      '体检报告',
      '医生建议住院观察，手头的工作还差最后一周。',
      '住院休养 ¥600',
      '先忙完这一周',
    );
  if (a >= 60 && !v.retire && !s.college)
    return ask(
      'retire',
      '最后一次打卡？',
      '每天早上醒来，你想把时间留在哪里？',
      '退休，领养老金',
      '再干五年',
    );
  if (a >= 65 && !s.retired && !v.late && !s.college)
    return ask('late', '老同事的退休宴', '大家为你留了靠窗的位置。', '退休，接过纪念册', '继续做喜欢的工作');
  if (a >= 62 + (s.seed % 4) && s.mom)
    return ask(
      'mom',
      '最后一段语音',
      '妈妈走了。旧手机里，那句「今晚回家吃饭吗」还在。',
      '回家整理妈妈的相册',
      '把语音留在身边',
    );
  if (a >= 75 && !v.will)
    return ask(
      'will',
      '写给后来的人',
      '想把积蓄和这些年攒下的照片交给谁？',
      s.child ? '留给孩子' : s.partner ? '留给林夏' : '留给阿禾',
      '捐给镇上的图书馆',
    );
}
