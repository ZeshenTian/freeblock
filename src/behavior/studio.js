import { roster, systems, places, timeOfDay } from '../lake/life/town.js';
import { defaults, recipe, fields, groups, encode, decode } from '../lake/life/settings.js';
import { resolveLang, PRESETS, UI, trText, trSystem, trPlace, trPerson, trField } from './i18n.js';

const paths = {
  brand: 'M4 6h16M4 12h16M4 18h16 M9 3v6M16 9v6M8 15v6',
  pause: 'M8 5v14M16 5v14',
  play: 'M6 4l13 8-13 8Z',
  replay: 'M3 5v6h6M3 11a9 9 0 1 1 2 7',
  close: 'M5 5l14 14M5 19 19 5',
  next: 'M9 5l7 7-7 7',
  share: 'M12 15V3m-4 4 4-4 4 4M5 10H4v10h16V10h-1',
  focus: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  flasks: 'M8 3h8M10 3v7L4 19q-1 2 1 2h14q2 0 1-2l-6-9V3M8 14h8',
};
const icon = (name) =>
  '<span class="icon-box"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg></span>';
const ids = Object.keys(roster);
const palettes = [
  ['#f7d7b5', '#743818', '#fff1d6'],
  ['#d7e4ee', '#e4dfcd', '#69798b'],
  ['#e3e4c0', '#543224', '#d8a361'],
  ['#f8d3ce', '#4b2f27', '#b64130'],
  ['#cbe4dc', '#634736', '#558e82'],
  ['#d8d9ea', '#312d32', '#f5f2eb'],
];
function face(i) {
  const [bg, hair, coat] = palettes[i],
    guy = [1, 2, 4].includes(i);
  return `<svg data-inline-icon class="face" viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${bg}"/>
  <path fill="${hair}" d="M13 38Q7 8 30 8Q52 8 47 38L${guy ? '39 37H21' : '51 50H10'}Z"/>
  <path fill="${coat}" d="M7 61Q9 43 30 43T53 61Z"/><path fill="#dc986d" d="M25 40h10v7l-5 3-5-3Z"/>
  <path fill="#f7be8e" d="M16 24Q15 45 30 45T44 24L23 15Z"/>
  <path fill="${hair}" d="M15 27Q13 9 31 11T45 29L33 18Q30 24 15 27"/>
  <path d="M24 30v2m12-2v2m-9 5q3 2 6 0" fill="none" stroke="#572d25" stroke-width="2" stroke-linecap="round"/>
  ${i < 2 ? '<path fill="#fff1c4" d="M15 19l3-12q13-5 24 0l4 12Z"/><path fill="#aa6638" d="M15 14h30v5H15Z"/><ellipse cx="30" cy="19" rx="24" ry="3" fill="#edbe75"/>' : ''}
  ${i === 1 || i === 5 ? '<path d="M29 31a5.5 5.5 0 1 0 0 .1h3a5.5 5.5 0 1 0 0-.1" stroke="#423a37" stroke-width="1.5" fill="' + (i === 5 ? '#423a37' : 'none') + '"/>' : ''}
  ${i === 2 ? '<path d="M17 19Q5 6 21 8Q28 0 35 7Q53 4 44 19Z" fill="#fffaf1"/>' : ''}
  ${i === 4 ? '<path d="M11 20Q4 8 33 8Q48 8 48 20Z" fill="#427572"/>' : ''}</svg>`;
}
const key = 'freeblock.behavior.1';

function formatFieldValue(val, unit, lang) {
  return lang === 'en' && unit === '$' ? '$' + val : val + unit;
}

export async function mount(init) {
  const lang = resolveLang();
  const t = UI[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t.docTitle;
  const title = t.sceneTitle;

  const rosterTitle = (id) => {
    const [name, role] = trPerson(id, { name: roster[id][0], role: roster[id][1], goal: roster[id][2] }, lang);
    return `${name} · ${role}`;
  };
  const rosterName = (id) =>
    trPerson(id, { name: roster[id][0], role: roster[id][1], goal: roster[id][2] }, lang)[0];

  document.body.insertAdjacentHTML(
    'afterbegin',
    `<header>
    <div id="brand"><i>${icon('brand')}</i><b>Behavior Studio</b><span>FreeBlock</span></div>
    <nav><button id="cases">${icon('flasks')}${t.cases}</button><button id="library">${icon('share')}${t.library}</button><button id="lang" title="${t.langTitle}">${t.langBtn}</button></nav>
  </header>
  <main><aside>
    <div id="tabs"><button data-page="person">${t.tabPerson}</button><button data-page="town">${t.tabTown}</button><button data-page="history">${t.tabHistory}</button></div>
    <div id="editor">
      <div id="portraits">${ids.map((id, i) => `<button data-id="${id}" aria-label="${t.watchPrefix}${rosterName(id)}" title="${rosterTitle(id)}">${face(i)}</button>`).join('')}</div>
      <div id="subject"></div>
      <div id="sliders"></div>
    </div>
    <div id="history" hidden><div id="filters"></div><section id="events"></section></div>
    <footer><button id="reset">${t.reset}</button><button id="run" disabled>${icon('replay')}${t.rerun}</button></footer>
  </aside>
  <section id="stage" aria-label="${t.stageAria}">
    <div id="world"></div>
    <div class="bar overlay">
     <div class="glass" id="clock">${icon('clock')}<span id="time">${t.dayLabel(1, '07:00')}</span></div>
     <div id="playback" class="glass"><button id="play" aria-label="${t.pause}" disabled>${icon('pause')}</button>${[1, 2, 4].map((n) => '<button data-rate="' + n + '">' + n + '×</button>').join('')}</div>
     <button class="glass" id="full" title="${t.full}" aria-label="${t.full}">${icon('focus')}</button>
    </div>
    <div id="bubble" class="glass overlay" hidden></div>
    <div id="bottom" class="overlay">
      <button id="verdict" hidden></button>
      <button id="now" class="glass"><div><small id="who"></small><b id="job">${t.loading}</b><span id="why"></span></div>${icon('next')}</button>
    </div>
    <div id="load">${title} · ${t.loading}</div>
  </section></main>
  <dialog><div class="bar"><strong></strong><button id="close" aria-label="${t.close}">${icon('close')}</button></div><section></section></dialog><div id="message" hidden role="status"></div>`,
  );
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const text = (s, v) => {
    if ($(s).textContent !== v) $(s).textContent = v;
  };
  const dialog = $('dialog'),
    panel = $('dialog section');
  let selected = 'Marta',
    draft = recipe(),
    applied,
    page = 'person',
    api,
    paused = false,
    rate = 1,
    filter = '',
    last = '',
    timer,
    run = 0,
    prior = '';

  $('#lang').onclick = () => {
    const next = new URL(location.href);
    next.searchParams.set('lang', lang === 'en' ? 'zh' : 'en');
    location.href = next.href;
  };

  function notify(msg) {
    text('#message', msg);
    $('#message').hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => ($('#message').hidden = true), 3100);
  }
  function modal(modalTitle, html) {
    text('dialog strong', modalTitle);
    panel.innerHTML = html;
    if (!dialog.open) dialog.showModal();
    panel.scrollTop = 0;
  }
  $('#close').onclick = () => dialog.close();
  function playback() {
    api?.speed(paused ? 0 : rate);
    $('#play').innerHTML = icon(paused ? 'play' : 'pause');
    $('#play').setAttribute('aria-label', paused ? t.resume : t.pause);
    for (const b of all('[data-rate]')) b.setAttribute('aria-pressed', +b.dataset.rate === rate);
  }
  function dirty() {
    const changed = applied && Object.keys(defaults).some((k) => draft[k] !== applied[k]);
    $('#run').innerHTML = icon('replay') + (changed ? t.applyRerun : t.rerun);
    $('#run').title = changed ? t.applyTitle : t.rerunTitle;
    $('#run').classList.toggle('dirty', !!changed);
  }
  function draw() {
    all('[data-page]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.page === page));
    all('[data-id]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === selected));
    $('#portraits').hidden = page !== 'person';
    $('#history').hidden = page !== 'history';
    $('#editor').hidden = page === 'history';
    $('#editor').scrollTop = 0;
    const town = page === 'town';
    const livePerson = api?.state?.people?.[selected];
    const [name, role, goal] = trPerson(
      selected,
      livePerson ?? { name: roster[selected][0], role: roster[selected][1], goal: roster[selected][2] },
      lang,
    );
    $('#subject').innerHTML = town
      ? `<h2>${t.townHeading}</h2><p>${t.townDesc}</p><small id="stats"></small>`
      : `<h2>${name} <span>${role}</span></h2><p>${goal}</p><small id="stats"></small>`;
    $('#sliders').innerHTML = groups[town ? 'Town' : selected]
      .map((k) => {
        const row = fields[k];
        const [, , min, max] = row;
        const { label, sys, unit, hint } = trField(k, row, lang);
        return `<div class="field"><label for="${k}"><small>${sys}</small>${label}</label><output for="${k}">${formatFieldValue(draft[k], unit, lang)}</output>
      <input type="range" id="${k}" min="${min}" max="${max}" value="${draft[k]}" aria-describedby="help-${k}">
      <div class="hint" id="help-${k}">${hint}</div></div>`;
      })
      .join('');
    for (const e of all('input[type=range]')) {
      const { unit } = trField(e.id, fields[e.id], lang);
      function sync() {
        e.style.setProperty('--fill', ((+e.value - e.min) / (e.max - e.min)) * 100 + '%');
        e.previousElementSibling.value = formatFieldValue(e.value, unit, lang);
      }
      sync();
      e.oninput = () => {
        draft[e.id] = +e.value;
        sync();
        dirty();
      };
    }
    dirty();
    last = '';
    refresh();
  }
  function change(id) {
    selected = id;
    api?.watch(id);
    page = 'person';
    draw();
  }
  function start() {
    if (!api) return;
    const old = applied && api.state.events.find((e) => e.day === 1 && e.reason);
    prior = '';
    if (old && applied) prior = t.priorRun(applied.cash, applied.affection, trText(old.after, lang));
    api.restart(draft, selected);
    run++;
    applied = { ...draft };
    paused = false;
    playback();
    last = '';
    dirty();
    $('#events').scrollTop = 0;
    refresh();
  }
  function eventLine(e) {
    return `<small>${t.dayLabel(e.day, e.time)} · ${trSystem(e.system, lang)}</small><b>${trText(e.text, lang)}</b><span>${trText(e.before, lang)} → ${trText(e.after, lang)}</span>${e.reason ? '<p>' + trText(e.reason, lang) + '</p>' : ''}`;
  }
  function inspect(event) {
    const chain = [];
    for (let e = event; e; e = api.state.events.find((p) => p.id === e.cause)) chain.unshift(e);
    modal(
      t.traceTitle,
      chain.map((e) => '<article>' + eventLine(e) + '</article>').join('') +
        '<div class="actions">' +
        event.who.map((id) => '<button data-watch="' + id + '">' + t.watchPrefix + rosterName(id) + '</button>').join('') +
        '</div>',
    );
    for (const b of all('[data-watch]'))
      b.onclick = () => {
        dialog.close();
        change(b.dataset.watch);
      };
  }
  function history() {
    if (page !== 'history' || !api) return;
    const state = api.state;
    const stamp = [state.serial, filter, run].join('/');
    if (last === stamp) return;
    last = stamp;
    const log = $('#events'),
      save = log.scrollHeight - log.scrollTop;
    const active = log.contains(document.activeElement) ? document.activeElement.dataset.event : null;
    const events = state.events.filter((e) => !filter || e.system === filter).reverse();
    log.innerHTML =
      events.map((e) => '<button data-event="' + e.id + '">' + eventLine(e) + '</button>').join('') ||
      `<p>${t.emptyHistory}</p>`;
    if (log.scrollTop > 0) log.scrollTop = log.scrollHeight - save;
    if (active) $('[data-event="' + active + '"]')?.focus({ preventScroll: true });
    log.onclick = (e) => {
      const id = e.target.closest('button')?.dataset.event;
      const event = events.find((r) => r.id === +id);
      if (event) inspect(event);
    };
  }
  function refresh() {
    if (!api || !applied) return;
    const w = api.state,
      p = w.people[selected],
      job = p.task;
    const [pName, pRole] = trPerson(selected, p, lang);
    text('#time', t.dayLabel(w.day, timeOfDay(w.t)));
    text('#who', t.whoStats(title, pName, pRole, p.cash));
    text('#job', trText(job.label, lang) + ' · ' + trPlace(job.place, places[job.place][2], lang));
    text('#why', trText(job.why, lang));
    text(
      '#stats',
      page === 'town'
        ? t.townStats(w.treasury, w.sales)
        : t.personStats(p.cash, Math.round(p.energy), selected === 'Marta' ? p.affection : null),
    );
    const q = Object.values(w.people)
      .filter((o) => (o === p || o.id === job.face || o.task.face === selected) && o.said?.end > w.t)
      .sort((a, b) => b.said.start - a.said.start)[0];
    $('#bubble').hidden = !q;
    if (q) text('#bubble', trPerson(q.id, q, lang)[0] + '　' + trText(q.said.line, lang));
    const invite = w.events.find((e) => e.day === w.day && e.reason);
    const meet = invite && w.events.find((e) => e.cause === invite.id && e.system === '情感');
    const show = ['Marta', 'Leo'].includes(selected) && invite;
    const v = $('#verdict');
    v.hidden = !show;
    if (show) {
      const tag = [run, w.day, invite.id, meet?.id].join('-');
      if (tag !== v.dataset.tag) {
        v.dataset.tag = tag;
        v.innerHTML =
          `<small>${t.inviteHeading} · ${(meet || invite).time}</small><b>${trText(meet ? meet.text : invite.after, lang)}</b><span>${trText(invite.reason, lang)}</span>` +
          (prior && w.day === 1 ? '<small>' + prior + '</small>' : '');
        v.onclick = () => inspect(meet || invite);
      }
    }
    history();
  }
  function accept(values, id = 'Marta') {
    draft = values;
    change(id);
    dialog.close();
    start();
  }
  $('#cases').onclick = () => {
    modal(
      t.casesTitle,
      `<p>${t.casesDesc}</p>` +
        PRESETS.map((p, i) => {
          const [presetTitle, hint] = p[lang];
          return `<button class="choice" data-case="${i}"><div><b>${presetTitle}</b><span>${hint}</span></div>${icon('next')}</button>`;
        }).join(''),
    );
    all('[data-case]').forEach((b, i) => (b.onclick = () => accept(recipe(PRESETS[i].values), PRESETS[i].actor)));
  };
  $('#library').onclick = () => {
    modal(
      t.libraryTitle,
      `<p>${t.libraryDesc}</p><div class="actions"><button id="save">${t.save}</button><button id="restore">${t.restore}</button><button id="export">${t.exportJson}</button><button id="import">${t.importJson}</button></div><input id="file" type="file" accept=".json,application/json" hidden><label for="link">${t.linkLabel}</label><textarea id="link" readonly rows="2"></textarea><button class="primary" id="copy">${t.copyLink}</button><p>${t.shareHint}</p><p role="status" id="feedback"></p>`,
    );
    const url = new URL(location.href);
    url.search = lang === 'zh' ? '?lang=zh' : '?lang=en';
    url.hash = 'v1=' + btoa(encode(draft));
    const fileMode = location.protocol === 'file:';
    $('#link').value = fileMode ? url.hash : url.href;
    if (fileMode) {
      $('label[for=link]').textContent = t.offlineLinkLabel;
      $('#copy').textContent = t.copyCode;
    }
    const message = (msg) => text('#feedback', msg);
    $('#copy').onclick = async () => {
      $('#link').select();
      try {
        await navigator.clipboard.writeText($('#link').value);
        message(fileMode ? t.copiedCode : t.copiedLink);
      } catch {
        message(t.copyFallback);
      }
    };
    $('#save').onclick = () => {
      try {
        localStorage.setItem(key, encode(draft));
        message(t.savedLocal);
      } catch {
        message(t.saveFail);
      }
    };
    $('#restore').onclick = () => {
      try {
        const data = localStorage.getItem(key);
        if (data) accept(decode(data));
        else message(t.noSaved);
      } catch {
        message(t.readFail);
      }
    };
    $('#export').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([encode(draft)], { type: 'application/json' }));
      a.download = 'behavior-studio.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    };
    $('#import').onclick = () => $('#file').click();
    $('#file').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      e.target.value = '';
      if (file.size > 4096) return message(t.fileTooBig);
      try {
        const values = decode(await file.text());
        if (dialog.open && e.target === $('#file')) accept(values);
      } catch (err) {
        message(err instanceof SyntaxError ? t.badJson : err.message);
      }
    };
  };
  $('#filters').innerHTML = ['', ...systems]
    .map((s) => '<button data-filter="' + s + '">' + (s ? trSystem(s, lang) : t.allFilter) + '</button>')
    .join('');
  function choose(value) {
    filter = value;
    all('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === filter));
    $('#events').scrollTop = 0;
    history();
  }
  for (const b of all('[data-filter]')) b.onclick = () => choose(b.dataset.filter);
  for (const b of all('[data-page]'))
    b.onclick = () => {
      page = b.dataset.page;
      draw();
    };
  for (const b of all('[data-id]')) b.onclick = () => change(b.dataset.id);
  for (const b of all('[data-rate]'))
    b.onclick = () => {
      rate = +b.dataset.rate;
      paused = false;
      playback();
    };
  $('#now').onclick = () => {
    page = 'history';
    draw();
    choose('');
  };
  $('#play').onclick = () => {
    paused = !paused;
    playback();
  };
  $('#run').onclick = start;
  $('#reset').onclick = () => {
    draft = recipe();
    draw();
    notify(t.resetNotice);
  };
  const expand = () => document.body.classList.toggle('wide');
  $('#full').onclick = expand;
  window.addEventListener('keydown', (e) => {
    if (!dialog.open && e.code === 'Escape') document.body.classList.remove('wide');
  });
  addEventListener('hashchange', () => {
    if (!location.hash.startsWith('#v1=')) return;
    try {
      if (location.hash.length > 6000) throw Error();
      accept(decode(atob(location.hash.slice(4))));
    } catch {
      notify(t.badHashKeep);
    }
  });
  if (location.hash.startsWith('#v1=')) {
    try {
      if (location.hash.length > 6000) throw Error();
      draft = decode(atob(location.hash.slice(4)));
    } catch {
      notify(t.badHashDefault);
    }
  }
  draw();
  choose('');
  playback();
  try {
    api = await init($('#world'));
    $('#load').hidden = true;
    $('#run').disabled = $('#play').disabled = false;
    start();
    setInterval(refresh, 90);
  } catch (e) {
    console.error(e);
    text('#load', t.loadFail);
  }
}
