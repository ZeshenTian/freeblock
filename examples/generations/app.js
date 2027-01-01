import {
  fresh,
  actions,
  act,
  sleep,
  run,
  choose,
  date,
  stage,
  role,
  student,
  calendar,
  nextStage,
  nextGeneration,
  destination,
  fields,
  priorities,
} from './game.js';
import { town } from './town.js';
import { resolveLang, UI, PRIORITIES_EN, FIELDS_EN, trText, fmtDate, fmtHeading, fmtSubdate } from './i18n.js';

const lang = resolveLang();
const t = UI[lang];
document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
document.title = t.docTitle;
document.body.innerHTML = '<main></main><dialog></dialog><div id="toast" role="status"></div>';

const $ = (q) => document.querySelector(q);
const dlg = $('dialog');
const key = 'freeblock.generations.v1';
let s,
  tab = 'today',
  timer,
  storage = true,
  broken = false;

try {
  const raw = localStorage.getItem(key);
  if (raw) {
    const saved = JSON.parse(raw);
    if (
      saved.version !== 1 ||
      date(saved.day).age !== saved.age ||
      !Array.isArray(saved.book) ||
      !Array.isArray(saved.done) ||
      !Array.isArray(saved.diary) ||
      !saved.seen ||
      !saved.habits ||
      !Number.isInteger(saved.day) ||
      !Number.isInteger(saved.hour) ||
      saved.age < 6 ||
      saved.age > 100 ||
      !Object.keys(fields).every((k) => Number.isFinite(saved[k])) ||
      (saved.pending && !Array.isArray(saved.pending.answers)) ||
      (saved.report &&
        (!Array.isArray(saved.report.events) ||
          !saved.report.delta ||
          !Object.hasOwn(priorities, saved.report.plan)))
    )
      throw Error();
    saved.generation ??= 1;
    saved.lineage ??= [];
    s = saved;
  }
} catch {
  broken = true;
}
s ??= fresh();

const fieldName = (k) => (lang === 'en' ? FIELDS_EN[k] : fields[k]);
const priorityName = (k) => (lang === 'en' ? PRIORITIES_EN[k] : priorities[k]);
const escape = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const b = (id, text, cls = '', disabled = false) =>
  `<button type="button" class="${cls}" data-action="${id}" ${disabled ? 'disabled' : ''}>${text}</button>`;
const clock = (n) => String(n).padStart(2, '0') + ':00';
const delta = (x) => (x > 0 ? '+' : '') + x;
const money = (x) => '¥' + x.toLocaleString(lang === 'en' ? 'en-US' : 'zh-CN');

function save() {
  if (broken) return;
  try {
    localStorage.setItem(key, JSON.stringify(s));
    storage = true;
  } catch {
    storage = false;
  }
}
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('visible'), 3500);
}
function modal(title, body) {
  dlg.innerHTML = `<header><h2>${title}</h2>${b('close', t.close, 'link')}</header>${body}`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function effects(e) {
  return Object.entries(e)
    .filter(([k, v]) => v && fields[k])
    .map(([k, v]) => `<span class="${v > 0 ? 'plus' : 'minus'}">${fieldName(k)} ${delta(v)}</span>`)
    .join(lang === 'en' ? ' · ' : '　');
}
function line(a) {
  return b(
    'view:' + a.id,
    `<time>${a.at ? clock(a.at) : t.hoursUnit(a.hours)}</time><span><strong>${escape(trText(a.title, lang))}</strong><small>${escape(trText(a.where, lang))} · ${a.at ? t.hoursUnit(a.hours) + ' · ' : ''}${a.hint ? escape(trText(a.hint, lang)) : effects(a.effect)}</small></span><i>${a.reason ? trText(a.reason, lang) : '›'}</i>`,
    'row ' + (a.reason ? 'muted' : ''),
    !!a.reason,
  );
}
function list(records) {
  return (
    records
      .map(
        (e) =>
          `<article><small>${t.ageUnit(date(e.day).age)} · ${fmtDate(date(e.day), lang)}</small>${escape(trText(e.text, lang))}</article>`,
      )
      .join('') || `<p>${t.emptyLog}</p>`
  );
}
function stats() {
  return [
    'energy',
    'health',
    student(s) ? 'study' : 'work',
    'friend',
    ...(s.dad || s.mom ? ['family'] : []),
    ...(s.partner ? ['love'] : []),
    ...(s.child ? ['care'] : []),
    'fun',
  ]
    .map((k) => `<div>${fieldName(k)} <b>${s[k]}</b><meter min="0" max="100" value="${s[k]}"></meter></div>`)
    .join('');
}
function people() {
  const rows = [
    [t.friendName, s.friend < 35 ? t.friendFar : t.friendClose, s.friend, 'friend'],
    [t.momName, s.mom ? t.momAlive(s.age + 27) : t.momGone, s.mom ? s.family : null, 'call'],
    [t.dadName, s.dad ? t.dadAlive(s.age + 29) : t.dadGone, s.dad ? s.family : null, 'home'],
  ];
  if (s.seen.date)
    rows.push([
      t.partnerName,
      s.married ? t.partnerMarried : s.partner ? t.partnerDating : t.partnerSplit,
      s.partner ? s.love : null,
      'talk',
    ]);
  if (s.child) rows.push([t.childName, t.ageUnit(s.age - s.child), s.care, 'child']);
  const available = actions(s);
  const peopleHtml = rows
    .map(([name, text, v, id]) => {
      const action = v !== null && available.find((a) => a.id === id && !a.reason);
      return `<article><strong>${name}${v === null ? '' : ' · ' + t.closeness(v)}</strong><small>${text}</small>${action ? b('view:' + id, escape(trText(action.title, lang)) + ' ›', 'link') : ''}</article>`;
    })
    .join('');
  const lineageHtml = s.lineage?.length
    ? `<h3>${t.lineageTitle}</h3>` + s.lineage.map((r) => `<article>${escape(t.lineageRow(r))}</article>`).join('')
    : '';
  return peopleHtml + lineageHtml;
}
function report() {
  const r = s.report;
  if (!r) return '';
  return `<section class="report"><small>${t.reportTag} · ${priorityName(r.plan)}</small><h2>${fmtDate(date(r.start), lang)} → ${fmtDate(date(s.day), lang)}</h2><p>${t.daysPassed(s.day - r.start)}</p><p>${effects(r.delta) || t.noDelta}</p>${r.events.length ? list(r.events.slice(0, 4)) : `<p>${t.quietDays}</p>`}${r.events.length > 4 ? b('book', t.viewFullBook, 'link') : ''}
  ${!s.pending && !s.dead ? '<div class="controls">' + b('take', t.takeToday, 'primary') + (r.until > s.day && !r.next ? b('resume', t.resumeSkip) : '') + '</div>' : ''}</section>`;
}
function today(rows) {
  const timed = rows.filter((a) => a.at),
    tasks = rows.filter(
      (a) =>
        !a.at &&
        ['paper', 'submit', 'team', 'resit', 'extend', 'makeup', 'clinic', 'homework'].includes(a.id),
    );
  const free = rows.filter((a) => !a.at && !tasks.includes(a));
  const show = (group) => group.map(line).join('');
  return `<section><h2>${t.todayPlan} <small>${t.todoCount(timed.filter((a) => !a.reason).length)}</small></h2>
  ${timed.length ? show(timed) : `<p>${t.noTimed}</p>`}
  ${tasks.length ? `<h3>${t.tasksHeading}</h3>` + show(tasks) : ''}
  <h3>${t.freeHeading}</h3>${show(free)}</section>`;
}
function decision() {
  const p = s.pending;
  return `<section class="decision"><small>${t.turningPoint} · ${fmtDate(date(s.day), lang)}</small><h2>${escape(trText(p.title, lang))}</h2><p>${escape(trText(p.body, lang))}</p>
  ${p.answers.map((a, i) => b('answer:' + i, escape(trText(a, lang)) + ' ›')).join('')}
  <small>${t.decisionHint}</small></section>`;
}
function render(top = false) {
  const d = date(s.day),
    rows = actions(s),
    notes = calendar(s);
  const status = s.dead
    ? t.lastDay
    : s.pending
      ? t.pendingStatus
      : s.hour < 12
        ? t.morning
        : s.hour < 18
          ? t.afternoon
          : t.evening;
  const heading = fmtHeading(d, lang);
  const nav = [
    ['today', s.dead ? t.tabEnd : t.tabToday],
    ['people', t.tabPeople],
    ['book', t.tabBook],
  ];
  const gen = s.generation || 1;
  const main =
    tab === 'book'
      ? `<section><h2>${t.majorEvents}</h2>${list(s.book)}<h3>${t.recentDiary}</h3>${list(s.diary)}</section>`
      : tab === 'people'
        ? `<section><h2>${t.peopleTitle}</h2>${people()}</section>`
        : s.dead
          ? `<section class="decision"><small>${t.lifeSummaryTag} · ${t.genBadge(gen)}</small><h2>${t.livedYears(s.age)}</h2><p>${escape(trText(s.book[0].text, lang))}</p>${b('nextgen', t.nextGenBtn(gen), 'primary')}${b('book', t.browseLife)}${b('new', t.anotherLife)}</section>` +
            report()
          : s.pending
            ? decision() + report()
            : report() + today(rows);
  $('main').innerHTML = `
    <header class="top"><div class="brand"><b>FreeBlock</b><span>${t.brandSub}</span></div><div class="controls">${b('lang', t.langBtn, 'link')}${b('new', t.newLife, 'link')}${!s.dead && !s.pending ? b('skip', t.fastForward, 'primary') : ''}</div></header>
    ${broken || !storage ? '<p class="warning">' + (broken ? t.brokenSave : t.saveFail) + '</p>' : ''}
    <div class="hero">${town(s, d.m, lang)}<div class="caption">
    <strong>${status} · ${t.ageUnit(s.age)} · ${t.genBadge(gen)}</strong><h1>${heading}</h1><div>${fmtSubdate(d, lang)} · <b>${clock(s.hour)}</b></div>
    <p>${trText(stage(s), lang)} / ${trText(role(s), lang)} · ${escape(trText(s.location, lang))}</p></div></div>
    <nav>${nav.map(([id, name]) => b(id, name, id === tab ? 'selected' : '')).join('')}<span>${money(s.money)}</span></nav>
    <div class="columns"><div class="body">${main}</div>
    <aside><section class="state"><div class="stats">${stats()}</div>
    ${s.dead || s.pending ? '' : b('sleep', t.sleepBtn, 'night')}</section>
    ${s.dead || s.pending ? '' : `<section class="note"><h2>${t.dontForget}</h2>` + notes.map((n) => '<p>' + escape(trText(n, lang)) + '</p>').join('') + (notes.length ? '' : `<p>${t.freeDayNote}</p>`) + '</section>'}
    <section class="recent"><h2>${t.recentHeading}</h2>${list([...s.diary.slice(0, 4), ...s.book.slice(0, 2)].sort((a, b) => b.day - a.day).slice(0, 4))}</section>
    </aside></div><footer>${storage && !broken ? t.footerSaved : t.footerUnsaved} · ${t.footerBrand}</footer>`;
  if (top) window.scrollTo(0, 0);
}
function view(id) {
  const a = actions(s).find((a) => a.id === id);
  if (!a || a.reason) return;
  const conflicts = actions(s).filter((x) => x.id !== id && x.at && !x.reason && x.at < a.end);
  modal(
    escape(trText(a.title, lang)),
    `<p>${escape(trText(a.where, lang))} · ${clock(a.start)} – ${clock(a.end)}</p>${a.hint ? '<p>' + escape(trText(a.hint, lang)) + '</p>' : ''}
    <p>${effects(a.effect)}</p>
    ${a.start > s.hour ? '<p>' + t.waitUntil(clock(a.start)) + '</p>' : ''}
    ${conflicts.length ? '<p class="warning">' + t.willMiss(conflicts.map((x) => trText(x.title, lang)).join(lang === 'en' ? ', ' : '、')) + '</p>' : ''}
    ${b('act:' + id, t.confirmAct, 'primary wide')}`,
  );
}
function skip() {
  const [, label] = nextStage(s);
  const targets = [
    ['next', t.targetNext],
    ['week', t.targetWeek],
    ['year', t.targetYear],
    ...(student(s) ? [['term', t.targetTerm]] : []),
    ['stage', trText(label, lang)],
    ['age', t.targetAge],
    ...(label === '生命终点' ? [] : [['end', t.targetEnd]]),
  ];
  modal(
    t.skipTitle,
    `
  ${actions(s).some((a) => a.at > s.hour && !a.reason) ? b('wait', t.waitNextToday, 'wide') : ''}<label>${t.targetLabel}<select id="target">${targets.map(([k, labelText]) => `<option value="${k}" ${k === 'stage' ? 'selected' : ''}>${labelText}</option>`).join('')}</select></label>
  <label id="ageRow" hidden>${t.ageLabel}<input id="age" type="number" required min="${s.age + 1}" max="100" value="${Math.min(s.age + 5, 100)}"></label>
  <label>${t.planLabel}<select id="plan">${Object.keys(priorities)
    .map((k) => `<option value="${k}">${priorityName(k)}</option>`)
    .join('')}</select></label>
  <div id="custom" hidden>${t.customLabel}${['study', 'friend', 'money', 'fun'].map((k) => `<label><input type="checkbox" value="${k}"> ${priorityName(k)}</label>`).join('')}</div>
  <label class="check"><input type="checkbox" id="stop" checked> ${t.stopLabel}</label><small id="auto" hidden>${t.autoHint}</small>
  <p>${t.skipWarn}</p>
  ${b('go', t.startSkip, 'primary wide')}`,
  );
  $('#target').onchange = () => ($('#ageRow').hidden = $('#target').value !== 'age');
  $('#plan').onchange = () => ($('#custom').hidden = $('#plan').value !== 'custom');
  $('#stop').onchange = () => ($('#auto').hidden = $('#stop').checked);
}
function startRun() {
  const k = $('#target').value;
  if (k === 'age' && !$('#age').reportValidity()) return;
  const age = k === 'end' ? 101 : k === 'age' ? Number($('#age').value) : nextStage(s)[0];
  const custom = [...document.querySelectorAll('#custom :checked')].map((el) => el.value);
  if ($('#plan').value === 'custom' && !custom.length) {
    $('#custom input').focus();
    $('#custom input').setCustomValidity(t.customNeedOne);
    $('#custom input').reportValidity();
    $('#custom input').setCustomValidity('');
    return false;
  }
  return run(s, destination(s, k, age), $('#plan').value, $('#stop').checked, k === 'next', custom);
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('button[data-action]');
  if (!el) return;
  const [cmd, id] = el.dataset.action.split(':');
  if (cmd !== 'view') $('#toast').classList.remove('visible');
  if (cmd === 'close') return dlg.close();
  if (cmd === 'lang') {
    const next = new URL(location.href);
    next.searchParams.set('lang', lang === 'en' ? 'zh' : 'en');
    location.href = next.href;
    return;
  }
  if (cmd === 'new')
    return modal(
      t.newLifeTitle,
      `<p>${t.newLifeDesc}</p>` +
        [
          [6, t.start6],
          [18, t.start18],
          [19, t.start19],
        ]
          .map(([a, labelText]) => b('restart:' + a, labelText, 'wide'))
          .join(''),
    );
  if (cmd === 'skip') return skip();
  if (cmd === 'wait') {
    const next = actions(s).find((a) => a.at > s.hour && !a.reason);
    if (next) {
      s.hour = next.at;
      delete s.report;
      toast(t.arrivedAt(trText(next.title, lang)));
    }
  }
  if (cmd === 'view') return view(id);
  if (cmd === 'sleep') {
    const left = actions(s).filter(
      (a) => (a.at || ['paper', 'submit', 'team', 'resit', 'homework'].includes(a.id)) && !a.reason,
    );
    return modal(
      t.sleepTitle,
      `<p>${left.length ? t.sleepSkip(left.map((a) => trText(a.title, lang)).join(lang === 'en' ? ', ' : '、')) : t.sleepDone} ${t.sleepNote}</p>${b('night', t.sleepBtn, 'primary wide')}`,
    );
  }
  if (cmd === 'go' && !startRun()) return;
  if (cmd === 'resume') {
    const { until, plan, stop, next, custom } = s.report;
    run(s, until, plan, stop, next, custom);
  }
  if (cmd === 'restart') {
    s = fresh(Number(id));
    broken = false;
  }
  if (cmd === 'nextgen') {
    s = nextGeneration(s, 18);
    broken = false;
  }
  if (cmd === 'take') delete s.report;
  if (cmd === 'answer') {
    const title = trText(s.pending.title, lang);
    choose(s, Number(id));
    toast(title + ' · ' + el.textContent.replace('›', '').trim());
  }
  if (cmd === 'night') {
    const last = s.diary[0];
    delete s.report;
    sleep(s);
    if (s.diary[0] !== last) toast(trText(s.diary[0].text, lang));
  }
  if (cmd === 'act') {
    const before = s.book[0];
    delete s.report;
    if (act(s, id))
      toast(
        before !== s.book[0]
          ? trText(s.book[0].text, lang)
          : trText(s.diary[0].text, lang) + ' · ' + clock(s.hour),
      );
  }
  if (dlg.open) dlg.close();
  tab = ['book', 'people'].includes(cmd) ? cmd : 'today';
  save();
  render(true);
});
save();
render();
