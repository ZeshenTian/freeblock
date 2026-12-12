import { createStage } from './workbench-stage.js';
import { renderPanels } from './workbench-panels.js';
import { icon } from './workbench-icons.js';
import { label, explain } from './workbench-language.js';
import catalog from './catalog.json';
import markup from './index.html';
import { examples } from './examples.js';

document.querySelector('link[rel="stylesheet"]').href = './soul/studio.css';
document.body.innerHTML = markup;
const $ = id => document.getElementById(id);
const tabs = ['persona', 'memory', 'prompt'];
const roots = {};
const lifetime = new AbortController();
const params = new URLSearchParams(location.search);
let lang = (params.get('lang') || localStorage.getItem('freeblock.soul.language')) === 'en' ? 'en' : 'zh';
let draft, stage, stageBusy = true, stageFailed = false;
const defaults = { systemPrompt: { zh:'扮演卡中的角色。', en:'Speak as this character.' } };
let renderVersion = 0, sending, chatSource;
const history = [];
const tr = key => label(key, lang);

async function api(url, options = {}) {
  const response = await fetch(url, { signal: lifetime.signal, ...options });
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error), { status: response.status });
  return result;
}
function notice(error, fallback) {
  $('notice').hidden = !error;
  $('notice').textContent = error ? explain(error, lang, fallback) : '';
}

function status() {
  $('save-state').textContent = stageBusy ? tr('loading') : '';
  $('save-character').disabled = !draft || stageBusy || stageFailed;
  $('export').disabled = !draft;
  $('send').disabled = true;
  $('stage').setAttribute('aria-busy', String(stageBusy));
}

function showTab(next, focus = false) {
  for (const id of tabs) {
    const active = id === next;
    const button = $('tab-' + id);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
    roots[id].hidden = !active;
  }
  $('editors').scrollTop = 0;
  if (focus) $('tab-' + next).focus();
}

function setMode(chat) {
  $('chat-view').hidden = !chat;
  $('stage').hidden = $('display-tools').hidden = chat;
  $('mode-chat').setAttribute('aria-pressed', String(chat));
  $('mode-preview').setAttribute('aria-pressed', String(!chat));
  $('chat-view').closest('.preview').classList.toggle('chatting', chat);
  if (chat) $('chat-input').focus();
}

function showName() {
  $('chat-name').textContent = draft?.card.data.name ?? '';
}

function panels() {
  if (!draft) return;
  renderPanels({ roots, draft, catalog, lang, systemPrompt: defaults.systemPrompt, onChange: async change => {
    notice(); showName(); status();
    if (change.body) await showBody();
  } });
}

function localize() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.title = tr('title');
  for (const el of document.querySelectorAll('[data-text]')) el.textContent = tr(el.dataset.text);
  for (const el of document.querySelectorAll('[data-icon]')) {
    el.querySelector(':scope > .icon-box')?.remove();
    el.prepend(icon(el.dataset.icon));
  }
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', tr(el.dataset.label));
  $('chat-input').placeholder = tr('message');
  for (const [id, keys, initial] of [['camera',['front','angle','side','full'],'full'],['light',['studio','day','night'],'studio'],['tone',['aces','agx'],'aces']]) {
    const current = $(id).value || initial;
    $(id).replaceChildren(...keys.map(key => new Option(tr(key), key)));
    $(id).value = current;
  }
  for (const id of ['en','zh']) $(id).setAttribute('aria-pressed', String(id === lang));
  $('chat-source').textContent = chatSource ? tr(chatSource) : '';
  showName(); panels(); status();
}

async function showBody() {
  const version = ++renderVersion;
  stageBusy = true;
  stageFailed = false;
  status();
  try { await stage.setBody(draft.body); }
  catch (error) {
    if (version !== renderVersion) return;
    stageFailed = true;
    notice(error, 'assetError');
    throw error;
  } finally {
    if (version === renderVersion) { stageBusy = false; status(); }
  }
}

function resetChat() {
  sending?.abort();
  sending = null;
  history.length = 0;
  chatSource = null;
  $('messages').replaceChildren();
  $('chat-input').value = '';
  $('chat-source').textContent = '';
}

async function openDraft(definition) {
  draft = definition;
  resetChat();
  notice();
  showTab('persona');
  setMode(false);
  showName(); panels();
  await showBody();
}

function message(role, text) {
  const item = document.createElement('p');
  item.className = role;
  item.textContent = text;
  $('messages').append(item);
  $('messages').scrollTop = $('messages').scrollHeight;
  return item;
}

function dispose() {
  lifetime.abort();
  sending?.abort();
  stage?.dispose();
}

for (const [index, id] of tabs.entries()) {
  const button = document.createElement('button');
  button.id = 'tab-' + id;
  button.dataset.text = id;
  button.setAttribute('role', 'tab');
  button.setAttribute('aria-controls', 'panel-' + id);
  button.onclick = () => showTab(id);
  button.onkeydown = event => {
    const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (next !== undefined) { event.preventDefault(); showTab(tabs[next], true); }
  };
  const root = document.createElement('section');
  root.id = 'panel-' + id;
  root.setAttribute('role', 'tabpanel');
  root.setAttribute('aria-labelledby', button.id);
  $('tabs').append(button);
  $('editors').append(root);
  roots[id] = root;
}

for (const id of ['en','zh']) $(id).onclick = () => {
  lang = id;
  localStorage.setItem('freeblock.soul.language', lang);
  localize();
};
$('mode-chat').onclick = () => setMode(true);
$('mode-preview').onclick = () => setMode(false);
$('camera').onchange = () => stage?.camera($('camera').value);
$('light').onchange = $('tone').onchange = () => stage?.lighting($('light').value, $('tone').value);
$('compose').onsubmit = event => event.preventDefault();
$('export').onclick = () => {
  if (!draft) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = (draft.card.data.name || 'character') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const split = $('split');
function resizePreview(position) {
  const width = Math.min(72, Math.max(35, position));
  document.documentElement.style.setProperty('--split', width + '%');
  split.setAttribute('aria-valuenow', width);
}
resizePreview(56);
split.onpointerdown = event => split.setPointerCapture(event.pointerId);
split.onpointermove = event => {
  if (split.hasPointerCapture(event.pointerId)) resizePreview(event.clientX / window.innerWidth * 100);
};
split.onkeydown = event => {
  const step = { ArrowLeft: -2, ArrowRight: 2 }[event.key];
  if (step) { event.preventDefault(); resizePreview(Number(split.getAttribute('aria-valuenow')) + step); }
};

window.addEventListener('ciw-studio-dispose', dispose, { once: true });
window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); });

const select = $('characters');
const residents = examples(lang);
function choose(index) {
  select.replaceChildren(...residents.map(({card}, i) => new Option(card.data.name || tr('untitled'), i)));
  select.value = index;
  openDraft(residents[index]).catch(error => notice(error, 'assetError'));
}
select.onchange = () => choose(Number(select.value));
$('new').onclick = () => choose(residents.push(examples(lang, true)[0]) - 1);
localize();
stage = createStage($('stage'), catalog);
choose(0);
