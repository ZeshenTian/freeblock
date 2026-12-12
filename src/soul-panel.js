import { decide, destinations, readCard, traits } from '../client/director/soul-card.js';

const presets = [
  [90, 20, 40],
  [20, 95, 45],
  [40, 35, 95],
];
const storageKey = 'freeblock.soul.v1';
const labels = {
  approach: ['Choosing', '选店'],
  walk_to_shop: ['Walking', '前往店铺'],
  enter_shop: ['Entering', '进店'],
  seek_seat: ['Finding a seat', '找座位'],
  seated: ['Seated', '已落座'],
  approach_counter: ['Looking around', '走近物件'],
  browse: ['Browsing', '驻足观察'],
  leave_shop: ['Leaving', '离店'],
};

export function createSoulPanel(world, camera, language, changeLanguage) {
  const panel = document.createElement('section');
  panel.id = 'soul';
  document.body.append(panel);
  const tr = (en, zh) => (language === 'zh' ? zh : en);
  const $ = (key) => panel.querySelector('#soul-' + key);
  let card = { version: 1, name: 'Mika', calm: 90, playful: 20, appetite: 40 };
  try {
    card = readCard(JSON.parse(localStorage.getItem(storageKey)));
  } catch {}
  let folded = false;
  let current,
    elapsed,
    heading,
    origin,
    draft = { ...card };
  function start(value, replay = false) {
    const behavior = decide(value);
    if (!world.ambient.previewCitizen(behavior)) {
      $('error').textContent = tr('Citizen or shop unavailable', '当前街区缺少市民或店铺');
      return;
    }
    card = readCard(value);
    if (!replay) draft = { ...card };
    current = behavior.moduleId;
    elapsed = 0;
    const npc = world.ambient.citizenState()[0];
    heading = npc.yaw;
    origin = npc.position;
    if (replay) return;
    render();
    try {
      localStorage.setItem(storageKey, JSON.stringify(card));
    } catch {
      $('error').textContent = tr('Session only', '仅本次有效');
    }
  }
  function render() {
    const names = tr(['Calm', 'Playful', 'Appetite'], ['悠闲', '爱玩', '食欲']);
    const shops = tr(['Café', 'Arcade', 'Ramen'], ['咖啡馆', '街机厅', '拉面店']);
    panel.classList.toggle('folded', folded);
    panel.innerHTML = `<header><strong>${tr('Soul Studio', '角色灵魂工作台')}</strong>
      <button id="soul-lang">${tr('中文', 'EN')}</button>
      <button id="soul-fold" aria-expanded="${!folded}">${folded ? tr('Edit', '编辑') : tr('Hide', '收起')}</button></header>
      <div class="soul-editor">
      <input id="soul-name" maxlength="24" aria-label="${tr('Name', '姓名')}">
      <div class="soul-row">${names.map((name, i) => `<button data-preset="${i}">${name}</button>`).join('')}</div>
      ${traits.map((key, i) => `<label>${names[i]}<input id="soul-${key}" type="range" min="0" max="100" value="${draft[key]}"><output>${draft[key]}</output></label>`).join('')}
      <button id="soul-run"></button>
      <div class="soul-row"><button id="soul-import">${tr('Import', '导入卡片')}</button><input type="file" accept=".json" hidden id="soul-file">
      <button id="soul-export">${tr('Export', '导出卡片')}</button>
      <a href="?mode=studio&amp;lang=${language}">${tr('World', '回街区')} ↗</a></div></div>
      <div id="soul-error" role="alert"></div><div id="soul-live"></div>`;
    const refresh = () => {
      const valid = Boolean(draft.name.trim());
      $('run').disabled = $('export').disabled = !valid;
      $('run').textContent = valid
        ? tr('Run preview', '开始预演') + ' · ' + shops[destinations.indexOf(decide(draft).moduleId)]
        : tr('Enter a name', '请填写姓名');
      panel.querySelectorAll('[data-preset]').forEach((b, i) =>
        b.setAttribute(
          'aria-pressed',
          traits.every((k, j) => draft[k] === presets[i][j]),
        ),
      );
    };
    $('name').value = draft.name;
    $('name').oninput = (e) => {
      draft.name = e.target.value;
      refresh();
    };
    for (const key of traits)
      $(key).oninput = (e) => {
        draft[key] = e.target.valueAsNumber;
        e.target.nextElementSibling.value = draft[key];
        refresh();
      };
    panel.querySelectorAll('[data-preset]').forEach(
      (b, i) =>
        (b.onclick = () => {
          traits.forEach((key, j) => {
            draft[key] = presets[i][j];
          });
          if (draft.name.trim()) start(draft);
          else render();
        }),
    );
    $('lang').onclick = () => {
      language = tr('zh', 'en');
      changeLanguage(language);
      render();
    };
    $('fold').onclick = () => {
      folded = !folded;
      render();
    };
    $('run').onclick = () => start(draft);
    $('import').onclick = () => $('file').click();
    $('file').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        if (file.size > 16384) throw Error();
        start(readCard(JSON.parse(await file.text())));
      } catch {
        $('error').textContent = tr('Invalid card. Check the JSON and traits.', '卡片无效，请检查格式和性格数值');
        e.target.value = '';
      }
    };
    $('export').onclick = () => {
      const link = document.createElement('a');
      link.download = 'freeblock-soul.json';
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(readCard(draft), null, 2)], { type: 'application/json' }),
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
    refresh();
  }
  render();
  start(card);
  return {
    update(npc, dt) {
      if (!npc || !current) return;
      elapsed += dt;
      if (npc.moduleId !== current || npc.state === 'leave_shop' || elapsed > 24) {
        start(card, true);
        return;
      }
      const p = npc.position;
      // Swing to a side view only once the actor has cleared the doorway.
      const progress = Math.min(1, Math.hypot(p.x - origin.x, p.z - origin.z) / 2.8);
      const side = current === destinations[1] ? 1.48 : 1.12;
      const dir = heading + (current === destinations[0] ? 0.5 : 0.3 + (side - 0.3) * progress);
      const portrait = innerWidth <= 640 && innerHeight > 500;
      const x = portrait ? 0 : -Math.min(144, innerWidth * 0.2);
      const y = portrait ? panel.offsetHeight / 2 : 0;
      const distance = portrait
        ? (2.65 * innerHeight) / Math.max(180, Math.min(innerWidth * 1.05, innerHeight - panel.offsetHeight))
        : 2.65;
      camera.setViewOffset(innerWidth, innerHeight, x, y, innerWidth, innerHeight);
      camera.zoom = 2.65 / distance;
      camera.updateProjectionMatrix();
      camera.position.set(p.x + Math.sin(dir) * 2.65, p.y + 1.65, p.z + Math.cos(dir) * 2.65);
      camera.lookAt(p.x, p.y + 1, p.z);
      const status =
        card.name +
        ' · ' +
        tr(
          ...(npc.state === 'browse' && current === destinations[1]
            ? ['Playing', '街机投币']
            : (labels[npc.state] ?? ['Walking', '行走'])),
        );
      if ($('live').textContent !== status) $('live').textContent = status;
    },
  };
}
