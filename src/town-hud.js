import { commands } from '../client/director/god-director.js';

const COPY = {
  en: {
    play: 'Play Town', bench: 'Workbench', hand: 'God Hand', close: 'Close God Hand', citizen: 'Citizen',
    challenges: 'Challenges', goals: ['Start a street argument', 'Tell a rumor to three people', 'Block traffic and honk'],
    news: 'Street news', temper: 'Temper', rivals: 'Make rivals', besties: 'Make besties',
    sun: 'Sunny', rain: 'Rainy night', snow: 'Snowstorm', weather: 'Change weather',
    calm: 'Calm', angry: 'Angry', happy: 'Happy', alert: 'Alert', scared: 'Scared',
    walkHints: [['WASD', 'Walk'], ['', 'Click a citizen'], ['E', 'Board the car']],
    driveHints: [['WASD', 'Drive'], ['Space', 'Brake'], ['L', 'Lights'], ['H', 'Honk'], ['E', 'Exit']],
  },
  zh: {
    play: 'Play 小镇', bench: '工作台', hand: '上帝之手', close: '关闭上帝之手', citizen: '市民',
    challenges: '乐子挑战', goals: ['挑起一场街头吵架', '把谣言传给至少三个人', '堵住车流并鸣笛'],
    news: '街区八卦快报', temper: '暴躁度', rivals: '设为死对头', besties: '设为挚友',
    sun: '晴天', rain: '雨夜', snow: '暴雪', weather: '切换天气',
    calm: '平静', angry: '生气', happy: '开心', alert: '警觉', scared: '害怕',
    walkHints: [['WASD', '逛街'], ['', '点击市民下指令'], ['E', '上车']],
    driveHints: [['WASD', '驾驶'], ['Space', '刹车'], ['L', '大灯'], ['H', '鸣笛'], ['E', '下车']],
  },
};

const WEATHER_ICONS = { sun: 'sun', rain: 'rain', snow: 'snow' };

function write(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function attribute(node, name, value) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

function hintNodes(items) {
  return items.map(([key, description]) => {
    const item = document.createElement('span');
    if (key) {
      const kbd = document.createElement('kbd');
      kbd.textContent = key;
      item.append(kbd, ' ');
    }
    item.append(description);
    return item;
  });
}

export function createTownHud({
  onMode, onSelect, onCommand, onTemper, onRelation, onWeather, onFold, onClose, onOpen,
}) {
  const byId = id => document.getElementById(id);
  const play = document.querySelector('[data-mode-btn="play"]');
  const bench = byId('town-bench');
  const topActions = byId('town-top-actions');
  const weather = byId('town-weather');
  const weatherIcon = weather.querySelector('re-icon');
  const weatherLabel = byId('town-weather-label');
  const hud = byId('town-hud');
  const hand = byId('town-hand');
  const panel = byId('town-hand-panel');
  const handTitle = byId('town-hand-title');
  const close = byId('town-close');
  const select = byId('town-citizen');
  const detail = byId('town-citizen-detail');
  const commandButtons = [...panel.querySelectorAll('[data-command]')];
  const temperLabel = byId('town-temper-label');
  const temper = byId('town-temper');
  const temperValue = byId('town-temper-value');
  const relationTarget = byId('town-relation-target');
  const rivals = byId('town-rivals');
  const besties = byId('town-besties');
  const challengeToggle = byId('town-challenges');
  const challengeLabel = byId('town-challenges-label');
  const challengeProgress = byId('town-challenges-progress');
  const challengeList = byId('town-challenge-list');
  const challengeRows = [...challengeList.children];
  const news = byId('town-news');
  const newsRows = [...news.children];
  const hint = byId('town-hint');
  let hintKey = '';
  let optionsKey = '';

  bench.addEventListener('click', () => onMode('walk'));
  weather.addEventListener('click', onWeather);
  hand.addEventListener('click', () => {
    if (hand.getAttribute('aria-expanded') === 'true') onClose();
    else onOpen();
  });
  close.addEventListener('click', () => { onClose(); hand.focus(); });
  challengeToggle.addEventListener('click', onFold);
  select.addEventListener('change', () => onSelect(select.value));
  temper.addEventListener('input', () => onTemper(Number(temper.value)));
  for (const button of commandButtons) button.addEventListener('click', () => onCommand(button.dataset.command));
  for (const [button, relation] of [[rivals, 'rivals'], [besties, 'besties']]) {
    button.addEventListener('click', () => onRelation(button.value, relation));
  }

  return function sync({
    mode, lang, weather: condition, selected, folded, driving, citizens = [], history = [],
    challenges = [], clock = 0,
  }) {
    const inTown = mode === 'play';
    const copy = COPY[lang] || COPY.en;
    const citizen = inTown ? citizens.find(item => item.id === selected) : null;
    const isOpen = Boolean(citizen);
    const count = challenges.filter(Boolean).length;
    bench.hidden = !inTown;
    topActions.hidden = !inTown;
    hud.hidden = !inTown;
    panel.hidden = !isOpen;
    attribute(hud, 'data-hand-open', String(isOpen));
    hand.disabled = citizens.length === 0;
    attribute(hand, 'aria-expanded', String(isOpen));
    attribute(close, 'aria-label', copy.close);
    attribute(select, 'aria-label', copy.citizen);
    attribute(weather, 'aria-label', copy.weather);
    attribute(weatherIcon, 'icon', WEATHER_ICONS[condition] || 'sun');
    attribute(challengeToggle, 'aria-expanded', String(!folded));
    challengeList.hidden = Boolean(folded);
    attribute(news, 'aria-label', copy.news);
    write(play, copy.play);
    write(bench, copy.bench);
    write(hand, copy.hand);
    write(handTitle, copy.hand);
    write(weatherLabel, copy[condition] || copy.sun);
    write(challengeLabel, copy.challenges);
    write(challengeProgress, `${count}/3`);
    write(temperLabel, copy.temper);
    write(rivals, copy.rivals);
    write(besties, copy.besties);

    challengeRows.forEach((row, index) => {
      attribute(row, 'data-complete', String(Boolean(challenges[index])));
      attribute(row, 'aria-label', `${challenges[index] ? '✓ ' : ''}${copy.goals[index]}`);
      write(row.lastElementChild, copy.goals[index]);
    });

    for (const button of commandButtons) {
      const text = commands[button.dataset.command];
      write(button, text[lang] || text.en);
    }

    const visibleNews = inTown ? history.filter(item => clock - item.time <= 8).slice(0, 2) : [];
    news.hidden = visibleNews.length === 0;
    newsRows.forEach((row, index) => {
      const item = visibleNews[index];
      row.hidden = !item;
      row.style.opacity = item ? String(Math.min(1, 8 - (clock - item.time))) : '';
      write(row, item ? item[lang] || item.en : '');
    });

    const nextHint = `${lang}:${Boolean(driving)}`;
    if (hintKey !== nextHint) {
      hintKey = nextHint;
      hint.replaceChildren(...hintNodes(driving ? copy.driveHints : copy.walkHints));
    }

    const nextOptions = `${lang}:${citizens.map(item => item.id).join(',')}`;
    if (optionsKey !== nextOptions) {
      optionsKey = nextOptions;
      const options = citizens.map(item => new Option(item.name[lang] || item.name.en, item.id));
      select.replaceChildren(...options);
    }
    if (select.value !== (citizen?.id || '')) select.value = citizen?.id || '';

    const value = citizen ? Math.round(citizen.temper) : 0;
    if (Number(temper.value) !== value) temper.value = value;
    write(temperValue, String(value));
    write(detail, citizen ? `${citizen.role[lang] || citizen.role.en} · ${copy[citizen.mood] || copy.calm}` : '');

    const partner = citizen && citizens.reduce((nearest, other) => {
      if (other === citizen) return nearest;
      const distance = Math.hypot(other.position.x - citizen.position.x, other.position.z - citizen.position.z);
      return !nearest || distance < nearest.distance ? { other, distance } : nearest;
    }, null)?.other;
    const relation = partner && citizen.relations[partner.id];
    const partnerName = partner?.name[lang] || partner?.name.en || '';
    write(relationTarget, partnerName);
    rivals.value = besties.value = partner?.id || '';
    rivals.disabled = besties.disabled = !partner;
    attribute(rivals, 'aria-pressed', String(relation === 'rivals'));
    attribute(besties, 'aria-pressed', String(relation === 'besties'));
  };
}
