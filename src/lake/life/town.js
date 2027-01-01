import { recipe } from './settings.js';
// The street and the ledger share one clock. A job only settles after the
// walker reports arrival and, for an exchange, both parties are present.
export const systems = ['经济', '情感', '社交', '精神', '家庭', '成长', '身体', '社会'];
export const places = {
  steps: [-8.52, 2.95, '咖啡馆前'],
  door: [-9.69, -8.89, '面包店门口'],
  oven: [-9.98, -4.08, '面包橱窗'],
  till: [-9.83, -5.48, '面包店柜台'],
  order: [-8.88, -4.42, '面包店'],
  round: [-8.65, -5.36, '面包店'],
  quay: [-5.99, -2.23, '河边栏杆'],
  visit: [-7.01, -2.52, '河边栏杆'],
  shade: [-6.55, 5.17, '梧桐树下'],
  shadeVisit: [-7.72, 5.28, '梧桐树下'],
  rail: [-2.05, -8.93, '花桥'],
  portrait: [-2.1, -7.48, '花桥'],
  lookout: [-3.44, -8.66, '花桥'],
  west: [-0.42, -8.96, '花桥'],
  east: [0.89, -8.96, '花桥'],
  mill: [-6.01, -9.15, '花桥西头'],
  bench: [-9.2, -12.26, '钟楼石阶'],
  books: [-9.19, -18.36, '旧书摊'],
  print: [-8.03, -18.06, '旧书摊'],
  counter: [-8.05, -19.53, '旧书摊'],
  letter: [-9.03, -17.19, '旧书摊'],
  square: [-7.18, -23.54, '钟楼广场'],
  lane: [-8.96, -10.12, '西岸小巷'],
  stop: [-6.12, -3.76, '河边栏杆'],
  flower: [8.13, -12.64, '花车旁'],
  pier: [-6.27, -18.59, '码头路口'],
};
export const roster = {
  Marta: ['玛尔塔', '摄影师', '答应外公，今天一起吃早饭。再忙也要守约。', 'steps', 6, 84],
  Gino: ['吉诺', '退休磨坊工', '一辈子早起。想带外孙女找回旧照里的河湾。', 'quay', 2, 32],
  Leo: ['莱奥', '面包学徒', '总把第一炉烤焦。想独当一面，也想约玛尔塔看船。', 'lane', 3, 68],
  Gabriella: ['加布里埃拉', '面包店主', '舍得给学徒涨薪，前提是他能独自烤好一炉。', 'door', 54, 78],
  Arturo: ['阿图罗', '邮差', '宁愿绕路，也要把口信亲手送到。', 'pier', 13, 65],
  Bianca: ['比安卡', '明信片编辑', '只收街坊亲自拍的照片，想留住花桥的日常。', 'books', 39, 82],
};

const clamp = (n) => Math.max(0, Math.min(100, n));

const minutes = (t) => Math.min(22 * 60, 7 * 60 + Math.floor(t * 6));
export function timeOfDay(t) {
  return [Math.floor(minutes(t) / 60), minutes(t) % 60].map((n) => String(n).padStart(2, '0')).join(':');
}
export function createTown({ aid = true, settings } = {}) {
  const cfg = recipe(settings ?? { cash: 6 });
  const bread = cfg.price;
  const grant = aid ? cfg.grant : 0;
  const people = Object.fromEntries(
    Object.entries(roster).map(([id, [name, role, goal, home, cash, energy]]) => [
      id,
      { id, name, role, goal, home, cash, energy, task: null, said: null, remember: null },
    ]),
  );
  const { Marta: marta, Gino: gino, Leo: leo, Gabriella: baker, Arturo: arturo, Bianca: bianca } = people;
  const town = { people, day: 0, t: 0, aid, events: [], treasury: 240, outside: 0, serial: 0 };
  marta.cash = cfg.cash;
  marta.energy = cfg.energy;
  gino.cash = cfg.savings;
  gino.energy = cfg.ginoEnergy;
  leo.energy = cfg.leoEnergy;
  arturo.energy = cfg.courierEnergy;
  bianca.cash = cfg.budget;
  const list = Object.values(people);
  const note = (system, actors, text, before, after, cause = null) => {
    const id = ++town.serial;
    const e = {
      id,
      day: town.day,
      time: timeOfDay(town.t),
      system,
      who: actors.map((p) => p.id),
      text,
      before,
      after,
      cause,
    };
    town.events.push(e);
    if (town.events.length > 300) town.events.shift();
    return id;
  };
  function pay(from, to, n, text, cause) {
    if (from.cash < n) return false;
    const before = from.cash;
    from.cash -= n;
    to.cash += n;
    return note(
      '经济',
      [from, to],
      text,
      from.name + ' ' + before + ' 元',
      from.name + ' ' + from.cash + ' 元 · ' + to.name + ' +' + n,
      cause,
    );
  }
  function energy(p, delta, text, cause) {
    const was = Math.round(p.energy);
    p.energy = clamp(p.energy + delta);
    return note('身体', [p], text, '体力 ' + was, '体力 ' + Math.round(p.energy), cause);
  }
  function say(p, line, seconds = 3.5) {
    p.said = { line, start: town.t, end: town.t + seconds };
  }
  function send(p, place, label, why, seconds = 2, face = null) {
    p.task = { place, label, why, seconds, face, age: 0, arrived: false };
  }
  function home(p) {
    send(p, p.home, '收工回去', p.energy < 30 ? '走累了，早点回去歇脚。' : '忙完了，回去休息。', 2);
    p.off = true;
  }
  function shop(p, reason) {
    send(p, p === marta ? 'order' : 'round', '买热面包', reason, 1.7, baker.id);
  }
  function bring() {
    send(
      marta,
      gino.task.place === 'shade' ? 'shadeVisit' : 'visit',
      '给外公送早餐',
      '趁面包还是热的，赶快送过去。',
      1.35,
      gino.id,
    );
  }
  function finishVisit() {
    if (marta.invited) {
      send(marta, settings ? 'west' : 'lookout', '去赴约', '答应了莱奥，陪他去花桥看船。', 0.5, leo.id);
    } else if (marta.lead && !marta.shot) {
      send(marta, 'portrait', '拍一张明信片', '邮差捎来口信，比安卡出 ' + cfg.fee + ' 元收一张花桥照。', 4.4, gino.id);
    } else if (!marta.lead && !marta.shot && town.t < 38 && marta.delivered && gino.task.place === 'quay') {
      send(marta, gino.tired ? 'shadeVisit' : 'visit', '陪外公看船', '外公总说，湖上每天的船都不一样。', 4, gino.id);
    } else if (!marta.shot) {
      send(marta, 'portrait', '练习构图', '没有委托，也想留一张花桥的照片。', 4);
    } else home(marta);
  }
  function reflect(p, reason, plan, cause) {
    p.remember = plan;
    return note('精神', [p], reason, '原打算' + p.task.label, plan, cause);
  }
  function morning() {
    town.day++;
    town.t = 0;
    town.closedAt = null;
    town.stock = 0;
    town.baked = false;
    town.sales = 0;
    town.shopOpen = false;
    for (const p of list) {
      p.off = false;
      p.said = null;
      p.done = false;
      p.grant = null;
      if (town.day > 1) p.energy = clamp(p.energy + (p === gino ? 17 : 48));
      if (grant && p.cash < 10 && town.treasury >= grant) {
        town.treasury -= grant;
        p.cash += grant;
        p.grant = note(
          '社会',
          [p],
          p.name + '领到早市补贴',
          '余额 ' + (p.cash - grant),
          '余额 ' + p.cash + ' 元 · 镇库 −' + grant,
        );
      }
    }
    Object.assign(marta, {
      carrying: false,
      lead: null,
      shot: false,
      delivered: false,
      invited: false,
      checkIn: false,
      paid: null,
      handed: false,
    });
    Object.assign(gino, { fed: false, tired: false, rested: false });
    Object.assign(leo, { asked: false, trained: false, worked: false, change: null });
    Object.assign(arturo, { heard: null, passed: false });
    Object.assign(bianca, { commission: null, selling: false });
    send(gino, 'quay', '等外孙女', '约好在栏杆边吃早饭，顺便看看船。', 1.5);
    send(baker, 'oven', '开炉烤面包', '先烤两份，今天的收入要够发薪。', settings ? cfg.bake : 2.6);
    baker.task.baking = true;
    send(
      leo,
      'till',
      leo.skill >= 2 ? '独自看店' : '跟店主学烘焙',
      leo.skill >= 2 ? '已经出师，今天能领师傅的工钱。' : leo.skill ? '再练一炉就能独立当班。' : '先从学会生火开始。',
      4,
      baker.id,
    );
    send(bianca, 'books', '整理明信片', '想收一张花桥的新照片，托邮差捎个信。', 1);
    send(arturo, 'letter', '去书摊取件', '先问问编辑有没有要带的话。', 1.5, bianca.id);
    if ((marta.late || cfg.family + cfg.duty >= 140) && marta.cash >= bread) {
      const why = marta.late ? '上回外公等累了，今天先告诉他我到了。' : '惦记外公，想先让他安心。';
      if (!marta.late)
        note(
          '家庭',
          [marta, gino],
          '玛尔塔先去看望外公',
          '亲密度 ' + cfg.family + ' · 责任感 ' + cfg.duty,
          '先报平安再买面包',
        );
      send(marta, 'visit', '先去报个平安', why, 1.8, gino.id);
      marta.checkIn = true;
    } else if (marta.cash >= bread)
      shop(marta, marta.grant ? '刚领了 ' + grant + ' 元，够给外公买个面包了。' : '手头的钱够买一份热面包。');
    else {
      send(marta, 'order', '买面包', '答应了外公一起吃早饭。');
      marta.plan = reflect(marta, '钱不够，玛尔塔改道去挣工钱', '先去书摊修照片', marta.lastMiss);
      send(marta, 'print', '帮忙修照片', '面包要 ' + bread + ' 元，我得先挣一笔。', 5, bianca.id);
    }
  }

  function serve(p, near) {
    if (!town.shopOpen || town.stock < 1 || !near(p, baker, 2.05)) {
      if (p.task.age > 14) {
        reflect(p, '没等到出炉，决定先离开', '不再等面包');
        if (p === marta) finishVisit();
        else home(p);
      }
      return;
    }
    const sale = pay(p, baker, bread, p.name + '买下热面包', p.paid || p.grant || town.batch);
    if (!sale) {
      reflect(p, p.name + '没买成面包', '只有 ' + p.cash + ' 元，面包要 ' + bread + ' 元');

      home(p);
      return;
    }
    const tax = Math.round((bread * cfg.tax) / 100);
    if (tax) {
      baker.cash -= tax;
      town.treasury += tax;
      note('社会', [baker], '面包店缴纳销售税', '税率 ' + cfg.tax + '%', '镇库 +' + tax + ' 元', sale);
    }
    town.stock--;
    town.sales++;
    if (p === arturo) {
      energy(arturo, 28, '阿图罗吃了面包，继续送件', sale);
      say(arturo, '刚好，下一趟得走到河对面。');
      send(arturo, 'flower', '送信到花店', '吃饱了，能再走一趟花桥。', 4);
      return;
    }
    marta.carrying = true;
    marta.purchase = sale;
    say(marta, '留一个软的，外公牙口不好。');
    send(marta, 'order', '接过面包', '花了 ' + bread + ' 元。拿好就去找外公。', 3.2, leo.id);
  }
  function photographer(near) {
    const t = marta.task;
    if (
      marta.carrying &&
      ['visit', 'shadeVisit'].includes(t.place) &&
      (gino.task.place === 'shade') !== (t.place === 'shadeVisit')
    ) {
      bring();
      return;
    }
    if (!t.arrived || t.age < t.seconds) return;
    switch (t.place) {
      case 'print':
        if (!near(marta, bianca, 1.9)) {
          if (t.age > 12) home(marta);
          return;
        }
        if (marta.shot) {
          if (marta.lead) {
            const fee = pay(bianca, marta, cfg.fee, '比安卡收下花桥照片，付了稿费', marta.shot);
            if (fee) {
              say(bianca, '这张好，我要把它印成明信片。');
              bianca.display = fee;
              bianca.issue = town.day;
            } else {
              say(bianca, '这期预算用完了。');
              reflect(marta, '稿费没着落', '明早先接零工', marta.shot);
            }
          }
          send(marta, 'print', '选下期封面', '和比安卡再看一遍照片。', 3, bianca.id);
          marta.handed = true;
        } else {
          marta.paid = pay(bianca, marta, 12, '修好旧照片，玛尔塔领到工钱', marta.plan);
          if (marta.paid && marta.cash < bread) {
            reflect(marta, '领过工钱仍买不起面包', '先回去攒钱', marta.paid);
            home(marta);
          } else if (marta.paid) {
            say(marta, '够买面包了！');
            shop(marta, '领到工钱了，外公还在等我。');
          } else {
            reflect(marta, '没有接到修片工作', '明天再来', marta.plan);
            finishVisit();
          }
        }
        break;
      case 'order':
        if (!marta.carrying) serve(marta, near);
        else bring();
        break;
      case 'visit':
      case 'shadeVisit':
        if (marta.checkIn) {
          if (near(marta, gino, 1.85)) {
            say(marta, '外公，我已经到了，去买个面包就回来。');
            reflect(
              marta,
              marta.late ? '记得上次扑了空，先来见外公' : '先让外公安心',
              '见过面再去买早餐',
              marta.lastMiss,
            );
          }
          marta.checkIn = false;
          shop(marta, '外公在等，买个热面包就回来。');
        } else if (marta.carrying) {
          if (!near(marta, gino, 1.86)) {
            if (t.age > 12) home(marta);
            return;
          }
          marta.carrying = false;
          marta.delivered = true;
          marta.late = gino.tired;
          marta.care = note(
            '家庭',
            [marta, gino],
            '玛尔塔把早餐交给了外公',
            '外公空着肚子',
            gino.tired ? '在树下补上了早餐' : '赶上了早饭',
            marta.purchase,
          );
          say(gino, gino.tired ? '跑这么远，先陪我歇会儿吧。' : '还热着呢！走，带你去看船。');
          gino.fed = energy(gino, 36, '吉诺吃完面包，有力气走动了', marta.care);
          send(gino, t.place === 'visit' ? 'quay' : 'shade', '和外孙女吃早餐', '她记得我喜欢软面包。', 4, marta.id);
          send(marta, t.place, '陪外公吃早餐', '陪他吃完再走。', 4, gino.id);
        } else finishVisit();
        break;
      case 'west':
      case 'lookout':
        if (t.together) {
          send(leo, 'mill', '给玛尔塔让出机位', '从桥头看船，不挡她拍照。', 6);
          finishVisit();
          return;
        }
        if (!near(marta, leo, 2.35) && t.age < 15) return;
        if (near(marta, leo, 2.35)) {
          const old = leo.affection;
          leo.affection = clamp(old + 9);
          note(
            '情感',
            [marta, leo],
            '两个人如约在花桥碰面',
            '莱奥的好感 ' + old,
            '莱奥的好感 ' + leo.affection,
            marta.invited,
          );
          say(leo, '看，那条船又回来了。');
          send(leo, settings ? 'east' : 'portrait', '一起看船', '慢一点，船就要经过花桥了。', 12, marta.id);
          send(marta, settings ? 'west' : 'lookout', '一起看船', '先陪莱奥看一会儿船，再拍照。', 7, leo.id);
          marta.task.together = leo.task.together = true;
          marta.invited = false;
          return;
        }
        note('情感', [marta, leo], '花桥上没能碰面', '等了很久', '先走一步', marta.invited);
        marta.invited = false;
        finishVisit();
        break;
      case 'portrait':
        marta.shot = note(
          '成长',
          [marta],
          marta.lead ? '玛尔塔拍好约稿照片' : '玛尔塔练习拍摄花桥',
          '作品 ' + marta.photos,
          '作品 ' + ++marta.photos,
          marta.lead,
        );
        if (marta.lead) send(marta, 'print', '去交照片', '把花桥的照片亲手交给编辑。', 2, bianca.id);
        else home(marta);
        break;
    }
  }

  function grandfather(near) {
    const t = gino.task;
    if (!t.arrived) return;
    if (t.place === 'counter') {
      if (t.age >= 2 && near(gino, bianca, 2)) {
        const paid = pay(gino, bianca, 10, '吉诺买下外孙女拍的明信片', t.offer);
        if (paid) {
          gino.collected = t.offer;
          gino.issue = t.issue;
          const old = gino.album++;
          note(
            '家庭',
            [gino, marta],
            '吉诺把外孙女的作品收进相册',
            '收藏 ' + old + ' 张',
            '收藏 ' + gino.album + ' 张',
            paid,
          );
          say(gino, '这一张，给我留着吧。');
        }
        home(gino);
      } else if (t.age > 8) home(gino);
      return;
    }
    if (!gino.fed && t.place === 'quay' && gino.energy <= 10 + cfg.hunger / 5) {
      gino.tired = true;
      marta.lastMiss = note(
        '身体',
        [gino],
        '吉诺站累了，离开约好的地方',
        '体力 ' + Math.round(gino.energy),
        '去梧桐树下歇脚',
      );
      say(gino, '腿有些酸，还是去树下等吧。');
      send(gino, 'shade', '去树下歇脚', '站得太久了，得找片阴凉。', 5);
    } else if (gino.fed && t.age >= t.seconds) {
      if (
        t.place === 'quay' &&
        !gino.tired &&
        gino.energy >= 32 &&
        gino.cash >= 10 &&
        bianca.display &&
        bianca.display !== gino.collected
      ) {
        send(gino, 'counter', '买一张明信片', '攒够十元了，去书摊看看外孙女拍的照片。', 2, bianca.id);
        gino.task.offer = bianca.display;
        gino.task.issue = bianca.issue;
      } else if (t.place === 'quay' && !gino.tired && gino.energy >= 32)
        send(gino, 'rail', '去花桥看船', '吃过早饭，想给外孙女指指旧航线。', 18);
      else if (t.place === 'shade' && !gino.rested) {
        gino.rested = energy(gino, 18, '吉诺歇够了，准备回家', gino.fed);
        send(gino, 'shade', '在树下乘凉', '晚了些，今天不赶船了。', 9);
      } else home(gino);
    } else if (!gino.fed && town.t > 68) home(gino);
  }
  function bakery(near) {
    if (!baker.off && baker.task.arrived && baker.task.age >= baker.task.seconds) {
      if (!town.baked) {
        town.baked = true;
        town.shopOpen = true;
        town.stock = 2;
        town.batch = note('经济', [baker], '面包店开门，两份热面包出炉', '未开门', '在售 2 份');
        say(baker, '第一炉好了，趁热吃。');
        send(baker, 'oven', '照看面包店', '卖完这一炉就收摊。', 0.2, marta.id);
      } else if ((town.stock === 0 && leo.worked) || town.t > 76) {
        town.shopOpen = false;
        note('经济', [baker], '面包店收摊，今日卖出 ' + town.sales + ' 份', '营业中', '已收摊');
        home(baker);
      }
    }
    if (leo.off || !leo.task.arrived) return;
    if (leo.task.place === 'bench') {
      if (leo.task.age >= 8) {
        energy(leo, 25, '在石阶歇脚，莱奥缓过劲来', leo.worked);
        if (leo.change && cfg.optimism >= 35) send(leo, 'mill', '一个人去看船', leo.remember, 7);
        else home(leo);
      }
      return;
    }
    if (leo.task.place === 'east' || leo.task.place === 'portrait' || leo.task.place === 'mill') {
      if (leo.task.age >= leo.task.seconds) home(leo);
      return;
    }
    if (!leo.trained && town.shopOpen && near(leo, baker, 2) && leo.task.age >= leo.task.seconds) {
      leo.trained = true;
      if (leo.skill < 2) {
        const old = leo.skill++;
        leo.training = note(
          '成长',
          [leo, baker],
          '莱奥学会控制炉温',
          '烘焙 ' + old,
          '烘焙 ' + leo.skill + (leo.skill >= 2 ? ' · 可独立当班' : ' · 继续跟班'),
          town.batch,
        );
        if (leo.skill >= 2) {
          leo.role = '面包师';
          send(leo, 'till', '独自看店', '学会了火候，能接下独立班次。', 2, marta.id);
          if (!leo.asked && !marta.carrying) say(leo, '这次没烤焦！我来看店吧。');
        }
      }
    }
    if (
      !leo.asked &&
      marta.carrying &&
      marta.task.place === 'order' &&
      marta.task.age >= 1.1 &&
      near(leo, marta, 1.92)
    ) {
      leo.asked = true;
      const reasons = [];
      if (marta.cash < 8) reasons.push('余钱不足 8 元');
      if (marta.affection < 48) reasons.push('好感低于 48');
      if (marta.late) reasons.push('上次让外公等久了');
      if (town.t >= 22) reasons.push('已到 09:12');
      const yes = reasons.length === 0;
      const answer = note(
        '情感',
        [leo, marta],
        '莱奥约玛尔塔去花桥看船',
        '发出邀请',
        yes ? '答应饭后见' : '婉拒，先照顾外公',
        marta.purchase,
      );
      const event = town.events.at(-1);
      event.reason =
        '余钱 ' +
        marta.cash +
        ' 元 · 好感 ' +
        marta.affection +
        '。' +
        (yes ? '钱和好感都够，时间也来得及。' : reasons.join('，') + '。');
      if (yes) marta.invited = answer;
      else {
        marta.affection = clamp(marta.affection + 3);
        leo.change = reflect(
          leo,
          '听到婉拒，莱奥不再追问',
          cfg.optimism >= 35 ? '收工后独自去河边' : '心情低落，收工后回家',
          answer,
        );
      }
      say(leo, yes ? '那就说好了，花桥见！' : '不急，改天再一起看船。');
      marta.task.why = yes ? '答应了莱奥，饭后一起看船。' : event.reason;
    }
    if (!leo.worked && leo.trained && town.sales && leo.task.age >= 2 && near(leo, baker, 2)) {
      leo.worked = pay(
        baker,
        leo,
        leo.skill >= 2 ? cfg.wage : Math.ceil(cfg.wage / 2),
        '店主付给莱奥当班工钱',
        leo.training || town.batch,
      );
      if (!leo.worked) {
        reflect(leo, '店里现金不足，今天没领到工钱', '先回家');
        home(leo);
        return;
      }
      energy(leo, -24, '站完一班，莱奥得歇一会儿', leo.worked);
    }
    if ((leo.worked && leo.asked && !marta.carrying) || town.t > 66) {
      if (marta.invited) send(leo, settings ? 'east' : 'portrait', '等玛尔塔', '说好了吃过早饭再见。', 22, marta.id);
      else if (leo.change && cfg.optimism < 35) home(leo);
      else if (leo.energy < 50) send(leo, 'bench', '去石阶休息', '站了一上午，腿都酸了。', 8);
      else send(leo, 'mill', '一个人去看船', leo.remember || '下班沿着河走走。', 7);
    }
  }
  function post(near) {
    if (
      !bianca.off &&
      bianca.task.arrived &&
      bianca.task.place === 'books' &&
      !bianca.commission &&
      bianca.cash >= cfg.fee
    ) {
      bianca.commission = note('社交', [bianca], '比安卡要收一张花桥近照', '编辑的想法', '待托人捎信');
    }
    if (!arturo.off && arturo.task.arrived && arturo.task.age >= arturo.task.seconds) {
      switch (arturo.task.place) {
        case 'letter':
          if (bianca.commission && near(arturo, bianca, 2)) {
            arturo.heard = note(
              '社交',
              [arturo, bianca],
              '比安卡托阿图罗给玛尔塔捎信',
              '还不知道',
              '亲耳听到约稿',
              bianca.commission,
            );
            say(bianca, '见到玛尔塔，请她帮我拍张花桥。');
            send(arturo, 'stop', '捎口信给玛尔塔', '比安卡托我带个话，去河边找她。', 3);
          } else if (arturo.task.age > 6) shop(arturo, '今天没信，先去买早饭。');
          break;
        case 'stop':
          if (arturo.passed || arturo.task.age > 24)
            shop(arturo, arturo.passed ? '送完口信，买份面包当午饭。' : '等了好一阵，先去吃点东西。');
          break;
        case 'round':
          serve(arturo, near);
          break;
        case 'flower':
          town.outside -= cfg.postage;
          arturo.cash += cfg.postage;
          note(
            '经济',
            [arturo],
            '阿图罗送信到花店，收到跑腿费',
            '余额 ' + (arturo.cash - cfg.postage),
            '余额 ' + arturo.cash + ' 元',
          );
          home(arturo);
          break;
      }
    }
    if (arturo.heard && !arturo.passed && !arturo.off && !marta.off && !marta.shot && near(arturo, marta, 2.57)) {
      arturo.passed = true;
      const trust = marta.trust;
      marta.trust = clamp(trust + 4);
      const news = note(
        '社交',
        [arturo, marta],
        '阿图罗当面转达花桥约稿',
        '对邮差的信任 ' + trust,
        '信任 ' + marta.trust,
        arturo.heard,
      );
      if (marta.trust >= 50) marta.lead = news;
      else reflect(marta, '没听过这个说法，先不接单', '去花桥自己练习', news);
      say(arturo, '比安卡想收张花桥照，稿费 ' + cfg.fee + ' 元！');
    }
    if (!bianca.off && !bianca.selling && town.t > 54 && marta.off) {
      send(bianca, 'square', '把明信片送去钟楼', '带着今天选好的照片去摆摊。', 4);
      bianca.selling = true;
    }
  }
  function step(dt, { arrived, near, busy = () => false }) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    town.t += dt;
    for (const p of list) {
      if (p.done || busy(p)) continue;
      const t = p.task;
      t.arrived = arrived(p);
      if (t.arrived) t.age += dt;
      else t.age = 0;
      const waiting = p === gino && !gino.fed && t.place === 'quay';
      if (!p.off) p.energy = clamp(p.energy - dt * (!t.arrived ? 0.33 : waiting ? 0.62 : 0.045));
      if (p.off && t.arrived && t.age >= t.seconds) {
        p.done = true;
        t.label = '收工歇脚';
        t.why = '今天的事办完了。';
      }
    }
    if (!busy(bianca) && !busy(arturo)) post(near);
    if (!busy(baker) && !busy(leo)) bakery(near);
    if (!gino.off && !busy(gino)) grandfather(near);
    if (!marta.off && !busy(marta)) {
      if (marta.handed && marta.task.age >= marta.task.seconds) home(marta);
      else photographer(near);
    }
    if (
      !busy(bianca) &&
      bianca.selling &&
      bianca.task.arrived &&
      bianca.task.age >= bianca.task.seconds &&
      !bianca.off
    ) {
      town.outside -= 27;
      bianca.cash += 27;
      note('经济', [bianca], '比安卡在广场卖出一批明信片', '余额 ' + (bianca.cash - 27), '余额 ' + bianca.cash + ' 元');
      home(bianca);
    }
    if (town.t > 125) {
      town.shopOpen = false;
      for (const p of list) if (!p.off) home(p);
    }
    if (list.every((p) => p.done)) {
      town.closedAt ??= town.t;
      if (town.t - town.closedAt >= 4) morning();
    }
  }
  Object.assign(marta, { photos: 0, trust: cfg.trust, affection: cfg.affection });
  gino.album = 0;
  Object.assign(leo, { skill: cfg.skill, affection: 46 });
  if (leo.skill >= 2) leo.role = '面包师';
  morning();
  return { state: town, step };
}
