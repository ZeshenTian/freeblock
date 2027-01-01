// Automated unit + real headless Chrome self-test for playground/ai-town/hud/ (P0-P6).
// Zero external npm dependencies: uses Node built-in assert, http, WebSocket, and local Chrome CDP.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildComparisonSignature,
  buildEventsSignature,
  findSelectedPerson,
  formatDay,
  formatEnergy,
  formatEventDelta,
  formatTime,
  formatYuan,
  getEventCausalChain,
  getLedgerSummary,
  getResidentEvents,
  getResidentMemories,
  getResidentRelations,
  getResidentTraits,
  getTimePeriodLabel,
  isVisibleResidentEvent,
  normalizeCapacity,
  normalizeSpeed,
} from './format.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../..');
const ARTIFACTS_DIR = path.join(REPO_ROOT, 'artifacts/fb2');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

function findChromeBinary() {
  for (const candidate of CHROME_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error(`Headless Chrome binary not found. Checked: ${CHROME_CANDIDATES.join(', ')}`);
}

// ---------------------------------------------------------------------------
// 1. Pure unit tests for format.js & i18n.js (P0 + P1-6)
// ---------------------------------------------------------------------------
function runUnitTests() {
  // P0 formatting parity
  assert.equal(formatDay(1), '第 1 天');
  assert.equal(formatDay(3.9), '第 3 天');
  assert.equal(formatDay(undefined), '第 1 天');
  assert.equal(formatDay(2, 'en'), 'Day 2');

  assert.equal(formatTime('7:05'), '07:05');
  assert.equal(formatTime('07:00'), '07:00');
  assert.equal(formatTime('18:45'), '18:45');
  assert.equal(formatTime('bad'), '07:00');

  assert.equal(getTimePeriodLabel('07:00'), '清晨');
  assert.equal(getTimePeriodLabel('08:59'), '清晨');
  assert.equal(getTimePeriodLabel('09:00'), '上午');
  assert.equal(getTimePeriodLabel('12:30'), '中午');
  assert.equal(getTimePeriodLabel('15:20'), '下午');
  assert.equal(getTimePeriodLabel('19:10'), '傍晚');
  assert.equal(getTimePeriodLabel('21:30'), '夜晚');
  assert.equal(getTimePeriodLabel('07:00', 'en'), 'Dawn');
  assert.equal(getTimePeriodLabel('15:20', 'en'), 'Afternoon');

  assert.equal(formatYuan(18), '18 元');
  assert.equal(formatYuan(30), '30 元');
  assert.equal(formatYuan(12.5), '12.5 元');
  assert.equal(formatYuan(undefined), '0 元');
  assert.equal(formatYuan(30, 'en'), '¥30');

  assert.deepEqual(formatEnergy(86.4), { value: 86, label: '86', level: 'high' });
  assert.deepEqual(formatEnergy(45), { value: 45, label: '45', level: 'mid' });
  assert.deepEqual(formatEnergy(12), { value: 12, label: '12', level: 'low' });
  assert.deepEqual(formatEnergy(140), { value: 100, label: '100', level: 'high' });

  assert.equal(normalizeCapacity(1), 1);
  assert.equal(normalizeCapacity(2), 2);
  assert.equal(normalizeCapacity(99), 2);

  assert.equal(normalizeSpeed(0), 0);
  assert.equal(normalizeSpeed(1), 1);
  assert.equal(normalizeSpeed(6), 6);
  assert.equal(normalizeSpeed(3), 1);

  // Event filtering & full-graph causal tracing
  assert.equal(isVisibleResidentEvent({ kind: 'choice' }), false);
  assert.equal(isVisibleResidentEvent({ kind: 'apply' }), false);
  assert.equal(isVisibleResidentEvent({ kind: 'depart' }), false);
  assert.equal(isVisibleResidentEvent({ kind: 'arrival' }), false);
  assert.equal(isVisibleResidentEvent({ kind: 'complete' }), false);
  assert.equal(isVisibleResidentEvent({ kind: 'evening' }), false);
  assert.equal(isVisibleResidentEvent({ kind: 'wage' }), true);
  assert.equal(isVisibleResidentEvent({ kind: 'grant' }), true);
  assert.equal(isVisibleResidentEvent({ kind: 'bond' }), true);

  const sampleFrame = Object.freeze({
    day: 2,
    time: '12:15',
    ended: false,
    capacity: 2,
    treasury: 120,
    price: 3,
    tax: 10,
    subsidy: 2,
    shops: Object.freeze({
      bakery: Object.freeze({ cash: 42, name: '面包店', wage: 12, stock: 8, orders: 5 }),
      books: Object.freeze({ cash: 38, name: '旧书摊', wage: 14, stock: 6, orders: 3 }),
      dock: Object.freeze({ cash: 55, name: '花店', wage: 16, stock: 9, orders: 4 }),
    }),
    people: Object.freeze([
      Object.freeze({
        id: 'Ada',
        name: '阿达',
        cash: 30,
        energy: 72,
        social: 4,
        job: 'bakery',
        traits: Object.freeze({
          duty: 5,
          extraversion: 4,
          ambition: 4,
          risk: 3,
          altruism: 3,
          thrift: 4,
        }),
        trust: Object.freeze({ Nora: 3, Milo: -1, Lina: 0, Ada: 5 }),
        memories: Object.freeze(['在面包店领到第一份工钱', '和诺拉约定傍晚去花桥']),
      }),
      Object.freeze({ id: 'Nora', name: '诺拉', cash: 22, energy: 80 }),
      Object.freeze({ id: 'Milo', name: '米洛', cash: 40, energy: 78 }),
    ]),
    events: Object.freeze([
      Object.freeze({ id: 90, day: 1, kind: 'intervene', who: ['bakery'], text: '调整面包店日薪至 16 元', cause: null, time: '18:00' }),
      Object.freeze({ id: 91, day: 1, kind: 'wage', who: ['bakery', 'Ada'], text: '第一天工钱', cause: null, time: '12:00', amount: 12 }),
      Object.freeze({ id: 1, day: 2, kind: 'choice', who: ['Ada'], text: '去面包店上工，备选买早餐', cause: null, time: '07:00' }),
      Object.freeze({ id: 2, day: 2, kind: 'apply', who: ['Ada'], text: '申请面包店班次', cause: 1, time: '07:00' }),
      Object.freeze({ id: 3, day: 2, kind: 'reserve', who: ['Ada'], text: '接下面包店的班', cause: 2, time: '07:01' }),
      Object.freeze({ id: 4, day: 2, kind: 'complete', who: ['Ada'], text: '在面包店收工', cause: 3, time: '12:00', before: 86, after: 52 }),
      Object.freeze({
        id: 5,
        day: 2,
        kind: 'wage',
        who: ['bakery', 'Ada'],
        text: '阿达领到面包店工钱 16 元',
        cause: 4,
        policyCause: 90,
        time: '12:00',
        amount: 16,
        before: [40, 18],
        after: [24, 34],
      }),
      Object.freeze({ id: 6, day: 2, kind: 'meet', who: ['Nora'], text: '诺拉在花车旁摆花', cause: null, time: '08:00' }),
    ]),
  });

  assert.equal(findSelectedPerson(sampleFrame, 'Ada')?.name, '阿达');
  assert.equal(findSelectedPerson(sampleFrame, 'Missing'), null);
  assert.equal(findSelectedPerson(sampleFrame, null), null);

  // Resident feed filters out past day (day 1) and internal choice/apply/complete, keeping Day 2 reserve + wage
  const adaEvents = getResidentEvents(sampleFrame, 'Ada');
  assert.equal(adaEvents.length, 2);
  assert.equal(adaEvents[0].key, '3');
  assert.equal(adaEvents[1].key, '5');
  assert.equal(adaEvents[1].amountText, '16 元');
  assert.equal(adaEvents[1].deltaText, '余额 18→34');
  assert.equal(adaEvents[1].causeText, '因：12:00 在面包店收工');
  assert.equal(adaEvents[1].policyText, '政策：第1天 18:00 调整面包店日薪至 16 元');
  // Full causal chain includes cross-day policyCause (#90) + internal choice/apply/complete steps!
  assert.equal(adaEvents[1].chain.length, 6);
  assert.equal(adaEvents[1].chain[0].isPolicy, true);
  assert.equal(adaEvents[1].chain[0].dayTag, '第1天');
  assert.equal(adaEvents[1].chain[1].text, '去面包店上工，备选买早餐');
  assert.equal(adaEvents[1].chain[5].deltaText, '余额 18→34');

  // Cycle protection in causal chain
  const cyclicFrame = {
    events: [
      { id: 1, kind: 'wage', who: ['Ada'], text: 'A', cause: 2, time: '08:00' },
      { id: 2, kind: 'wage', who: ['Ada'], text: 'B', cause: 1, time: '08:01' },
    ],
  };
  assert.equal(getEventCausalChain(cyclicFrame, 1).length, 2);

  // Delta formatting
  assert.equal(formatEventDelta(sampleFrame.events[6], 'Ada', 'en'), 'Balance 18→34');
  assert.equal(formatEventDelta(sampleFrame.events[6], 'bakery', 'zh'), '余额 40→24');

  // Memories, canonical 6-dim traits, directional trust
  const ada = sampleFrame.people[0];
  assert.deepEqual(getResidentMemories(ada), ['在面包店领到第一份工钱', '和诺拉约定傍晚去花桥']);
  const traitsZh = getResidentTraits(ada, 'zh');
  assert.deepEqual(
    traitsZh.map((tr) => tr.key),
    ['extraversion', 'ambition', 'risk', 'altruism', 'thrift', 'duty'],
  );
  assert.equal(traitsZh[0].label, '外向');
  assert.equal(getResidentTraits(ada, 'en')[5].label, 'Duty');

  const rels = getResidentRelations(sampleFrame, ada);
  assert.equal(rels.length, 2);
  assert.deepEqual(rels[0], { id: 'Nora', name: '诺拉', trust: 3, text: '+3', tone: 'pos' });
  assert.deepEqual(rels[1], { id: 'Milo', name: '米洛', trust: -1, text: '-1', tone: 'neg' });

  // Ledger summary includes multi-day date tags and cross-day policyCause
  const ledger = getLedgerSummary(sampleFrame, 'zh');
  assert.equal(ledger.treasury, 120);
  assert.equal(ledger.residentsCash, 92);
  assert.equal(ledger.shopsCash, 135);
  assert.equal(ledger.shops.length, 3);
  assert.equal(ledger.shops[0].wage, 12);
  assert.equal(ledger.transfers.length, 2);
  assert.equal(ledger.transfers[0].dayTag, '第2天');
  assert.equal(ledger.transfers[0].chain.length, 6);
  assert.equal(ledger.transfers[1].dayTag, '第1天');

  const sig1 = buildEventsSignature(adaEvents);
  const sig2 = buildEventsSignature(getResidentEvents(sampleFrame, 'Ada'));
  assert.equal(sig1, sig2);

  const comp = [
    { capacity: 2, label: '干预前', name: '阿达', cash: 30, wages: 12, summary: '原状' },
    { capacity: 2, label: '干预后', current: true, name: '阿达', cash: 45, wages: 18, summary: '加薪后' },
  ];
  assert.notEqual(buildComparisonSignature(comp, 2, 'zh'), buildComparisonSignature(comp, 2, 'en'));
}

// ---------------------------------------------------------------------------
// 2. Self-contained local HTTP harness serving HUD module + mock scene page
// ---------------------------------------------------------------------------
function buildHarnessHtml() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>FreeBlock 2.0 HUD Self-Test</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #dce8ee; }
    #app { position: fixed; inset: 0; width: 100%; height: 100%; }
    #scene-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      cursor: grab;
    }
    #scene-canvas:active { cursor: grabbing; }
    #hud-layer {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div id="app">
    <canvas id="scene-canvas"></canvas>
    <div id="hud-layer"></div>
  </div>
  <script type="module">
    import { mountHud } from '/hud/index.js';

    const canvas = document.getElementById('scene-canvas');
    const ctx = canvas.getContext('2d');
    const hudLayer = document.getElementById('hud-layer');

    const PEOPLE_BASE = [
      {
        id: 'Ada', name: '阿达', age: 24, cash: 18, energy: 86, x: -4.2, z: 2.1, yaw: 0.4,
        moving: true, action: '过桥去面包店找早班', why: '想趁清晨岗位充足先赚一份工钱',
        goal: '攒够钱买一台新烤炉', place: '石桥东口',
        social: 4, job: 'bakery',
        traits: { extraversion: 4, ambition: 4, risk: 3, altruism: 3, thrift: 4, duty: 5 },
        trust: { Nora: 3, Milo: 2, Bram: -1 },
        memories: ['清晨在花桥上与诺拉打招呼', '去年在面包店学会了揉老酵头'],
      },
      {
        id: 'Nora', name: '诺拉', age: 27, cash: 25, energy: 82, x: 3.1, z: -1.4, yaw: 1.2,
        moving: false, action: '在花车旁整理清晨鲜花', why: '早市刚开摊，先把花束摆整齐',
        goal: '让花车成为镇上最热闹的角落', place: '中心花车',
        social: 5, job: 'dock',
        traits: { extraversion: 5, ambition: 3, risk: 2, altruism: 4, thrift: 3, duty: 4 },
        trust: { Ada: 3 },
        memories: ['答应和阿达傍晚一起看花桥'],
      },
      {
        id: 'Milo', name: '米洛', age: 31, cash: 40, energy: 78, x: 5.5, z: 2.8, yaw: 2.1,
        moving: false, action: '给面包店烤炉升温', why: '第一批黄油面包要赶在八点出炉',
        goal: '把面包店经营成小镇口碑老店', place: '湖畔面包店',
        social: 3, job: 'bakery',
        traits: { extraversion: 3, ambition: 4, risk: 2, altruism: 3, thrift: 5, duty: 5 },
        trust: { Ada: 2 },
        memories: [],
      },
      { id: 'Lina', name: '琳娜', age: 22, cash: 19, energy: 90, x: -6.0, z: -3.2, yaw: 0.1, moving: true, action: '沿湖岸步行去旧书摊', why: '听说今早会来一批新旧绘本', goal: '整理出一套小镇风物志', place: '湖岸步道', social: 3, job: 'books', traits: { extraversion: 3, ambition: 4, risk: 3, altruism: 4, thrift: 3, duty: 4 }, trust: {}, memories: [] },
      { id: 'Owen', name: '欧文', age: 35, cash: 32, energy: 74, x: 1.2, z: 4.5, yaw: -0.5, moving: false, action: '擦拭旧书摊木柜', why: '开摊前清理露水防止书页受潮', goal: '让每本旧书都找到新主人', place: '旧书摊', social: 2, job: 'books', traits: { extraversion: 2, ambition: 3, risk: 1, altruism: 4, thrift: 5, duty: 5 }, trust: {}, memories: [] },
      { id: 'Tessa', name: '苔莎', age: 29, cash: 28, energy: 84, x: -2.0, z: -4.1, yaw: 0.8, moving: true, action: '提着篮子去集市买面粉', why: '家里存粮快见底了', goal: '每周做一顿丰盛邻里晚餐', place: '南街广场', social: 4, job: null, traits: { extraversion: 4, ambition: 2, risk: 2, altruism: 5, thrift: 4, duty: 4 }, trust: {}, memories: [] },
      { id: 'Bram', name: '布拉姆', age: 41, cash: 51, energy: 68, x: 7.4, z: -2.2, yaw: -1.4, moving: false, action: '在码头检查木船缆绳', why: '清晨起风，确认渡船停靠稳妥', goal: '修好老渡口的灯柱', place: '北岸码头', social: 2, job: 'dock', traits: { extraversion: 2, ambition: 3, risk: 4, altruism: 3, thrift: 4, duty: 5 }, trust: {}, memories: [] },
      { id: 'Iris', name: '艾丽丝', age: 26, cash: 21, energy: 88, x: -0.8, z: 0.6, yaw: 0.3, moving: true, action: '在石桥边写生记录晨光', why: '清晨水面反光最柔和', goal: '画满一整本湖畔明信片', place: '石桥中段', social: 3, job: null, traits: { extraversion: 3, ambition: 4, risk: 4, altruism: 4, thrift: 2, duty: 3 }, trust: {}, memories: [] },
    ];

    const SHOPS_BASE = {
      bakery: { cash: 40, name: '面包店', wage: 12, stock: 10, orders: 6 },
      books: { cash: 36, name: '旧书摊', wage: 14, stock: 8, orders: 4 },
      dock: { cash: 48, name: '花店', wage: 16, stock: 12, orders: 5 },
    };

    // Full-graph events including a prior-day policy intervention + internal steps + outcomes.
    const EVENTS_CAP2 = [
      { id: 90, day: 1, kind: 'intervene', who: ['bakery'], text: '上调面包店日薪至 12 元', cause: null, time: '18:00' },
      { id: 91, day: 1, kind: 'wage', who: ['bakery', 'Ada'], text: '前一日工钱记录', cause: null, time: '12:00', amount: 10 },
      { id: 98, day: 2, kind: 'choice', who: ['Ada'], text: '去面包店上工，备选买早餐', cause: null, time: '07:00' },
      { id: 99, day: 2, kind: 'apply', who: ['Ada'], text: '申请面包店班次', cause: 98, time: '07:01' },
      { id: 100, day: 2, kind: 'reserve', who: ['Ada'], text: '接下面包店的班（每店 2 岗）', cause: 99, time: '07:02' },
      { id: 101, day: 2, kind: 'cross', who: ['Ada'], text: '清晨从南岸过桥前往湖畔面包店', cause: 100, time: '07:12' },
      { id: 102, day: 2, kind: 'complete', who: ['Ada'], text: '在面包店收工', cause: 101, time: '12:08', before: 86, after: 52 },
      { id: 103, day: 2, kind: 'wage', who: ['bakery', 'Ada'], text: '在面包店完成工作并领到工钱', cause: 102, policyCause: 90, time: '12:10', amount: 12, before: [40, 18], after: [28, 30] },
    ];

    const EVENTS_CAP1 = [
      { id: 101, kind: 'blocked', who: ['Ada'], text: '面包店仅 1 岗已满，阿达落选', cause: null, time: '07:45' },
      { id: 102, kind: 'blocked', who: ['Ada'], text: '转去旧书摊同样落选', cause: 101, time: '08:30' },
      { id: 103, kind: 'meet', who: ['Ada', 'Nora'], text: '去花车旁见 Nora 聊天歇脚', cause: 102, time: '09:40' },
    ];

    const COMPARISON_P0 = [
      { capacity: 2, name: '阿达', cash: 30, wages: 12, summary: '过桥，面包店完成工作领 12 元，日终 30 元' },
      { capacity: 1, name: '阿达', cash: 18, wages: 0, summary: '面包店与旧书摊落选，去花车旁见 Nora，日终 18 元' },
    ];

    const COMPARISON_INTERVENE = [
      { label: '干预前', capacity: 2, name: '阿达', cash: 30, wages: 12, summary: '原日薪 12 元，明日收盘 30 元' },
      { label: '干预后', current: true, capacity: 2, name: '阿达', cash: 44, wages: 20, summary: '加薪至 20 元并获拨款，明日收盘 44 元' },
    ];

    const state = {
      frame: {
        day: 1,
        time: '07:00',
        ended: false,
        capacity: 2,
        treasury: 150,
        price: 3,
        tax: 5,
        subsidy: 1,
        shops: structuredClone(SHOPS_BASE),
        people: structuredClone(PEOPLE_BASE),
        events: [],
      },
      ui: {
        selectedId: null,
        follow: false,
        speed: 1,
        canRestore: false,
        canUndo: false,
        canLoad: false,
        lang: 'zh',
        notice: '',
        comparison: null,
      },
      commands: [],
      canvasClicks: 0,
      canvasDragCount: 0,
      dragging: false,
      rafTicks: 0,
    };

    function drawBackdrop() {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#a8cbe0');
      sky.addColorStop(0.45, '#e8dec5');
      sky.addColorStop(0.62, '#92b99b');
      sky.addColorStop(1, '#5d8f9e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#8aa88e';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.56);
      ctx.quadraticCurveTo(w * 0.25, h * 0.36, w * 0.55, h * 0.5);
      ctx.quadraticCurveTo(w * 0.82, h * 0.62, w, h * 0.44);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#dfd0b4';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.62, w * 0.32, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      const roofs = [
        [0.42, 0.47, 54, 30, '#c27a52'],
        [0.54, 0.45, 62, 34, '#b86843'],
        [0.64, 0.51, 48, 26, '#c88959'],
        [0.34, 0.54, 46, 26, '#aa6c49'],
      ];
      for (const [rx, ry, rw, rh, color] of roofs) {
        ctx.fillStyle = '#efe2c7';
        ctx.fillRect(w * rx, h * ry + rh * 0.5, rw, rh * 0.75);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(w * rx - 6, h * ry + rh * 0.55);
        ctx.lineTo(w * rx + rw / 2, h * ry);
        ctx.lineTo(w * rx + rw + 6, h * ry + rh * 0.55);
        ctx.closePath();
        ctx.fill();
      }

      const adaX = w * 0.52;
      const adaY = h * 0.62;
      ctx.fillStyle = state.ui.selectedId === 'Ada' ? '#bd6322' : '#2d6651';
      ctx.beginPath();
      ctx.arc(adaX, adaY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff9ec';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#2c2319';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.ui.lang === 'en' ? 'Ada' : '阿达', adaX, adaY - 18);
    }

    canvas.addEventListener('pointerdown', () => { state.dragging = true; });
    canvas.addEventListener('pointermove', () => { if (state.dragging) state.canvasDragCount += 1; });
    window.addEventListener('pointerup', () => { state.dragging = false; });
    canvas.addEventListener('click', (ev) => {
      state.canvasClicks += 1;
      const adaX = window.innerWidth * 0.52;
      const adaY = window.innerHeight * 0.62;
      if (Math.hypot(ev.clientX - adaX, ev.clientY - adaY) <= 28) {
        state.ui.selectedId = 'Ada';
      }
    });

    const hud = mountHud(hudLayer, {
      onCommand(cmd) {
        state.commands.push(cmd);
        if (cmd.type === 'speed') {
          state.ui.speed = cmd.value;
        } else if (cmd.type === 'select') {
          state.ui.selectedId = cmd.id;
          if (!cmd.id) state.ui.follow = false;
        } else if (cmd.type === 'follow') {
          state.ui.follow = Boolean(cmd.enabled);
        } else if (cmd.type === 'language') {
          state.ui.lang = state.ui.lang === 'en' ? 'zh' : 'en';
        } else if (cmd.type === 'save') {
          state.ui.canLoad = true;
          state.ui.notice = state.ui.lang === 'en' ? 'Snapshot saved' : '已保存当前进度';
        } else if (cmd.type === 'load') {
          state.ui.notice = state.ui.lang === 'en' ? 'Snapshot restored' : '已读取存档';
        } else if (cmd.type === 'finish') {
          state.frame.ended = true;
          state.frame.time = '22:00';
          state.ui.speed = 0;
        } else if (cmd.type === 'nextDay') {
          state.frame.day += 1;
          state.frame.ended = false;
          state.frame.time = '07:00';
          state.ui.speed = 1;
        } else if (cmd.type === 'undo') {
          state.ui.canUndo = false;
          state.ui.notice = state.ui.lang === 'en' ? 'Intervention undone' : '已撤回上次干预';
        } else if (cmd.type === 'reset') {
          state.frame.day = 1;
          state.frame.time = '07:00';
          state.frame.ended = false;
          state.ui.canUndo = false;
          state.ui.canRestore = false;
          state.ui.comparison = null;
          state.ui.notice = '已重开小镇';
        } else if (cmd.type === 'intervene') {
          state.ui.canUndo = true;
          if (cmd.kind === 'wage' && state.frame.shops[cmd.shop]) {
            state.frame.shops[cmd.shop].wage = cmd.value;
          } else if (cmd.kind === 'capacity') {
            state.frame.capacity = cmd.value;
          } else if (cmd.kind === 'price') {
            state.frame.price = cmd.value;
          } else if (cmd.kind === 'tax') {
            state.frame.tax = cmd.value;
          } else if (cmd.kind === 'subsidy') {
            state.frame.subsidy = cmd.value;
          } else if (cmd.kind === 'grant') {
            const p = state.frame.people.find((x) => x.id === cmd.id);
            if (p) {
              p.cash += cmd.value;
              state.frame.treasury -= cmd.value;
            }
          } else if (cmd.kind === 'social') {
            const p = state.frame.people.find((x) => x.id === cmd.id);
            if (p) p.social = cmd.value;
          } else if (cmd.kind === 'trust') {
            const p = state.frame.people.find((x) => x.id === cmd.id);
            if (p) {
              p.trust = p.trust || {};
              p.trust[cmd.target] = cmd.value;
            }
          } else if (cmd.kind === 'quit') {
            const p = state.frame.people.find((x) => x.id === cmd.id);
            if (p) p.job = null;
          } else if (cmd.kind === 'start') {
            const p = state.frame.people.find((x) => x.id === cmd.id);
            if (p) p.job = cmd.shop;
          }
          state.ui.notice = state.ui.lang === 'en' ? 'Applied: ' + cmd.kind : '已执行干预：' + cmd.kind;
        } else if (cmd.type === 'replay') {
          state.frame.capacity = cmd.capacity;
          state.frame.time = '07:00';
          state.frame.ended = false;
          state.ui.canRestore = cmd.capacity !== 2;
          if (cmd.capacity === 1) {
            state.frame.events = structuredClone(EVENTS_CAP1);
            state.frame.people = structuredClone(PEOPLE_BASE);
            state.frame.people[0].cash = 18;
            state.frame.people[0].energy = 79;
            state.frame.people[0].place = '中心花车';
            state.frame.people[0].action = '在花车旁和诺拉聊天';
            state.frame.people[0].why = '面包店与旧书摊都只有 1 岗且已满，顺路歇脚';
          } else {
            state.frame.events = structuredClone(EVENTS_CAP2);
            state.frame.people = structuredClone(PEOPLE_BASE);
            state.frame.people[0].cash = 30;
            state.frame.people[0].energy = 68;
            state.frame.people[0].place = '湖畔面包店';
            state.frame.people[0].action = '刚领完早班工钱准备吃午饭';
            state.frame.people[0].why = '双岗顺利入选面包店并完成了早班工作';
          }
        } else if (cmd.type === 'compare') {
          state.ui.comparison = structuredClone(state.ui.canUndo ? COMPARISON_INTERVENE : COMPARISON_P0);
        } else if (cmd.type === 'dismissComparison') {
          state.ui.comparison = null;
        } else if (cmd.type === 'restore') {
          state.frame.capacity = 2;
          state.frame.time = '07:00';
          state.frame.ended = false;
          state.frame.people = structuredClone(PEOPLE_BASE);
          state.frame.events = [];
          state.ui.canRestore = false;
        }
        hud.render(structuredClone(state.frame), structuredClone(state.ui));
      },
    });

    function tick() {
      state.rafTicks += 1;
      drawBackdrop();
      hud.render(structuredClone(state.frame), structuredClone(state.ui));
      if (!window.__hudDestroyed) {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);

    window.__testApi = {
      state,
      hud,
      setMiddayCap2Ada() {
        state.frame.day = 2;
        state.frame.capacity = 2;
        state.frame.time = '12:15';
        state.frame.ended = false;
        state.frame.people = structuredClone(PEOPLE_BASE);
        state.frame.people[0].cash = 30;
        state.frame.people[0].energy = 72;
        state.frame.people[0].place = '湖畔面包店';
        state.frame.people[0].action = '领完面包店工钱整理围裙';
        state.frame.people[0].why = '清晨过桥赶上双岗早班，顺利完成工作';
        state.frame.events = structuredClone(EVENTS_CAP2);
        hud.render(structuredClone(state.frame), structuredClone(state.ui));
      },
      selectResident(id) {
        state.ui.selectedId = id;
        hud.render(structuredClone(state.frame), structuredClone(state.ui));
      },
      setDayEnded(ended) {
        state.frame.ended = Boolean(ended);
        state.frame.time = ended ? '21:00' : '07:00';
        hud.render(structuredClone(state.frame), structuredClone(state.ui));
      },
      setManyEventsForScrollTest() {
        const extra = [];
        for (let i = 1; i <= 14; i += 1) {
          extra.push({
            id: 500 + i,
            kind: 'step',
            who: ['Ada'],
            text: '阿达在湖畔街道完成第 ' + i + ' 项日常准备',
            cause: i > 1 ? 500 + i - 1 : null,
            time: String(7 + Math.floor(i / 2)).padStart(2, '0') + ':' + (i % 2 === 0 ? '30' : '10'),
          });
        }
        state.frame.events = extra;
        hud.render(structuredClone(state.frame), structuredClone(state.ui));
      },
      forceRenderFrames(count) {
        for (let i = 0; i < count; i += 1) {
          hud.render(structuredClone(state.frame), structuredClone(state.ui));
        }
      },
      destroyHud() {
        window.__hudDestroyed = true;
        hud.destroy();
        hud.render(structuredClone(state.frame), structuredClone(state.ui));
      },
    };
  </script>
</body>
</html>`;
}

function startStaticServer() {
  const hudDir = __dirname;
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buildHarnessHtml());
      return;
    }
    if (urlPath.startsWith('/hud/')) {
      const rel = urlPath.slice('/hud/'.length);
      const safePath = path.resolve(hudDir, rel);
      if (!safePath.startsWith(hudDir) || !fs.existsSync(safePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(fs.readFileSync(safePath));
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

// ---------------------------------------------------------------------------
// 3. Minimal zero-dependency Chrome DevTools Protocol client
// ---------------------------------------------------------------------------
class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws = null;
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.code}: ${msg.error.message}`));
        else resolve(msg.result);
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method);
        if (handlers) {
          for (const fn of handlers) fn(msg.params);
        }
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Page eval exception: ${res.exceptionDetails.text} ${JSON.stringify(res.exceptionDetails.exception || {})}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async clickPoint(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
    await sleep(55);
  }

  async dragPoints(x1, y1, x2, y2) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1, y: y1, button: 'none', buttons: 0 });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 5; i += 1) {
      const mx = x1 + ((x2 - x1) * i) / 5;
      const my = y1 + ((y2 - y1) * i) / 5;
      await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mx, y: my, button: 'left', buttons: 1 });
      await sleep(16);
    }
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', buttons: 0, clickCount: 1 });
    await sleep(50);
  }

  async clickSelector(selector) {
    const rect = await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height, hidden: el.hidden };
    })()`);
    assert.ok(rect && rect.width > 0 && rect.height > 0 && !rect.hidden, `Selector not clickable: ${selector}`);
    await this.clickPoint(rect.x, rect.y);
  }

  async pressEscape() {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(50);
  }

  async screenshot(outPath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function launchHeadlessChrome() {
  const chromePath = findChromeBinary();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fb2-hud-chrome-'));
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-sync',
      '--metrics-recording-only',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  let stderr = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Chrome startup timed out. stderr=${stderr}`)), 12000);
    proc.stderr.on('data', (chunk) => {
      stderr += String(chunk);
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}). stderr=${stderr}`));
    });
  });

  const portMatch = wsUrl.match(/:(\d+)\//);
  const port = portMatch[1];
  const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
  const pageTarget = targets.find((t) => t.type === 'page');
  assert.ok(pageTarget && pageTarget.webSocketDebuggerUrl, 'No page target found in headless Chrome');

  return {
    pageWsUrl: pageTarget.webSocketDebuggerUrl,
    cleanup() {
      try { proc.kill('SIGTERM'); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

function rectsOverlap(a, b) {
  return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
}

async function assertLayoutIntegrity(cdp, width, height, label) {
  const layout = await cdp.eval(`(() => {
    const visibleRect = (sel) => {
      const el = document.querySelector(sel);
      if (!el || el.hidden) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    return {
      statusPill: visibleRect('[data-part="status-pill"]'),
      langBtn: visibleRect('[data-action="language"]'),
      godTrigger: visibleRect('[data-action="toggle-god"]'),
      notice: visibleRect('[data-ref="notice"]'),
      personCard: visibleRect('[data-ref="personCard"]'),
      godPopover: visibleRect('[data-ref="godPopover"]'),
      compareCard: visibleRect('[data-ref="compareCard"]'),
      hint: visibleRect('[data-ref="hint"]'),
    };
  })()`);

  const entries = Object.entries(layout).filter(([, r]) => r !== null);
  for (const [name, r] of entries) {
    assert.ok(r.left >= -0.5, `[${label}] ${name} overflows left: ${r.left}`);
    assert.ok(r.top >= -0.5, `[${label}] ${name} overflows top: ${r.top}`);
    assert.ok(r.right <= width + 0.5, `[${label}] ${name} overflows right: ${r.right} > ${width}`);
    assert.ok(r.bottom <= height + 0.5, `[${label}] ${name} overflows bottom: ${r.bottom} > ${height}`);
  }

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const [nameA, rectA] = entries[i];
      const [nameB, rectB] = entries[j];
      assert.equal(
        rectsOverlap(rectA, rectB),
        false,
        `[${label}] Panels overlap: ${nameA} ${JSON.stringify(rectA)} vs ${nameB} ${JSON.stringify(rectB)}`,
      );
    }
  }

  const totalArea = entries.reduce((sum, [, r]) => sum + r.width * r.height, 0);
  const coverageRatio = totalArea / (width * height);
  return { entries: entries.map(([k]) => k), coverageRatio };
}

async function runViewportScenario(cdp, url, { name, width, height, capturePrefix }) {
  const errors = [];
  cdp.on('Runtime.exceptionThrown', (params) => errors.push(params.exceptionDetails?.text || 'Runtime exception'));
  cdp.on('Console.messageAdded', (params) => {
    if (params.message?.level === 'error') errors.push(params.message.text);
  });

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: height <= 450,
  });

  await cdp.send('Page.navigate', { url });
  await sleep(300);

  // 1. Default clean opening state
  const initText = await cdp.eval(`(() => ({
    day: document.querySelector('[data-ref="day"]').textContent,
    period: document.querySelector('[data-ref="period"]').textContent,
    time: document.querySelector('[data-ref="time"]').textContent,
    pop: document.querySelector('[data-ref="popCount"]').textContent,
    hint: document.querySelector('[data-ref="hint"]').textContent.trim(),
    hintHidden: document.querySelector('[data-ref="hint"]').hidden,
    personHidden: document.querySelector('[data-ref="personCard"]').hidden,
    godHidden: document.querySelector('[data-ref="godPopover"]').hidden,
    compareHidden: document.querySelector('[data-ref="compareCard"]').hidden,
    noticeHidden: document.querySelector('[data-ref="notice"]').hidden,
  }))()`);

  assert.equal(initText.day, '第 1 天');
  assert.equal(initText.period, '清晨');
  assert.equal(initText.time, '07:00');
  assert.equal(initText.pop, '8 人');
  assert.ok(initText.hint.includes('点一位居民'));
  assert.equal(initText.hintHidden, false);
  assert.equal(initText.personHidden, true);
  assert.equal(initText.godHidden, true);
  assert.equal(initText.compareHidden, true);
  assert.equal(initText.noticeHidden, true);

  const defaultLayout = await assertLayoutIntegrity(cdp, width, height, `${name}-default`);
  assert.ok(defaultLayout.coverageRatio < 0.09, `[${name}] Default HUD coverage too large: ${defaultLayout.coverageRatio}`);
  await cdp.screenshot(path.join(ARTIFACTS_DIR, `${capturePrefix}-default.png`));

  // 2. Pointer pass-through & drag on underlying scene canvas
  await cdp.clickPoint(Math.round(width * 0.3), Math.round(height * 0.5));
  await cdp.dragPoints(Math.round(width * 0.35), Math.round(height * 0.45), Math.round(width * 0.45), Math.round(height * 0.55));
  const passThrough = await cdp.eval(`({
    clicks: window.__testApi.state.canvasClicks,
    drags: window.__testApi.state.canvasDragCount,
    rafTicks: window.__testApi.state.rafTicks,
  })`);
  assert.ok(passThrough.clicks >= 1, `[${name}] Empty HUD area did not pass click through to scene canvas`);
  assert.ok(passThrough.drags >= 2, `[${name}] Canvas drag was blocked by HUD`);
  assert.ok(passThrough.rafTicks >= 3, `[${name}] Per-frame RAF loop did not run`);

  // 3. Speed controls (6x -> pause -> 1x)
  await cdp.clickSelector('[data-speed="6"]');
  await cdp.clickSelector('[data-speed="0"]');
  await cdp.clickSelector('[data-speed="1"]');
  const speedCmds = await cdp.eval(`window.__testApi.state.commands.filter(c => c.type === 'speed').map(c => c.value)`);
  assert.deepEqual(speedCmds, [6, 0, 1]);

  // 4. Click Ada on canvas -> check P0 filtering + full-graph causal trace expansion
  await cdp.eval(`window.__testApi.setMiddayCap2Ada()`);
  await cdp.clickPoint(Math.round(width * 0.52), Math.round(height * 0.62));
  await sleep(80);

  const adaState = await cdp.eval(`(() => ({
    personHidden: document.querySelector('[data-ref="personCard"]').hidden,
    hintHidden: document.querySelector('[data-ref="hint"]').hidden,
    name: document.querySelector('[data-ref="personName"]').textContent,
    job: document.querySelector('[data-ref="personJob"]').textContent,
    cash: document.querySelector('[data-ref="personCash"]').textContent,
    energy: document.querySelector('[data-ref="personEnergy"]').textContent,
    action: document.querySelector('[data-ref="personAction"]').textContent,
    why: document.querySelector('[data-ref="personWhy"]').textContent,
    goal: document.querySelector('[data-ref="personGoal"]').textContent,
    eventsCount: document.querySelectorAll('[data-ref="eventsList"] .fb2-event-item').length,
    eventsText: document.querySelector('[data-ref="eventsList"]').textContent,
  }))()`);

  assert.equal(adaState.personHidden, false);
  assert.equal(adaState.hintHidden, true);
  assert.equal(adaState.name, '阿达');
  assert.equal(adaState.job, '面包店');
  assert.equal(adaState.cash, '30 元');
  assert.equal(adaState.energy, '72');
  // 6 raw events -> choice(98), apply(99), complete(102) filtered out; reserve(100), cross(101), wage(103) visible
  assert.equal(adaState.eventsCount, 3);
  assert.ok(adaState.eventsText.includes('12 元'));
  assert.ok(adaState.eventsText.includes('余额 18→30'));
  assert.ok(adaState.eventsText.includes('因：'));

  // Expand causal trace on wage event #103 -> must reveal policyCause #90 AND hidden internal root cause #98!
  await cdp.clickSelector('[data-ref="eventsList"] [data-event-key="103"] [data-action="toggle-trace"]');
  const traceState = await cdp.eval(`(() => {
    const box = document.querySelector('[data-ref="eventsList"] [data-event-key="103"] [data-role="trace-box"]');
    return { hidden: box.hidden, steps: box.querySelectorAll('.fb2-trace-step').length, text: box.textContent };
  })()`);
  assert.equal(traceState.hidden, false);
  assert.equal(traceState.steps, 7);
  assert.ok(traceState.text.includes('政策来源') && traceState.text.includes('第1天') && traceState.text.includes('上调面包店日薪'));
  assert.ok(traceState.text.includes('去面包店上工，备选买早餐'));
  assert.ok(traceState.text.includes('申请面包店班次'));

  // Talk + Follow buttons
  await cdp.clickSelector('[data-action="talk"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'talk' });

  await cdp.clickSelector('[data-action="toggle-follow"]');
  const followOn = await cdp.eval(`({
    label: document.querySelector('[data-action="toggle-follow"]').textContent,
    pressed: document.querySelector('[data-action="toggle-follow"]').getAttribute('aria-pressed'),
    lastCmd: window.__testApi.state.commands.at(-1),
  })`);
  assert.equal(followOn.label, '跟随中');
  assert.equal(followOn.pressed, 'true');
  assert.deepEqual(followOn.lastCmd, { type: 'follow', enabled: true });

  await assertLayoutIntegrity(cdp, width, height, `${name}-resident-trace`);
  if (name === 'desktop') {
    await cdp.screenshot(path.join(ARTIFACTS_DIR, `${capturePrefix}-resident-trace.png`));
  }

  // 5. Resident Profile tab (memories, 6-dim traits, directional trust)
  await cdp.clickSelector('[data-person-tab="profile"]');
  const profileState = await cdp.eval(`(() => ({
    memories: Array.from(document.querySelectorAll('[data-ref="memoriesList"] li')).map(el => el.textContent),
    traits: Array.from(document.querySelectorAll('[data-ref="traitsList"] .fb2-trait-name')).map(el => el.textContent),
    relations: Array.from(document.querySelectorAll('[data-ref="relationsList"] li')).map(el => el.textContent),
  }))()`);
  assert.equal(profileState.memories.length, 2);
  assert.ok(profileState.memories[0].includes('花桥'));
  assert.deepEqual(profileState.traits, ['外向', '野心', '冒险', '利他', '节俭', '责任']);
  assert.equal(profileState.relations.length, 3);
  assert.ok(profileState.relations[0].includes('诺拉') && profileState.relations[0].includes('+3'));

  // 6. Resident Intervene tab (grant, social, trust, start/quit/move/bond)
  await cdp.clickSelector('[data-person-tab="intervene"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-action="choice-start"]').textContent`), '创业');
  await cdp.clickSelector('[data-action="intervene-grant"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'grant', id: 'Ada', value: 10,
  });
  await cdp.clickSelector('[data-social-val="5"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'social', id: 'Ada', value: 5,
  });
  await cdp.clickSelector('[data-action="intervene-trust"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'trust', id: 'Ada', target: 'Nora', value: 2,
  });
  await cdp.clickSelector('[data-action="choice-quit"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'quit', id: 'Ada', shop: 'bakery',
  });
  await cdp.clickSelector('[data-action="choice-start"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'start', id: 'Ada', shop: 'bakery',
  });
  await cdp.clickSelector('[data-action="choice-move"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'move', id: 'Ada', shop: 'bakery', target: 'Nora',
  });
  await cdp.clickSelector('[data-action="choice-bond"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'bond', id: 'Ada', target: 'Nora',
  });

  // Return to events tab and check 30-frame focus & scrollTop stability
  await cdp.clickSelector('[data-person-tab="events"]');
  await cdp.eval(`(() => {
    window.__testApi.setManyEventsForScrollTest();
    const list = document.querySelector('[data-ref="eventsList"]');
    list.scrollTop = 24;
    const followBtn = document.querySelector('[data-action="toggle-follow"]');
    followBtn.focus();
    window.__testApi.forceRenderFrames(30);
  })()`);
  const stability = await cdp.eval(`({
    focusedAction: document.activeElement?.getAttribute('data-action'),
    scrollTop: document.querySelector('[data-ref="eventsList"]').scrollTop,
  })`);
  assert.equal(stability.focusedAction, 'toggle-follow', `[${name}] Focus lost during per-frame render()`);
  assert.equal(stability.scrollTop, 24, `[${name}] Event scrollTop reset during per-frame render()`);

  // Restore midday Ada & verify P0 initial compare text when canUndo is false
  await cdp.eval(`window.__testApi.state.ui.canUndo = false; window.__testApi.state.ui.notice = ''; window.__testApi.setMiddayCap2Ada();`);

  // 7. Tool Drawer Control tab: P0 replay + compare + restore + session commands + 2-step reset confirm
  await cdp.clickSelector('[data-action="toggle-god"]');
  const godInit = await cdp.eval(`({
    godHidden: document.querySelector('[data-ref="godPopover"]').hidden,
    replayNotice: document.querySelector('[data-god-panel="control"] .fb2-replay-tag').textContent,
    compareBtnText: document.querySelector('[data-ref="compareBtn"]').textContent,
    restoreDisabled: document.querySelector('[data-ref="godRestoreBtn"]').disabled,
    undoDisabled: document.querySelector('[data-ref="undoBtn"]').disabled,
    loadDisabled: document.querySelector('[data-ref="loadBtn"]').disabled,
    nextDayDisabled: document.querySelector('[data-ref="nextDayBtn"]').disabled,
  })`);
  assert.equal(godInit.godHidden, false);
  assert.equal(godInit.replayNotice, '从第 1 天早上重来');
  assert.equal(godInit.compareBtnText, '对比两种开局');
  assert.equal(godInit.restoreDisabled, true);
  assert.equal(godInit.undoDisabled, true);
  assert.equal(godInit.loadDisabled, true);
  assert.equal(godInit.nextDayDisabled, true);

  await cdp.clickSelector('[data-god-tab="control"]');
  // Replay capacity=1 + P0 Compare
  await cdp.clickSelector('[data-capacity="1"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'replay', capacity: 1 });
  await cdp.clickSelector('[data-action="compare"]');
  const p0Compare = await cdp.eval(`({
    title: document.querySelector('[data-ref="compareTitle"]').textContent,
    hintHidden: document.querySelector('[data-ref="compareHint"]').hidden,
    rowsText: document.querySelector('[data-ref="compareRows"]').textContent,
  })`);
  assert.equal(p0Compare.title, '开局对比');
  assert.equal(p0Compare.hintHidden, true);
  assert.ok(p0Compare.rowsText.includes('每店 2 岗') && p0Compare.rowsText.includes('每店 1 岗'));

  // Assert zero overlap when personCard + godPopover + compareCard are ALL open!
  const allOpenLayout = await assertLayoutIntegrity(cdp, width, height, `${name}-all-open`);
  await cdp.screenshot(path.join(ARTIFACTS_DIR, `${capturePrefix}-god-compare.png`));

  // Dismiss & restore
  await cdp.clickSelector('[data-ref="compareRestoreBtn"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'restore' });
  await cdp.clickSelector('.fb2-compare-card [data-action="dismiss-comparison"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'dismissComparison' });

  // Session commands: save -> load, finish -> nextDay, legacy, reset (cancel vs confirm)
  await cdp.clickSelector('[data-action="save"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'save' });
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="loadBtn"]').disabled`), false);
  await cdp.clickSelector('[data-action="load"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'load' });
  await cdp.clickSelector('[data-action="legacy"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'legacy' });

  await cdp.clickSelector('[data-action="finish"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'finish' });
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="topNextDayBtn"]').hidden`), false);
  await assertLayoutIntegrity(cdp, width, height, `${name}-ended-with-notice`);

  await cdp.clickSelector('[data-ref="topNextDayBtn"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'nextDay' });
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="day"]').textContent`), '第 3 天');

  // Reset confirmation: arm -> cancel does NOT emit reset; arm -> confirm emits reset
  const countBeforeCancel = await cdp.eval(`window.__testApi.state.commands.filter(c => c.type === 'reset').length`);
  await cdp.clickSelector('[data-action="reset-arm"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="resetConfirmBox"]').hidden`), false);
  await cdp.clickSelector('[data-action="reset-cancel"]');
  assert.equal(await cdp.eval(`window.__testApi.state.commands.filter(c => c.type === 'reset').length`), countBeforeCancel);
  await cdp.clickSelector('[data-action="reset-arm"]');
  await cdp.clickSelector('[data-action="reset-confirm"]');
  assert.equal(await cdp.eval(`window.__testApi.state.commands.filter(c => c.type === 'reset').length`), countBeforeCancel + 1);

  // 8. Tool Drawer Intervene tab (live capacity, wage, price, tax, subsidy + input focus stability)
  await cdp.clickSelector('[data-god-tab="intervene"]');
  await cdp.eval(`(() => {
    const inp = document.querySelector('[data-ref="wageInput"]');
    inp.focus();
    inp.value = '20';
    window.__testApi.forceRenderFrames(30);
  })()`);
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="wageInput"]').value`), '20', `[${name}] Input clobbered by RAF render`);
  await cdp.clickSelector('[data-action="intervene-wage"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'wage', shop: 'bakery', value: 20,
  });
  await cdp.clickSelector('[data-live-capacity="1"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'capacity', value: 1,
  });
  await cdp.eval(`document.querySelector('[data-ref="priceInput"]').value = '4'`);
  await cdp.clickSelector('[data-action="intervene-price"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'price', value: 4,
  });
  await cdp.eval(`document.querySelector('[data-ref="taxInput"]').value = '15'`);
  await cdp.clickSelector('[data-action="intervene-tax"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'tax', value: 15,
  });
  await cdp.eval(`document.querySelector('[data-ref="subsidyInput"]').value = '2'`);
  await cdp.clickSelector('[data-action="intervene-subsidy"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), {
    type: 'intervene', kind: 'subsidy', value: 2,
  });

  // Capture Intervene tabs on both desktop and landscape for visual verification
  await cdp.clickSelector('[data-person-tab="intervene"]');
  await assertLayoutIntegrity(cdp, width, height, `${name}-intervene-tabs`);
  await cdp.screenshot(path.join(ARTIFACTS_DIR, `${capturePrefix}-intervene.png`));
  await cdp.clickSelector('[data-person-tab="events"]');

  // With ui.canUndo = true, compare button & title switch to 对比调整前后 (截至明晚) + label tags!
  await cdp.clickSelector('[data-god-tab="control"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="compareBtn"]').textContent`), '对比调整前后');
  await cdp.clickSelector('[data-action="compare"]');
  const intCompare = await cdp.eval(`({
    title: document.querySelector('[data-ref="compareTitle"]').textContent,
    hint: document.querySelector('[data-ref="compareHint"]').textContent,
    hintHidden: document.querySelector('[data-ref="compareHint"]').hidden,
    rowsText: document.querySelector('[data-ref="compareRows"]').textContent,
  })`);
  assert.equal(intCompare.title, '对比调整前后');
  assert.equal(intCompare.hint, '截至明晚');
  assert.equal(intCompare.hintHidden, false);
  assert.ok(intCompare.rowsText.includes('干预前') && intCompare.rowsText.includes('干预后'));
  await assertLayoutIntegrity(cdp, width, height, `${name}-intervene-compare-notice`);

  // Undo clears canUndo and restores compare button label
  await cdp.clickSelector('[data-ref="undoBtn"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'undo' });
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="compareBtn"]').textContent`), '对比两种开局');
  await cdp.clickSelector('.fb2-compare-card [data-action="dismiss-comparison"]');

  // 9. Tool Drawer Ledger tab (treasury, shops, transfers, causal trace)
  await cdp.eval(`window.__testApi.setMiddayCap2Ada()`);
  await cdp.clickSelector('[data-god-tab="ledger"]');
  const ledgerDom = await cdp.eval(`({
    treasury: document.querySelector('[data-ref="ledgerTreasury"]').textContent,
    shopsCount: document.querySelectorAll('[data-ref="ledgerShopsList"] .fb2-shop-card').length,
    shopsText: document.querySelector('[data-ref="ledgerShopsList"]').textContent,
    transfersCount: document.querySelectorAll('[data-ref="ledgerTransfersList"] .fb2-event-item').length,
  })`);
  assert.ok(ledgerDom.treasury.includes('元'));
  assert.equal(ledgerDom.shopsCount, 3);
  assert.ok(ledgerDom.shopsText.includes('面包店') && ledgerDom.shopsText.includes('库存') && ledgerDom.shopsText.includes('订单'));
  assert.equal(ledgerDom.transfersCount, 2);

  if (name === 'desktop') {
    await cdp.clickSelector('[data-person-tab="profile"]');
    await assertLayoutIntegrity(cdp, width, height, `${name}-profile-ledger`);
    await cdp.screenshot(path.join(ARTIFACTS_DIR, `${capturePrefix}-profile-ledger.png`));
  }

  // 10. Bilingual toggle (zh -> en -> zh) + verify God Mode trigger & title copy
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="godTriggerLabel"]').textContent`), '上帝模式');
  assert.equal(await cdp.eval(`document.querySelector('.fb2-popover-title').textContent`), '上帝模式');
  await cdp.clickSelector('[data-action="language"]');
  assert.deepEqual(await cdp.eval(`window.__testApi.state.commands.at(-1)`), { type: 'language' });
  const enState = await cdp.eval(`({
    day: document.querySelector('[data-ref="day"]').textContent,
    langBtn: document.querySelector('[data-ref="langBtn"]').textContent,
    godLabel: document.querySelector('[data-ref="godTriggerLabel"]').textContent,
    godTitle: document.querySelector('.fb2-popover-title').textContent,
    cash: document.querySelector('[data-ref="personCash"]').textContent,
    talk: document.querySelector('[data-ref="talkBtn"]').textContent,
    treasury: document.querySelector('[data-ref="ledgerTreasury"]').textContent,
  })`);
  assert.equal(enState.day, 'Day 2');
  assert.equal(enState.langBtn, '中文');
  assert.equal(enState.godLabel, 'God Mode');
  assert.equal(enState.godTitle, 'God Mode');
  assert.equal(enState.cash, '¥30');
  assert.equal(enState.talk, 'Talk');
  assert.ok(enState.treasury.startsWith('¥'));
  await assertLayoutIntegrity(cdp, width, height, `${name}-english`);
  if (name === 'desktop') {
    await cdp.screenshot(path.join(ARTIFACTS_DIR, `${capturePrefix}-english.png`));
  }

  // Toggle back to zh
  await cdp.clickSelector('[data-action="language"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="day"]').textContent`), '第 2 天');

  // Escape closes tool drawer, close-person closes resident card, destroy cleans up
  await cdp.pressEscape();
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="godPopover"]').hidden`), true);
  await cdp.clickSelector('[data-action="close-person"]');
  assert.equal(await cdp.eval(`document.querySelector('[data-ref="personCard"]').hidden`), true);

  await cdp.eval(`window.__testApi.destroyHud()`);
  const afterDestroy = await cdp.eval(`({
    hudNodes: document.querySelectorAll('[data-fb2-hud]').length,
    styleNodes: document.querySelectorAll('style[data-fb2-hud-style]').length,
  })`);
  assert.equal(afterDestroy.hudNodes, 0);
  assert.equal(afterDestroy.styleNodes, 0);
  assert.deepEqual(errors, [], `[${name}] Unexpected browser errors: ${errors.join('; ')}`);

  return {
    viewport: `${width}x${height}`,
    defaultCoveragePct: Number((defaultLayout.coverageRatio * 100).toFixed(2)),
    allOpenCoveragePct: Number((allOpenLayout.coverageRatio * 100).toFixed(2)),
    allOpenPanels: allOpenLayout.entries,
  };
}

async function main() {
  fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
  runUnitTests();

  const { server, url } = await startStaticServer();
  const chrome = await launchHeadlessChrome();
  const cdp = new CdpSession(chrome.pageWsUrl);

  try {
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Console.enable');

    const desktopSummary = await runViewportScenario(cdp, url, {
      name: 'desktop',
      width: 1440,
      height: 900,
      capturePrefix: 'hud-desktop',
    });

    const landscapeSummary = await runViewportScenario(cdp, url, {
      name: 'landscape',
      width: 844,
      height: 390,
      capturePrefix: 'hud-landscape',
    });

    const report = {
      status: 'PASS',
      unitTests: 'PASS',
      desktop: desktopSummary,
      landscape: landscapeSummary,
      screenshots: [
        'artifacts/fb2/hud-desktop-default.png',
        'artifacts/fb2/hud-desktop-resident-trace.png',
        'artifacts/fb2/hud-desktop-god-compare.png',
        'artifacts/fb2/hud-desktop-intervene.png',
        'artifacts/fb2/hud-desktop-profile-ledger.png',
        'artifacts/fb2/hud-desktop-english.png',
        'artifacts/fb2/hud-landscape-default.png',
        'artifacts/fb2/hud-landscape-god-compare.png',
        'artifacts/fb2/hud-landscape-intervene.png',
      ],
    };

    const logText = JSON.stringify(report, null, 2);
    fs.writeFileSync(path.join(ARTIFACTS_DIR, 'hud-test.log'), `${logText}\n`);
    console.log(logText);
  } finally {
    cdp.close();
    chrome.cleanup();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
