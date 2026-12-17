import { stage } from './stage.js';
import { presets } from './presets.js';
import { controls } from './controls.js';
import { readCard, writeCard } from './cards.js';
import catalog from '../soul/catalog.json' with { type: 'json' };

const $ = (id) => document.getElementById(id);
const all = (sel) => Array.from(document.querySelectorAll(sel));
const clone = structuredClone;
const draft = 'freeblock.character.draft.1';
const tabs = [...Object.keys(controls), '穿搭', '角色卡'];
const titles = ['插画师', '摄影师', '咖啡师', '建筑师'];
const names = { hair: '发型', top: '上装', bottom: '下装', shoes: '鞋履', lip: '唇色', iris: '虹膜' };
const palette = {
  hair: ['#211c25', '#30212a', '#713925', '#ae7654', '#c69c78', '#c6c1be'],
  iris: ['#402519', '#713e29', '#8e622f', '#50817b', '#627395', '#544663'],
  lip: ['#99443e', '#b34e50', '#be4945', '#cd806e', '#ac5760', '#a6635a'],
  cloth: ['#efebe6', '#ac8e6c', '#a13430', '#276358', '#425363', '#353441'],
};
const history = [],
  future = [];
let state = clone(presets[0]),
  baseline = clone(state),
  preset = 0,
  active = '脸型',
  messageTimer,
  editing,
  comparing = false;
let viewer,
  busy = false,
  previousTop;
function message(text, sticky = false) {
  clearTimeout(messageTimer);
  $('status').textContent = text;
  if (!sticky) messageTimer = setTimeout(() => ($('status').textContent = ''), 2900);
}
function download(data, filename) {
  const a = document.createElement('a');
  a.href = data;
  a.download = filename;
  a.click();
}
function snapshot() {
  return clone({ state, baseline, preset, previousTop });
}
function remember() {
  try {
    localStorage.setItem(
      draft,
      JSON.stringify({ current: writeCard(state), baseline: writeCard(baseline), preset, previousTop })
    );
  } catch {
    message('浏览器无法保存草稿，请导出角色卡');
  }
}
function buttons() {
  $('undo').disabled = busy || !history.length;
  $('redo').disabled = busy || !future.length;
  $('compare').disabled = busy;
  for (const element of [$('cast'), $('editor'), $('load'), $('save'), $('shot')]) element.inert = busy;
}
function push(prev) {
  if (JSON.stringify(prev) === JSON.stringify(snapshot())) return;
  history.push(prev);
  if (history.length > 80) history.shift();
  future.length = 0;
  remember();
  buttons();
}
function endEdit() {
  if (editing) {
    push(editing);
    editing = null;
  }
}
function bind(input, set, render = true) {
  input.oninput = () => {
    editing ??= snapshot();
    set(input.value);
    if (render) viewer.update(state);
    remember();
  };
  input.onchange = input.onblur = endEdit;
}
function swapped(a, b) {
  return a.gender !== b.gender || Object.keys(a.items).some((k) => a.items[k] !== b.items[k]);
}
async function install(next) {
  endEdit();
  busy = true;
  buttons();
  try {
    if (swapped(next.state, state)) {
      message('正在装配角色…', true);
      await viewer.load(next.state);
    } else viewer.update(next.state);
    if (
      next.state.items.top === 'training-kit' &&
      state.items.top !== 'training-kit' &&
      next.state.gender === state.gender
    ) {
      next.previousTop ??= state.items.top;
    }
    if (next.state.items.top !== 'training-kit') next.previousTop = undefined;
    ({ state, baseline, preset, previousTop } = next);
    remember();
    refresh();
    message('');
    return true;
  } catch (e) {
    console.error(e);
    message('造型加载失败，请重新选择');
    return false;
  } finally {
    busy = false;
    buttons();
  }
}
async function change(next) {
  const prev = snapshot();
  if (await install(next)) push(prev);
}
async function travel(from, to) {
  if (busy || !from.length) return;
  endEdit();
  const prev = snapshot();
  if (await install(from.at(-1))) {
    to.push(prev);
    from.pop();
    buttons();
  }
}
function swatches(k) {
  const colors = palette[k] || palette.cloth;
  return (
    '<div class="swatches" data-slot="' +
    k +
    '">' +
    colors
      .map(
        (c) =>
          '<button aria-label="' + names[k] + ' ' + c + '" data-dye="' + c + '" style="--color:' + c + '"></button>'
      )
      .join('') +
    '<input type="color" value="' +
    state.dyes[k] +
    '" aria-label="自定义' +
    names[k] +
    '"></div>'
  );
}
function wardrobe() {
  const items = [
    { id: 'training-kit', slot: 'top', name: '训练套装', variants: { female: true, male: true } },
    { id: 'silk-bob', slot: 'hair', name: '绸缎短发', variants: { female: true } },
    { id: 'silk-up', slot: 'hair', name: '低盘发', variants: { female: true } },
    ...catalog.items,
  ];
  return Object.keys(state.items)
    .map((k) => {
      if (k === 'bottom' && state.items.top === 'training-kit') {
        return '<div class="slot">配套长裤' + swatches(k) + '</div>';
      }
      const options = items.filter((it) => it.slot === k && it.variants[state.gender]);
      return (
        '<div class="slot"><label for="' +
        k +
        '">' +
        names[k] +
        '</label><select id="' +
        k +
        '" data-item="' +
        k +
        '">' +
        options
          .map(
            (it) =>
              '<option value="' +
              it.id +
              '" ' +
              (it.id === state.items[k] ? 'selected' : '') +
              '>' +
              (it.id === 'crew-cut' ? '侧分短发' : it.name) +
              '</option>'
          )
          .join('') +
        '</select>' +
        swatches(k) +
        '</div>'
      );
    })
    .join('');
}
function range(k, label) {
  const h = k === 'height',
    n = Math.round(100 * (h ? state.height : state.values[k]));
  return (
    '<label class="param">' +
    label +
    '<output for="' +
    k +
    '">' +
    n +
    (h ? ' cm' : '') +
    '</output><input type="range" id="' +
    k +
    '" min="' +
    (h ? 155 : k === 'freckles' ? 0 : -100) +
    '" max="' +
    (h ? 190 : 100) +
    '" value="' +
    n +
    '"></label>'
  );
}
function panel() {
  const content = $('panel');
  content.scrollTop = 0;
  $('editor').scrollTop = 0;
  all('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.textContent === active));
  const controlsHere = controls[active];
  const training = state.items.top === 'training-kit';
  const fit = active === '体型' ? '<button id="fit">' + (training ? '换回上装' : '换训练服') + '</button>' : '';
  const heading = '<div class="heading"><h2>' + active + '</h2>' + fit + '<button id="reset">恢复本组</button></div>';
  if (active === '角色卡') {
    content.innerHTML =
      '<p>以下内容随角色卡公开导出，外观编辑不会改写人物设定。</p>' +
      [
        ['description', '身份'],
        ['personality', '性格'],
        ['goal', '行动目标'],
      ]
        .map(
          ([k, label]) =>
            '<label class="field">' + label + '<textarea id="' + k + '" maxlength="12000"></textarea></label>'
        )
        .join('');
    for (const k of ['description', 'personality', 'goal']) {
      $(k).value = state[k];
      bind($(k), (v) => (state[k] = v), false);
    }
    return;
  }
  content.innerHTML =
    heading +
    (active === '穿搭'
      ? wardrobe()
      : (active === '体型' ? range('height', '身高') : '') +
        Object.entries(controlsHere)
          .map(([k, name]) => range(k, name))
          .join('') +
        (active === '眉眼' ? '<div class="slot">虹膜' + swatches('iris') + '</div>' : '') +
        (active === '肤质' ? '<div class="slot">唇色' + swatches('lip') + '</div>' : ''));
  if ($('fit'))
    $('fit').onclick = () => {
      const next = snapshot();
      next.state.items.top = training
        ? (previousTop ??
          (baseline.items.top === 'training-kit'
            ? state.gender === 'male'
              ? 'blazer'
              : 'knitted-top'
            : baseline.items.top))
        : 'training-kit';
      change(next);
    };
  for (const input of all('.param input')) {
    bind(input, (value) => {
      const k = input.id;
      input.previousElementSibling.value = value + (k === 'height' ? ' cm' : '');
      if (k === 'height') state.height = +value / 100;
      else state.values[k] = +value / 100;
    });
  }
  for (const select of all('[data-item]'))
    select.onchange = async () => {
      const next = snapshot();
      next.state.items[select.dataset.item] = select.value;
      await change(next);
      panel();
    };
  for (const row of all('.swatches')) {
    const k = row.dataset.slot,
      input = row.querySelector('input');
    const sync = () => {
      input.value = state.dyes[k];
      row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.dye === state.dyes[k]));
    };
    sync();
    bind(input, (value) => {
      state.dyes[k] = value;
      sync();
    });
    row.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          const prev = snapshot();
          state.dyes[k] = b.dataset.dye;
          sync();
          viewer.update(state);
          push(prev);
        })
    );
  }
  $('reset').onclick = () => {
    const next = snapshot(),
      s = next.state;
    if (active === '穿搭') {
      s.items = clone(baseline.items);
      for (const k of Object.keys(s.items)) s.dyes[k] = baseline.dyes[k];
    } else {
      for (const k of Object.keys(controlsHere)) s.values[k] = baseline.values[k];
      if (active === '体型') s.height = baseline.height;
      if (active === '眉眼') s.dyes.iris = baseline.dyes.iris;
      if (active === '肤质') s.dyes.lip = baseline.dyes.lip;
    }
    change(next);
  };
}
function refresh() {
  $('name').value = state.name;
  all('.profile').forEach((b, i) => b.setAttribute('aria-pressed', i === preset));
  panel();
}
function init() {
  $('presets').innerHTML = presets
    .map(
      (s, i) =>
        '<button class="profile"><img src="./character/' +
        i +
        '.webp" alt=""><span>' +
        s.name +
        '<small>' +
        titles[i] +
        '</small></span></button>'
    )
    .join('');
  all('.profile').forEach(
    (b, i) =>
      (b.onclick = async () => {
        await change({ state: clone(presets[i]), baseline: clone(presets[i]), preset: i });
      })
  );
  $('tabs').innerHTML = tabs.map((k) => '<button>' + k + '</button>').join('');
  all('#tabs button').forEach(
    (b) =>
      (b.onclick = () => {
        active = b.textContent;
        panel();
        if (active === '体型' || active === '穿搭') viewer.view(2);
        else if (active !== '角色卡') viewer.view(0);
      })
  );
  for (const b of all('[data-zoom]')) b.onclick = () => viewer.view(+b.dataset.zoom);
  for (const b of all('[data-angle]')) b.onclick = () => viewer.angle(+b.dataset.angle);
  $('light').onchange = (e) => viewer.light(e.target.selectedIndex);
  $('pose').onchange = (e) => viewer.stance(e.target.selectedIndex);
  bind($('name'), (v) => (state.name = v), false);
  $('undo').onclick = () => travel(history, future);
  $('redo').onclick = () => travel(future, history);
  document.addEventListener('keydown', (e) => {
    if (
      e.key.toLowerCase() === 'z' &&
      (e.ctrlKey || e.metaKey) &&
      !e.target.matches('input:not([type=range]),textarea')
    ) {
      e.preventDefault();
      $(e.shiftKey ? 'redo' : 'undo').click();
    }
  });
  function compare(start) {
    if ((busy && start) || start === comparing) return;
    comparing = start;
    viewer.update(start ? { ...state, height: baseline.height, values: baseline.values, dyes: baseline.dyes } : state);
    $('compare').textContent = start ? '原始比例' : '按住对比';
  }
  $('compare').onpointerdown = (e) => {
    $('compare').setPointerCapture(e.pointerId);
    compare(true);
  };
  $('compare').onlostpointercapture = window.onblur = () => compare(false);
  $('compare').onkeydown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') compare(true);
  };
  $('compare').onkeyup = $('compare').onblur = () => compare(false);
  $('shot').onclick = () => download(viewer.capture(), state.name + '.png');
  $('save').onclick = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(writeCard(state), null, 2)], { type: 'application/json' })
    );
    download(url, (state.name || 'FreeBlock') + '.json');
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  $('load').onclick = () => $('file').click();
  $('file').onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw Error();
      const data = JSON.parse(await file.text());
      const s = readCard(data, presets[0]);
      await change({ state: s, baseline: clone(s), preset: -1 });
      if (!data.data.extensions?.['freeblock/character-studio']) message('旧卡已转换，衣物与配饰按现有款式匹配');
    } catch {
      message('无法读取，请选用 1 MB 内的 V3 角色卡 JSON');
    }
  };
}
async function start() {
  try {
    const saved = JSON.parse(localStorage.getItem(draft));
    if (saved) {
      state = readCard(saved.current, presets[0]);
      baseline = readCard(saved.baseline, presets[0]);
      preset = saved.preset;
      previousTop = catalog.items.find(
        (item) => item.slot === 'top' && item.id === saved.previousTop && item.variants[state.gender]
      )?.id;
    }
  } catch {
    state = clone(presets[0]);
    baseline = clone(state);
    preset = 0;
    previousTop = undefined;
  }
  busy = true;
  buttons();
  viewer = stage(document.querySelector('canvas'));
  await viewer.load(state);
  init();
  refresh();
  $('name').disabled = false;
  document.querySelector('header').inert = false;
  busy = false;
  buttons();
  message('');
  document.body.dataset.ready = '1';
}
start().catch((e) => {
  console.error(e);
  message('角色加载失败。请检查 WebGL 2 和本地模型文件，刷新重试。', true);
});
