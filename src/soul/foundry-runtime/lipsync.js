const clamp = (value, minimum = 0, maximum = 1) => Math.max(minimum, Math.min(maximum, value));
const ease = value => value * value * (3 - 2 * value);
const pair = (name, value) => ({[name + 'Left']: value, [name + 'Right']: value});
const rounded = ['mouthFunnel', 'mouthPucker'];
const spread = ['mouthStretchLeft', 'mouthStretchRight', 'mouthSmileLeft', 'mouthSmileRight'];
// Keep the public shape object empty during a pause while retaining speech ownership.
const speechFrames = new WeakSet();
export const isSpeechFrame = weights => speechFrames.has(weights);

function speechFrame(weights) {
  speechFrames.add(weights);
  return weights;
}

export function scaleSpeech(frame, weight) {
  const scaled = Object.fromEntries(Object.entries(frame).map(([key, value]) => [key, value * clamp(weight)]));
  return isSpeechFrame(frame) ? speechFrame(scaled) : scaled;
}

export const VISEMES = Object.freeze({
  sil: {},
  PP: {jawOpen: 0, ...pair('mouthPress', .42), mouthRollLower: .16, mouthRollUpper: .12},
  FF: {jawOpen: .04, mouthRollLower: .48, ...pair('mouthUpperUp', .14), mouthShrugLower: .12},
  TH: {jawOpen: .14, tongueOut: .16, ...pair('mouthLowerDown', .12), ...pair('mouthStretch', .12)},
  DD: {jawOpen: .18, ...pair('mouthLowerDown', .08)},
  kk: {jawOpen: .22, ...pair('mouthLowerDown', .10)},
  CH: {jawOpen: .10, ...pair('mouthStretch', .28), mouthFunnel: .18},
  SS: {jawOpen: .06, ...pair('mouthStretch', .36)},
  nn: {jawOpen: .14, ...pair('mouthLowerDown', .06)},
  RR: {jawOpen: .19, mouthFunnel: .13},
  ih: {jawOpen: .16, ...pair('mouthStretch', .44), ...pair('mouthSmile', .10)},
  E: {jawOpen: .26, ...pair('mouthStretch', .34), ...pair('mouthSmile', .16)},
  aa: {jawOpen: .44, ...pair('mouthLowerDown', .26), ...pair('mouthUpperUp', .14)},
  oh: {jawOpen: .30, mouthFunnel: .48, mouthPucker: .24},
  ou: {jawOpen: .14, mouthFunnel: .32, mouthPucker: .56},
});
const channels = [...new Set(Object.values(VISEMES).flatMap(Object.keys)), 'browInnerUp'];
const vowels = new Set(['ih', 'E', 'aa', 'oh', 'ou']);
const roundVowels = new Set(['oh', 'ou']);
const frontVowels = new Set(['ih', 'E']);

const englishPhonemes = {
  P: 'PP', B: 'PP', M: 'PP', F: 'FF', V: 'FF', TH: 'TH', DH: 'TH',
  T: 'DD', D: 'DD', N: 'nn', L: 'nn', R: 'RR', K: 'kk', G: 'kk', NG: 'kk', HH: 'kk',
  CH: 'CH', JH: 'CH', SH: 'CH', ZH: 'CH', S: 'SS', Z: 'SS', Y: 'ih', W: 'ou',
  IY: 'ih', IH: 'ih', EY: 'E ih', EH: 'E', AE: 'aa', AA: 'aa', AH: 'aa',
  ER: 'RR', AO: 'oh', OW: 'oh ou', UH: 'ou', UW: 'ou',
  AY: 'aa ih', AW: 'aa ou', OY: 'oh ih',
};
const englishWords = {
  a: 'AH', about: 'AH B AW1 T', after: 'AE1 F T ER', again: 'AH G EH1 N',
  an: 'AE N', and: 'AE N D', are: 'AA R', at: 'AE T', be: 'B IY', bookshop: 'B UH1 K SH AA P',
  but: 'B AH T', by: 'B AY1', can: 'K AE N', coffee: 'K AO1 F IY', come: 'K AH1 M',
  could: 'K UH D', do: 'D UW', for: 'F AO R', five: 'F AY1 V', friend: 'F R EH1 N D',
  good: 'G UH1 D', have: 'HH AE1 V', hello: 'HH AH L OW1', here: 'HH IH1 R',
  how: 'HH AW1', i: 'AY1', in: 'IH N', is: 'IH Z', it: 'IH T', lets: 'L EH1 T S',
  love: 'L AH1 V', make: 'M EY1 K', me: 'M IY1', meet: 'M IY1 T', my: 'M AY1',
  no: 'N OW1', of: 'AH V', on: 'AA N', one: 'W AH1 N', our: 'AW1 R', please: 'P L IY1 Z',
  see: 'S IY1', she: 'SH IY', so: 'S OW', thanks: 'TH AE1 NG K S', the: 'DH AH',
  there: 'DH EH1 R', this: 'DH IH S', time: 'T AY1 M', to: 'T UW', two: 'T UW1',
  very: 'V EH1 R IY', want: 'W AA1 N T', we: 'W IY1', what: 'W AH T', with: 'W IH TH',
  would: 'W UH D', yes: 'Y EH1 S', you: 'Y UW1', your: 'Y AO R',
};
const englishChunks = {
  tch: 'CH', dge: 'JH', th: 'TH', sh: 'SH', ch: 'CH', ph: 'F', ng: 'NG', ck: 'K',
  ee: 'IY', ea: 'IY', oo: 'UW', ai: 'EY', ay: 'EY', ei: 'EY', oa: 'OW', ow: 'AW',
  ou: 'AW', oi: 'OY', oy: 'OY', au: 'AO', aw: 'AO', er: 'ER', ir: 'ER', ur: 'ER',
  tion: 'SH AH N', sion: 'ZH AH N', ing: 'IH NG', wh: 'W', wr: 'R', kn: 'N',
};
const englishLetters = {
  a: 'AE', b: 'B', c: 'K', d: 'D', e: 'EH', f: 'F', g: 'G', h: 'HH', i: 'IH',
  j: 'JH', k: 'K', l: 'L', m: 'M', n: 'N', o: 'AA', p: 'P', q: 'K W', r: 'R',
  s: 'S', t: 'T', u: 'AH', v: 'V', w: 'W', x: 'K S', y: 'IY', z: 'Z',
};

function spellEnglish(word) {
  const sounds = [];
  const longVowel = {a: 'EY', i: 'AY', o: 'OW', u: 'UW'};
  for (let i = 0; i < word.length;) {
    const letter = word[i];
    const chunk = [4, 3, 2].map(size => word.slice(i, i + size))
      .find(value => value.length >= 2 && Object.hasOwn(englishChunks, value));
    if (chunk) {
      sounds.push(englishChunks[chunk]);
      i += chunk.length;
      continue;
    }
    const next = word[i + 1];
    if (i === word.length - 2 && longVowel[letter] && next === 'e') sounds.push(longVowel[letter]);
    else if (i === word.length - 3 && longVowel[letter] && word.endsWith('e') && !/[aeiou]/.test(next))
      sounds.push(longVowel[letter]);
    else if (letter === 'e' && !next && word.length > 2 && /[aeiouy]/.test(word.slice(0, i)))
      break;
    else if (letter === 'c' && next && /[eiy]/.test(next)) sounds.push('S');
    else if (letter === 'g' && next && /[eiy]/.test(next)) sounds.push('JH');
    else if (letter !== word[i - 1]) sounds.push(englishLetters[letter]);
    i++;
  }
  return sounds.filter(Boolean).join(' ');
}

function englishWord(word) {
  word = word.toLowerCase().replace(/['’]/g, '');
  const sounds = Object.hasOwn(englishWords, word) ? englishWords[word] : spellEnglish(word);
  return sounds.split(' ').filter(Boolean).flatMap(sound => {
    const stress = sound.endsWith('1');
    return englishPhonemes[sound.replace(/\d/g, '')].split(' ').map(id => ({id, stress}));
  });
}

const han = {
  你: 'ni', 好: 'hao', 我: 'wo', 在: 'zai', 街: 'jie', 角: 'jiao', 等: 'deng',
  们: 'men', 一: 'yi', 起: 'qi', 去: 'qu', 喝: 'he', 咖: 'ka', 啡: 'fei', 吧: 'ba',
  今: 'jin', 天: 'tian', 气: 'qi', 很: 'hen', 的: 'de', 是: 'shi', 中: 'zhong',
  国: 'guo', 文: 'wen', 英: 'ying', 语: 'yu', 汉: 'han', 说: 'shuo', 话: 'hua',
  谢: 'xie', 再: 'zai', 见: 'jian', 朋: 'peng', 友: 'you', 吗: 'ma', 不: 'bu',
  可: 'ke', 以: 'yi', 了: 'le', 有: 'you', 人: 'ren', 这: 'zhe', 那: 'na',
  个: 'ge', 来: 'lai', 回: 'hui', 家: 'jia', 大: 'da', 小: 'xiao', 学: 'xue',
  生: 'sheng', 电: 'dian', 请: 'qing', 问: 'wen', 哪: 'na', 里: 'li', 慢: 'man',
  点: 'dian', 听: 'ting', 看: 'kan', 明: 'ming', 时: 'shi', 间: 'jian', 走: 'zou',
  路: 'lu', 吃: 'chi', 饭: 'fan', 买: 'mai', 书: 'shu', 商: 'shang', 店: 'dian',
  新: 'xin', 年: 'nian', 快: 'kuai', 乐: 'le', 欢: 'huan', 迎: 'ying', 上: 'shang',
  下: 'xia', 午: 'wu', 早: 'zao', 晚: 'wan', 安: 'an', 同: 'tong', 意: 'yi',
  表: 'biao', 情: 'qing', 声: 'sheng', 音: 'yin', 测: 'ce', 试: 'shi', 嗎: 'ma',
  們: 'men', 謝: 'xie', 見: 'jian', 國: 'guo', 語: 'yu', 說: 'shuo', 話: 'hua',
};
const initials = {
  zh: 'CH', ch: 'CH', sh: 'CH', b: 'PP', p: 'PP', m: 'PP', f: 'FF', d: 'DD', t: 'DD',
  n: 'nn', l: 'nn', g: 'kk', k: 'kk', h: 'kk', j: 'CH', q: 'CH', x: 'CH', r: 'RR',
  z: 'SS', c: 'SS', s: 'SS',
};
const finals = {
  a: 'aa', o: 'oh', e: 'E', ai: 'aa ih', ei: 'E ih', ao: 'aa ou', ou: 'oh ou',
  an: 'aa nn', en: 'E nn', ang: 'aa kk', eng: 'E kk', ong: 'oh kk', er: 'E RR',
  i: 'ih', ia: 'ih aa', ie: 'ih E', iao: 'ih aa ou', iu: 'ih ou',
  ian: 'ih E nn', in: 'ih nn', iang: 'ih aa kk', ing: 'ih kk', iong: 'ih oh kk',
  u: 'ou', ua: 'ou aa', uo: 'ou oh', uai: 'ou aa ih', ui: 'ou E ih',
  uan: 'ou aa nn', un: 'ou nn', uang: 'ou aa kk', ueng: 'ou E kk',
  v: 'ou ih', ve: 'ou E', van: 'ou E nn', vn: 'ou ih nn',
};

function normalizePinyin(value) {
  return value.toLowerCase().normalize('NFD').replace(/u\u0308|u:/g, 'v').replace(/[\p{Mark}\d]/gu, '');
}

function pinyinSyllable(value) {
  let syllable = value;
  let initial = '';
  if (syllable.startsWith('y')) {
    syllable = ({yi:'i', ya:'ia', ye:'ie', yao:'iao', you:'iu', yan:'ian', yin:'in', yang:'iang',
      ying:'ing', yong:'iong', yu:'v', yue:'ve', yuan:'van', yun:'vn'})[syllable] || syllable.slice(1);
  } else if (syllable.startsWith('w')) {
    syllable = ({wu:'u', wa:'ua', wo:'uo', wai:'uai', wei:'ui', wan:'uan', wen:'un',
      wang:'uang', weng:'ueng'})[syllable] || syllable.slice(1);
  } else {
    initial = Object.keys(initials).find(key => syllable.startsWith(key)) || '';
    syllable = syllable.slice(initial.length);
    if (/^[jqx]$/.test(initial)) syllable = syllable.replace(/^u/, 'v');
    if (/^(zh|ch|sh|r|z|c|s)$/.test(initial) && syllable === 'i') syllable = 'e';
  }
  const final = finals[syllable];
  if (!final) return [];
  const units = final.split(' ');
  return [initials[initial], ...units].filter(Boolean).map(id => ({id, stress: vowels.has(id)}));
}

function chineseWord(word) {
  if (/^\p{Script=Han}$/u.test(word)) return pinyinSyllable(han[word] || 'a');
  const value = normalizePinyin(word);
  const parsed = new Map([[value.length, []]]);
  for (let i = value.length - 1; i >= 0; i--) {
    for (let end = Math.min(value.length, i + 6); end > i; end--) {
      if (!parsed.has(end)) continue;
      const units = pinyinSyllable(value.slice(i, end));
      if (!units.length) continue;
      parsed.set(i, [...units, ...parsed.get(end)]);
      break;
    }
  }
  return parsed.get(0) || [];
}

const pauseFor = token => /[。.!?！？]/.test(token) ? .23 : .12;
export function compileSpeech(text, {lang = 'en', duration} = {}) {
  const mandarin = lang === 'zh';
  const tokens = String(text ?? '').normalize('NFD').match(mandarin
    ? /\p{Script=Han}|[a-zü\p{Mark}:]+[0-5]?|[，。！？、；：,.!?;:]/giu
    : /[a-z]+(?:['’][a-z]+)*|[,.!?;:]/gi) || [];
  const syllables = [];
  const add = (id, length, stress = false) => syllables.push({id, length, stress});
  add('sil', .045);
  for (const token of tokens) {
    if (/^[，。！？、；：,.!?;:]$/.test(token)) {
      if (syllables.at(-1).id === 'sil') syllables.pop();
      add('sil', pauseFor(token));
      continue;
    }
    const units = mandarin ? chineseWord(token) : englishWord(token);
    for (const {id, stress} of units) {
      const length = vowels.has(id) ? (stress ? .112 : .080) : id === 'PP' ? .076 : .057;
      add(id, length, stress);
    }
    if (!mandarin && units.length) add('sil', .029);
  }
  if (syllables.length === 1) return [];
  if (syllables.at(-1).id !== 'sil' || syllables.at(-1).length < .1) add('sil', .14);
  const nominal = syllables.reduce((sum, unit) => sum + unit.length, 0);
  const scale = Number.isFinite(duration) && duration > 0 ? duration / nominal : 1;
  let cumulative = 0;
  return syllables.map(({id, length, stress}) => {
    const start = cumulative;
    cumulative += length * scale;
    return {id, start, end: cumulative, stress};
  });
}

function entryAt(timeline, time) {
  let left = 0, right = timeline.length;
  while (left < right) {
    const middle = (left + right) >>> 1;
    if (timeline[middle].end <= time) left = middle + 1;
    else right = middle;
  }
  return left;
}

function poseAt(timeline, time, level = 1, micro = false) {
  const index = entryAt(timeline, time);
  const entry = timeline[index];
  if (!entry || time < entry.start) return {id: 'sil', weights: {}};
  const remaining = entry.end - time;
  const next = timeline[index + 1];
  const followingWord = next?.id === 'sil' && next.end - next.start < .045 ? timeline[index + 2] : next;
  const closureLead = .064;
  const closureTime = followingWord?.id === 'PP' ? followingWord.start - time : Infinity;
  const preparingClosure = closureTime < closureLead;
  if (entry.id === 'sil') {
    const longPause = entry.end - entry.start >= .11;
    const pause = longPause ? 1 - ease(clamp((time - entry.start) / .145)) : 1;
    return {id: 'sil', weights: {}, preparingClosure, pause};
  }
  const mix = next && next.id !== 'sil' && next.id !== 'PP' && entry.id !== 'PP'
    && !(roundVowels.has(entry.id) && frontVowels.has(next.id))
    && !(frontVowels.has(entry.id) && roundVowels.has(next.id))
    ? .34 * clamp(1 - remaining / .038)
    : 0;
  const shape = VISEMES[entry.id];
  const following = VISEMES[next?.id] || {};
  const accent = entry.stress ? 1 : .90;
  const weights = {};
  for (const key of channels) {
    let value = ((shape[key] || 0) * (1 - mix) + (following[key] || 0) * mix) * level * accent;
    if (preparingClosure && key === 'jawOpen') value *= ease(clamp(closureTime / closureLead));
    if (value > 0) weights[key] = value;
  }
  if (micro && entry.stress && vowels.has(entry.id))
    weights.browInnerUp = .12 * level * Math.sin(Math.PI * (time - entry.start) / (entry.end - entry.start));
  return {id: entry.id, weights, preparingClosure};
}

const filterChannels = (previous, pose, dt) => Object.fromEntries(channels.flatMap(key => {
  const {id, weights, preparingClosure} = pose;
  const before = previous[key] || 0, target = weights[key] || 0;
  const closing = id === 'PP' || id === 'sil';
  let timeConstant = target > before ? .045 : .110;
  if ((id === 'PP' || preparingClosure) && key === 'jawOpen' && target < before) timeConstant = .038;
  else if ((closing && key.startsWith('mouthPress') && target > before)
    || (id === 'CH' && rounded.includes(key) && target < before)) timeConstant = .028;
  const elapsed = key === 'jawOpen' ? Math.min(dt, .041) : dt;
  const change = (target - before) * (1 - Math.exp(-elapsed / timeConstant));
  const value = before + (key === 'jawOpen' ? clamp(change, -7.8 * elapsed, 7.8 * elapsed) : change);
  return value > .001 ? [[key, value]] : [];
}));

function separateVowels(weights, id) {
  // CH keeps its calibrated funnel, while residual vowel puckering still yields.
  const opposingRound = id === 'CH' ? ['mouthPucker'] : rounded;
  const result = {...weights};
  if (id === 'CH' && result.mouthFunnel > .18) result.mouthFunnel = .18;
  const round = Math.max(...opposingRound.map(key => weights[key] || 0));
  const wide = Math.max(...spread.map(key => weights[key] || 0));
  if (!round || !wide) return result;
  const [winner, loser, larger, smaller] = round > wide
    ? [opposingRound, spread, round, wide] : [spread, opposingRound, wide, round];
  for (const key of loser) delete result[key];
  for (const key of winner) if (result[key]) result[key] *= (larger - smaller) / larger;
  return result;
}

function acousticPose(energy, bands, zcr = 0, centroid = 0, scale = 1) {
  const total = bands.reduce((sum, value) => sum + Math.max(0, value), 0);
  const level = clamp((energy - .009) * scale);
  if (!total || level <= 0) return {id: 'sil', weights: {}};
  const [low = 0, mid = 0, front = 0, high = 0, air = 0] = bands.map(value => Math.max(0, value) / total);
  let id;
  if (zcr > .16 || centroid > 2350 || high + air > .51)
    id = high > .29 || centroid > 3300 ? 'SS' : 'FF';
  else if (level < .15 && low > .40 && zcr < .075) id = 'PP';
  else if (front > .38 && front > mid * 1.2) id = 'ih';
  else if (mid > low * .54 && mid > front * .8) id = 'aa';
  else if (low > .59 || (low > .35 && centroid < 550)) id = 'ou';
  else if (low >= front) id = 'oh';
  else id = 'ih';
  return {id, weights: Object.fromEntries(Object.entries(VISEMES[id]).map(([key, value]) => [key, value * level]))};
}

export function acousticSpeech(energy, bands) {
  const pose = acousticPose(energy, bands, 0, 0, 6.2);
  if (pose.id === 'sil') return {};
  const legacy = ['jawOpen', ...rounded, ...spread, 'mouthPressLeft', 'mouthPressRight'];
  return {...Object.fromEntries(legacy.map(key => [key, 0])), ...pose.weights};
}

const frequencyBands = [[240,650],[650,1200],[1200,2400],[2400,4200],[4200,6800]];

export class BilingualLipsync {
  constructor(context, source, {lang = 'en', text = '', duration, micro = false} = {}) {
    this.context = context;
    this.source = source;
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = .24;
    this.time = new Float32Array(this.analyser.fftSize);
    this.spectrum = new Float32Array(this.analyser.frequencyBinCount);
    this.hz = context.sampleRate / this.analyser.fftSize;
    this.origin = context.currentTime || 0;
    this.micro = micro;
    this.timeline = compileSpeech(text, {lang, duration});
    this.pauses = this.timeline.filter(entry => entry.id === 'sil' && entry.end - entry.start >= .075);
    this.noiseFloor = .004;
    this.peak = .035;
    this.filtered = {};
    this.offset = 0;
    this.lastTime = null;
    this.quietSince = null;
    this.lastVoice = -Infinity;
    this.closed = false;
    source.connect(this.analyser);
  }

  readFeatures() {
    this.analyser.getFloatTimeDomainData(this.time);
    this.analyser.getFloatFrequencyData(this.spectrum);
    let sum = 0, crossings = 0, power = 0, weighted = 0;
    for (let i = 0; i < this.time.length; i++) {
      const value = this.time[i];
      sum += value * value;
      if (i && (value >= 0) !== (this.time[i - 1] >= 0)) crossings++;
    }
    for (let i = 1; i < this.spectrum.length; i++) {
      const binPower = 10 ** (this.spectrum[i] / 10);
      power += binPower;
      weighted += binPower * i * this.hz;
    }
    const bands = frequencyBands.map(([low, high]) => {
      const left = Math.max(1, Math.ceil(low / this.hz));
      const right = Math.min(this.spectrum.length, Math.ceil(high / this.hz));
      let bandPower = 0;
      for (let i = left; i < right; i++) bandPower += 10 ** (this.spectrum[i] / 10);
      return Math.sqrt(bandPower / Math.max(1, right - left));
    });
    return {
      energy: Math.sqrt(sum / this.time.length),
      zcr: crossings / (this.time.length - 1),
      centroid: power ? weighted / power : 0,
      bands,
    };
  }

  sync(time, active) {
    if (active) {
      if (this.quietSince !== null && !Number.isFinite(this.lastVoice) && time < .36) {
        this.offset = clamp(this.timeline[0].end - time, -.24, .18);
      }
      this.lastVoice = time;
      this.quietSince = null;
      return;
    }
    if (this.quietSince === null) this.quietSince = time;
    if (time - this.quietSince < .065 || time - this.quietSince > .12 || !Number.isFinite(this.lastVoice)) return;
    const expected = this.quietSince + this.offset;
    const nearest = this.pauses.reduce((best, pause) =>
      !best || Math.abs(pause.start - expected) < Math.abs(best.start - expected) ? pause : best, null);
    if (nearest && Math.abs(nearest.start - expected) < .19)
      this.offset = clamp(this.offset + (nearest.start - expected) * .23, -.25, .25);
  }

  sample(currentTime) {
    if (this.closed) return {};
    const time = Number.isFinite(currentTime) ? Math.max(0, currentTime) : Math.max(0, (this.context.currentTime || 0) - this.origin);
    let dt = this.lastTime === null ? .025 : time - this.lastTime;
    if (dt < 0 || dt > .45) {
      this.offset = 0;
      this.lastVoice = -Infinity;
      this.quietSince = null;
      this.filtered = {};
      dt = .025;
    }
    this.lastTime = time;
    const {energy, bands, zcr, centroid} = this.readFeatures();
    const threshold = Math.max(.009, this.noiseFloor * 2.65);
    const active = energy > threshold;
    if (!active) this.noiseFloor += (Math.min(.022, energy) - this.noiseFloor) * (1 - Math.exp(-dt / .6));
    this.peak = Math.max(energy, this.peak * Math.exp(-dt / .85), .028);

    let pose;
    if (this.timeline.length) {
      this.sync(time, active);
      const level = .74 + .26 * clamp((energy - threshold) / Math.max(.022, this.peak * .64));
      pose = poseAt(this.timeline, time + this.offset, level, this.micro);
      if (!active && !(pose.id === 'PP' && time - this.lastVoice < .15)) pose = {...pose, id: 'sil', weights: {}};
    } else {
      pose = active
        ? acousticPose(energy, bands, zcr, centroid, 1 / Math.max(.032, this.peak * .64))
        : {id: 'sil', weights: {}};
    }
    const silence = this.quietSince === null ? 0 : time - this.quietSince;
    const end = this.timeline.at(-1)?.end ?? Infinity;
    const tail = ease(clamp((end - time) / .14));
    const fade = Math.min(tail, pose.pause ?? 1, 1 - ease(clamp((silence - .20) / .16)));
    this.filtered = filterChannels(this.filtered, pose, Math.min(dt, .16));
    const weights = separateVowels(this.filtered, pose.id);
    for (const key of Object.keys(weights)) {
      weights[key] *= fade;
      if (weights[key] < .001) delete weights[key];
    }
    return speechFrame(weights);
  }

  dispose() {
    if (this.closed) return;
    this.closed = true;
    this.source.disconnect(this.analyser);
    this.analyser.disconnect();
  }
}

const simulationHz = 120;

function prepareSimulation(text, lang) {
  const timeline = compileSpeech(text, {lang});
  const duration = timeline.at(-1).end;
  const frameCount = Math.ceil(duration * simulationHz);
  const frames = [];
  let filtered = {};
  for (let i = 0; i <= frameCount; i++) {
    const time = i / simulationHz;
    const pose = poseAt(timeline, time, .96, true);
    filtered = filterChannels(filtered, pose, 1 / simulationHz);
    const fade = Math.min(ease(clamp((duration - time) / .14)), pose.pause ?? 1);
    const weights = Object.fromEntries(Object.entries(filtered).map(([key, value]) => [key, value * fade]));
    frames.push({id: pose.id, weights});
  }
  return {duration, frames};
}

const demonstrations = {
  en: prepareSimulation('Meet me by the bookshop. We can have coffee at five.', 'en'),
  zh: prepareSimulation('你好，我在街角等你。我们一起去喝咖啡吧。', 'zh'),
};

export function simulatedSpeech(time, {lang = 'en'} = {}) {
  const {duration, frames} = demonstrations[lang] || demonstrations.en;
  const frame = (((time % duration) + duration) % duration) * simulationHz;
  const index = Math.floor(frame);
  const fraction = frame - index;
  const from = frames[index];
  const to = frames[index + 1] ?? from;
  const weights = {};
  for (const key of channels) {
    const value = (from.weights[key] || 0) * (1 - fraction) + (to.weights[key] || 0) * fraction;
    if (value > .001) weights[key] = value;
  }
  return speechFrame(separateVowels(weights, from.id));
}

export { poseAt as sampleTextPose };
