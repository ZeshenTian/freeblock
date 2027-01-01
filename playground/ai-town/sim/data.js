// Static resident profiles, initial Day-1 balances, and district geography
// extracted from commit dd6a63f4 (src/lake/life/ten/* and src/lake/life/town.js).

import {INTERIORS, VISIT_INTERIOR_IDS} from '../scene/shops.js';

export const SAVE_VERSION = 2;
export const BEDTIME = 150; // 07:00 + 150 simulated seconds * 6 minutes = 22:00
export const FIXED_HZ = 30;
export const FIXED_STEP = 1 / FIXED_HZ;
export const BEDTIME_STEPS = BEDTIME * FIXED_HZ;
export const EVENING_TIME = 110; // 18:00

export const INITIAL_TREASURY = 200;
export const INITIAL_SHOP_CASH = 40;
export const DEFAULT_PRICE = 3;
export const DEFAULT_TAX = 0;
export const DEFAULT_SUBSIDY = 0;

export const TRADES = {
  bakery: { name: '面包店', stops: ['till', 'round'], wage: 12, quote: 14, initStock: 6, dailyOrders: 2 },
  books: { name: '旧书摊', stops: ['print', 'counter'], wage: 14, quote: 16, initStock: 2, dailyOrders: 2 },
  dock: { name: '花店', stops: ['crates', 'cart'], wage: 16, quote: 18, initStock: 2, dailyOrders: 2 },
};

export const WORK_VERB = {
  bakery: '烤面包',
  books: '整理旧书',
  dock: '搬花箱',
};

// Public standing spots on the west and east banks of the town.
const BASE_PLACES = {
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
  landing: [-6.27, -19.7, '码头装货点'],
  pier: [-6.27, -18.59, '码头路口'],
};

const HOMES = {
  Marta: [-9.1, 3.9, '咖啡馆楼上'],
  Gino: [-9, -22.3, '西岸 10 号'],
  Leo: [-9.6, -2.9, '西岸 16 号南门'],
  Gabriella: [-9.68, -8.8, '西岸 16 号'],
  Arturo: [-9.4, -16.2, '西岸 12 号南门'],
  Bianca: [-9.4, -19.8, '西岸 12 号'],
  Ada: [8, -4.3, '东岸 15 号'],
  Nora: [9, -17.8, '东岸 11 号'],
  Luca: [8.2, 1.5, '东岸 17 号北门'],
  Sofia: [8.1, 6.8, '东岸 17 号'],
};

const DISTRICT_PLACES = {
  starter: [-7.35, -6.1, '面包店外炉'],
  crates: [8, -15.6, '花店货箱'],
  cart: [7.8, -14.4, '花店货车'],
  alley: [10.6, -8, '陶器巷口'],
  arcade: [7.6, 2.3, '杂货铺廊下'],
  shop: [7.6, 3.5, '杂货铺门前'],
  eastQuay: [6.1, -3.7, '东岸河堤'],
  eastStop: [6, -4.9, '东岸河堤'],
  petals: [6.5, -12.7, '花车旁'],
};

export const PLACES = {
  ...BASE_PLACES,
  ...Object.fromEntries(Object.entries(HOMES).map(([id, spot]) => ['home' + id, spot])),
  ...DISTRICT_PLACES,
  ...INTERIORS,
};

export const ACTIVITY_STOPS = {
  meal: ['order', 'oven'],
  visit: [
    ...VISIT_INTERIOR_IDS,
    'shade', 'shadeVisit', 'visit', 'quay', 'steps', 'stop',
    'arcade', 'shop', 'eastQuay', 'eastStop', 'flower', 'petals',
  ],
  walk: [
    'mill', 'lookout', 'square', 'lane', 'bench', 'rail',
    'alley', 'shop', 'eastQuay', 'flower',
  ],
  rest: [
    'bench', 'shade', 'steps', 'quay', 'mill', 'square', 'door', 'lane',
    'arcade', 'eastStop', 'petals', 'alley',
  ],
};

// Ordered resident definitions matching tenIds in dd6a63f4 with 6-dimension traits (1-5).
export const RESIDENTS = [
  {
    id: 'Marta', name: '玛尔塔', age: 27, home: 'homeMarta', cash: 6, energy: 84,
    skills: { bakery: 1, books: 3, dock: 1 }, social: 4, pace: 1.041,
    traits: { extraversion: 4, ambition: 4, risk: 3, altruism: 4, thrift: 3, duty: 5 },
    goal: '和街坊合印一本老照片',
  },
  {
    id: 'Gino', name: '吉诺', age: 73, home: 'homeGino', cash: 2, energy: 32,
    skills: { bakery: 1, books: 1, dock: 3 }, social: 5, pace: 1.041,
    traits: { extraversion: 5, ambition: 2, risk: 1, altruism: 5, thrift: 4, duty: 4 },
    goal: '把磨坊留下的酵头交给能接手的人',
  },
  {
    id: 'Leo', name: '莱奥', age: 32, home: 'homeLeo', cash: 3, energy: 68,
    skills: { bakery: 3, books: 1, dock: 2 }, social: 3, pace: 1.041,
    traits: { extraversion: 3, ambition: 4, risk: 4, altruism: 3, thrift: 2, duty: 4 },
    goal: '独自守一班早炉',
  },
  {
    id: 'Gabriella', name: '加布里埃拉', age: 57, home: 'homeGabriella', cash: 54, energy: 78,
    skills: { bakery: 5, books: 1, dock: 1 }, social: 2, pace: 1.107,
    traits: { extraversion: 2, ambition: 3, risk: 2, altruism: 3, thrift: 5, duty: 5 },
    goal: '教会一个人接早炉',
  },
  {
    id: 'Arturo', name: '阿图罗', age: 41, home: 'homeArturo', cash: 13, energy: 65,
    skills: { bakery: 1, books: 2, dock: 4 }, social: 4, pace: 1.107,
    traits: { extraversion: 4, ambition: 3, risk: 3, altruism: 4, thrift: 3, duty: 5 },
    goal: '给花店送完三车花',
  },
  {
    id: 'Bianca', name: '比安卡', age: 29, home: 'homeBianca', cash: 39, energy: 82,
    skills: { bakery: 2, books: 5, dock: 1 }, social: 2, pace: 1.107,
    traits: { extraversion: 2, ambition: 4, risk: 2, altruism: 2, thrift: 4, duty: 4 },
    goal: '和搭档一起整理完两批旧明信片',
  },
  {
    id: 'Ada', name: '阿达', age: 39, home: 'homeAda', cash: 18, energy: 76,
    skills: { bakery: 4, books: 2, dock: 1 }, social: 4, pace: 1.087,
    traits: { extraversion: 4, ambition: 5, risk: 4, altruism: 4, thrift: 3, duty: 4 },
    goal: '用老酵头烤一炉自己的面包',
  },
  {
    id: 'Nora', name: '诺拉', age: 26, home: 'homeNora', cash: 7, energy: 91,
    skills: { bakery: 1, books: 3, dock: 2 }, social: 5, pace: 1.219,
    traits: { extraversion: 5, ambition: 4, risk: 4, altruism: 3, thrift: 2, duty: 3 },
    goal: '在书摊学会独立编目',
  },
  {
    id: 'Luca', name: '卢卡', age: 35, home: 'homeLuca', cash: 22, energy: 72,
    skills: { bakery: 2, books: 1, dock: 4 }, social: 2, pace: 1.088,
    traits: { extraversion: 2, ambition: 3, risk: 2, altruism: 2, thrift: 5, duty: 4 },
    goal: '用搬花工钱买手推车',
  },
  {
    id: 'Sofia', name: '索菲娅', age: 33, home: 'homeSofia', cash: 11, energy: 83,
    skills: { bakery: 3, books: 3, dock: 1 }, social: 3, pace: 1.182,
    traits: { extraversion: 3, ambition: 5, risk: 3, altruism: 3, thrift: 4, duty: 3 },
    goal: '在书摊和面包店各挣一份工钱',
  },
];

export function minutesOfDay(t) {
  return Math.min(22 * 60, 7 * 60 + Math.floor(t * 6 + 1e-8));
}

export function timeOfDay(t) {
  const m = minutesOfDay(t);
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
}
