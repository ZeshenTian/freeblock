// Keep both forecasts separate from the live street, including its in-flight jobs.
function outcome(frame, id) {
  const person = frame.people.find(p => p.id === id);
  const events = frame.events.filter(e => e.day === frame.day && e.who.includes(id));
  const paid = events.filter(e => e.kind === 'wage' && e.who[1] === id);
  const wages = paid.reduce((sum, e) => sum + e.amount, 0);
  const actions = paid.length
    ? [events.find(e => e.kind === 'cross'), paid[0]]
    : [events.find(e => e.kind === 'blocked'), events.find(e => e.kind === 'meet')];
  const highlights = actions.filter(Boolean);
  return {
    capacity: frame.capacity, name: person.name, cash: person.cash, wages,
    summary: (highlights.length ? highlights : events.slice(-1)).map(e => e.text).join(' · '),
  };
}

const VERSION = 2;
const slot = name => 'freeblock:observer:v' + VERSION + ':' + name;
const clone = value => JSON.parse(JSON.stringify(value));

export function createSession(createSimulation, seed = 23, {storage, language = 'zh', translate = f => f} = {}) {
  const start = capacity => createSimulation({seed, compact:true, capacity});
  const resume = saved => createSimulation({seed, compact:true, save: clone(saved)});
  let town = start(2), frame = town.snapshot();
  let original = null, experiment = null, journal = {};
  const ui = {
    selectedId: null, follow: false, speed: 1, canRestore: false, comparison: null,
    lang: language, notice: '', canUndo: false, canLoad: false,
  };
  const tr = (zh, en) => ui.lang === 'en' ? en : zh;
  const display = f => ui.lang === 'en' ? translate(f) : f;
  const refresh = () => {
    frame = town.snapshot();
    ui.canRestore = !!original;
    ui.canUndo = !!experiment;
    ui.comparison = null;
    if (frame.ended) ui.speed = 0;
  };
  const capture = () => ({
    save: town.save(), journal: clone(journal),
    selectedId: ui.selectedId, follow: ui.follow, speed: ui.speed,
  });
  function restore(point) {
    const next = resume(point.save);
    const snapshot = next.snapshot();
    if (!snapshot.people.some(p => p.id === 'Ada') || !point.journal) throw Error('Invalid checkpoint');
    town = next;
    journal = clone(point.journal);
    ui.selectedId = point.selectedId;
    ui.follow = !!point.follow;
    ui.speed = [0,1,6].includes(point.speed) ? point.speed : 0;
    refresh();
  }
  function persist(name) {
    if (!storage) return false;
    try {
      storage.setItem(slot(name), JSON.stringify({version:VERSION, seed, current:capture(), original, experiment, lang:ui.lang}));
      if (name === 'manual') ui.canLoad = true;
      return true;
    } catch { return false; }
  }
  function load(name) {
    try {
      const saved = JSON.parse(storage.getItem(slot(name)));
      if (saved?.version !== VERSION || saved.seed !== seed) return false;
      restore(saved.current);
      original = saved.original;
      experiment = saved.experiment;
      if (name === 'auto') ui.lang = saved.lang === 'en' ? 'en' : 'zh';
      ui.speed = 0;
      refresh();
      return true;
    } catch { return false; }
  }
  if (storage) {
    try { ui.canLoad = !!storage.getItem(slot('manual')); } catch {}
    load('auto');
  }

  function compare() {
    const id = ui.selectedId ?? 'Ada';
    const branches = experiment ? [experiment.before, experiment.after] : [2,1];
    ui.comparison = branches.map((point, i) => {
      const copy = experiment ? resume(point.save) : start(point);
      copy.finishDay();
      if (experiment) {
        copy.nextDay();
        copy.finishDay();
      }
      const end = display(copy.snapshot());
      const row = outcome(end, id);
      if (experiment) {
        const label = i ? tr('调整后','After') : tr('调整前','Before');
        row.current = i === 1;
        row.label = label + tr(' · 第 '+end.day+' 天',' · Day '+end.day);
        const wages = end.events.filter(e => e.day === end.day && e.kind === 'wage');
        row.summary += tr(' · 全镇领薪 '+wages.length+' 人',' · '+wages.length+' paid in town');
      }
      return row;
    });
  }

  function command(cmd) {
    ui.notice = '';
    switch (cmd.type) {
      case 'select':
        if (cmd.id !== null && !frame.people.some(p => p.id === cmd.id)) return false;
        ui.selectedId = cmd.id;
        ui.follow = false;
        ui.comparison = null;
        break;
      case 'follow':
        ui.follow = Boolean(ui.selectedId && cmd.enabled);
        break;
      case 'speed':
        if (![0,1,6].includes(cmd.value)) return false;
        if (frame.ended && cmd.value > 0) command({ type:'nextDay' });
        ui.speed = cmd.value;
        break;
      case 'finish':
        town.finishDay();
        refresh();
        break;
      case 'nextDay':
        if (!frame.ended) return false;
        town.nextDay();
        ui.speed = 1;
        refresh();
        break;
      case 'save':
        ui.notice = persist('manual') ? tr('已保存','Saved') : tr('无法写入存档','Save unavailable');
        break;
      case 'load':
        ui.notice = load('manual') ? tr('已读档 · 暂停中','Loaded · Paused') : tr('存档不可用','Save unavailable');
        break;
      case 'language':
        ui.lang = tr('en','zh');
        if (ui.comparison) compare();
        break;
      case 'reset':
        town = start(2);
        experiment = original = null;
        journal = {};
        Object.assign(ui, {selectedId:null, follow:false, speed:1});
        refresh();
        break;
      case 'replay':
        if (![1,2].includes(cmd.capacity)) return false;
        original ??= {point:capture(), experiment};
        experiment = null;
        journal = {};
        town = start(cmd.capacity);
        refresh();
        ui.speed ||= 1;
        break;
      case 'appointment': return town.setAppointment(cmd.id,cmd.day);
      case 'intervene': {
        const before = capture();
        const change = {...cmd, id:cmd.id ?? ui.selectedId};
        if (!town.intervene(change)) {
          ui.notice = tr('暂时办不到，未作更改','Can’t do that right now. Nothing changed.');
          return false;
        }
        experiment = {before, after:capture(), change, day:frame.day, time:frame.time};
        refresh();
        ui.notice = ['wage','capacity'].includes(cmd.kind)
          ? tr('下轮招聘生效','Applies at next hiring')
          : tr('已调整，可撤回','Change applied. You can undo it.');
        break;
      }
      case 'undo': {
        if (!experiment) return false;
        const {before} = experiment;
        experiment = null;
        restore(before);
        break;
      }
      case 'compare': compare(); break;
      case 'restore': {
        if (!original) return false;
        const {point,experiment:previous} = original;
        original = null;
        experiment = previous;
        restore(point);
        break;
      }
      case 'dismissComparison': ui.comparison = null; break;
      default: return false;
    }
    return true;
  }

  function advance(seconds) {
    if (!ui.speed || seconds <= 0 || frame.ended) return;
    town.advance(seconds * ui.speed);
    frame = town.snapshot();
    if (frame.ended) ui.speed = 0;
  }
  return { command, advance, ui, seed, display, autosave: () => persist('auto'),
    get frame() { return frame; }, get journal() { return journal; } };
}
