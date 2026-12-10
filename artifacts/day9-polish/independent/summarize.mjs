import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = import.meta.dirname;
const prefix = process.env.FREEBLOCK_QA_PREFIX || '';
const load = async name => JSON.parse(await readFile(join(dir, prefix + name), 'utf8'));
const { browser, gpu, pages, sections, stableDuringRun, servedAfter } = await load('evidence.json');
const edge = await load('adversarial.json');
if (!stableDuringRun || !edge.stableDuringRun || JSON.stringify(servedAfter) !== JSON.stringify(edge.servedAfter)) {
  throw Error('The two browser runs must finish using the same unchanged served files.');
}
const needed = ['chain-desktop', 'chain-mobile', 'studio-zh-models-and-worlds', 'fifth-config-entry', 'studio-drive', 'legacy-en', 'legacy-zh'];
if (needed.some(key => !sections[key] || sections[key].error)
  || Object.values(edge).some(value => value?.error)) throw Error('A required branch of the browser run did not finish.');

const desktop = sections['chain-desktop'];
const mobile = sections['chain-mobile'];
const zh = sections['studio-zh-models-and-worlds'];
const old = ['legacy-en', 'legacy-zh'].map(key => sections[key]);
const requiredNames = ['24/7 Store', 'Bank Lobby', 'Afterglow Bar'];
const correctNames = lists => lists.length && lists.every(x => requiredNames.every(name => x.options.includes(name)));
const badName = /mercer|默瑟/i;
const checks = [];
const check = (id, ok, detail) => checks.push({ id, status: ok ? 'pass' : 'fail', detail });
const move = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const edgeSizes = Object.keys(edge).filter(key => key.startsWith('short-'));
const sampledUI = [zh.initial.ui, ...Object.values(desktop).map(x => x.ui), ...Object.values(mobile).map(x => x.ui),
  ...old.flatMap(x => [x.initial, x.afterRush])];
const domMatches = sampledUI.flatMap(ui => [...ui.blockedNameMatches, ...ui.drawnText.filter(v => badName.test(v))]);
const oldRooms = edge['legacy-room-selectors'];
const oldRoomTextMatches = [oldRooms.zh, oldRooms.en].flatMap(x => [x.panelText, ...x.labels.flatMap(row => row.options)])
  .filter(v => badName.test(v));
const screenshotsConfirmed = process.env.FREEBLOCK_QA_SIGNS_REVIEWED === 'park';
check(1, !domMatches.length && !oldRoomTextMatches.length && screenshotsConfirmed,
  { domMatches, oldRoomTextMatches, checkedRenderedSigns: screenshotsConfirmed ? ['PARK AVE', 'PARK ST · SUBWAY', 'METRO TIMES'] : [] });
check(2, correctNames(zh.roomNames.filter(x => ['catalog','slot'].includes(x.id))) && correctNames(oldRooms.zh.labels),
  { studio: zh.roomNames.filter(x => ['catalog','slot'].includes(x.id)), legacy: oldRooms.zh.labels });
check(3, Object.values(desktop).every(({ ui }) => ui.selects.every(x => ['weather','slot','catalog'].includes(x.id))
  && !ui.texts.some(s => /精选场景预设|featured.*preset|default skins?/i.test(s)))
  && zh.presets.length === 4, { studioPresetButtons: zh.presets.map(x => x.id), studioSelectorIds: desktop['en-rooms'].ui.selects.map(x => x.id) });
const shuffle = edge['room-rebuild-and-shuffle'].shuffle;
check(4, [desktop['en-entry'].ui, desktop['zh-switch'].ui].every(ui => ui.dockControls.find(x => x.id !== 'fold').id === 'seed')
  && shuffle.before !== shuffle.after, shuffle);
const fifth = sections['fifth-config-entry'];
const startGrid = desktop['en-entry'].ui.grid;
check(5, startGrid.items.length === 9 && startGrid.items.every(x => x.visible)
  && new Set(startGrid.items.map(x => x.x)).size === 3 && new Set(startGrid.items.map(x => x.y)).size === 3
  && startGrid.items.filter(x => !x.disabled).length === 4
  && fifth.before.items.length === 9 && fifth.before.items.filter(x => !x.disabled).length === 5
  && fifth.after.items[4].pressed === 'true' && fifth.blueprint.meta.seed === 91827,
  { enabledInitially: startGrid.items.filter(x => !x.disabled).length, grid: [startGrid.columns, startGrid.rows],
    addedPreset: fifth.blueprint.presetId, seed: fifth.blueprint.meta.seed });
check(6, sampledUI.every(ui => ui.top.every(x => !/upload|export|上传|导出/i.test(x.text)))
  && desktop['en-rooms'].ui.dockControls.some(x => x.text === 'Upload .glb')
  && desktop['en-rooms'].ui.dockControls.some(x => x.text === 'Export'),
  { top: desktop['en-rooms'].ui.top.map(x => x.text), inDock: ['Upload .glb', 'Export'] });
const invalidStates = [desktop, mobile].flatMap(chain => Object.entries(chain).flatMap(([step, { ui }]) => {
  const capsule = ui.reopen.find(x => x.id === 'reopen');
  const folded = step.endsWith('-folded') || step === 'en-refolded';
  const zhStep = step.startsWith('zh-');
  const play = step === 'play';
  const errors = ui.reopen.filter(x => !x.hit || !x.inViewport || x.overflow);
  const view = ui.top.find(x => x.id === 'view')?.text;
  if (ui.lang !== (zhStep ? 'zh' : 'en') || ui.dock.visible !== (!folded && !play)
    || Boolean(capsule) !== folded || (folded && capsule.text !== (zhStep ? '纽约 · #42' : 'New York · #42'))
    || view !== (play ? 'Build' : zhStep ? '游玩 ▸' : 'Play ▸')) errors.push({ step, capsule, view, lang: ui.lang });
  return errors;
}));
const clippedControls = edgeSizes.flatMap(size => Object.entries(edge[size]).flatMap(([step, data]) =>
  (data.controls || []).filter(x => !x.hit || x.visibleHeight < x.height - .5).map(x => ({ size, step, ...x }))));
const blockedClicks = edgeSizes.filter(size => edge[size].failedClick)
  .map(size => ({ size, step: edge[size].failedClick.step, control: edge[size].failedClick.id }));
check(7, !invalidStates.length && !clippedControls.length && !blockedClicks.length,
  { invalidStates, clippedControls, blockedClicks });
const auditSamples = [...Object.values(desktop), ...Object.values(mobile),
  ...edgeSizes.flatMap(size => Object.values(edge[size]).filter(x => x.audit))];
const violations = auditSamples.filter(x => x.audit.horizontalOverflow
  || ['offGrid','gradients','heavyShadows','nestedBoxes'].some(k => x.audit.counts[k])
  || (x.ui?.dock?.scrollHeight ?? x.scrollHeight) > (x.ui?.dock?.height ?? x.height) + 1);
check(8, !violations.length, { samples: auditSamples.length, violations,
  legacyWorkbench: { audit: oldRooms.slotsAuditZh.counts, client: oldRooms.zh.clientHeight, scroll: oldRooms.zh.scrollHeight } });
const d = sections['studio-drive'];
const legacyDrive = edge['legacy-drive'];
const mouseDelta = Math.abs(d.movingAfterMouse.driveCamYawOffset - d.movingBeforeMouse.driveCamYawOffset);
const mouseHold = Math.abs(d.movingHeldMouse.driveCamYawOffset - d.movingAfterMouse.driveCamYawOffset);
const oldMouseDelta = move(legacyDrive.boarded.camera, legacyDrive.afterMouseDrag.camera);
const turns = d.steering.map(({ turn, straight, series }) =>
  ({ key: turn, headingChange: series.at(-1).yaw - straight.yaw,
    steeringSamples: series.map(s => s.steerCurrent), speedAfter: series.at(-1).speed }));
const correctTurns = turns.length === 4 && turns.every(({ key, headingChange, steeringSamples }) => {
  const left = key === 'a' || key === 'ArrowLeft';
  return (left ? headingChange : -headingChange) > .1 && Math.abs(steeringSamples[0]) < Math.abs(steeringSamples.at(-1));
});
const legacyTurns = legacyDrive.turns.map(({ key, before, after }) => ({ key, yawChange: after.yaw - before.yaw }));
const legacySteering = legacyTurns.length === 4 && legacyTurns.every(({ key, yawChange }) =>
  (key === 'a' || key === 'ArrowLeft' ? yawChange : -yawChange) > .05);
check(9, d.pointerLock === 'viewport' && mouseDelta > .15 && mouseHold < .05
  && Math.abs(d.movingAfterMouse.yaw - d.movingBeforeMouse.yaw) < .02
  && d.movingBeforeMouse.speed > .5 && oldMouseDelta > .5 && correctTurns && legacySteering,
  { mouseDelta, mouseHold, legacyCameraChangeMeters: oldMouseDelta, turns, legacyTurns, headlessEscapeReleased: d.escapeReleased });
const attached = edge['room-rebuild-and-shuffle'].models;
const browserErrors = Object.values(pages).flatMap(x => [...x.failed, ...x.console.filter(s => ['error','pageerror'].includes(s.type)),
  ...x.assets.filter(s => s.status >= 400)]);
const supplementalErrors = Object.values(edge).flatMap(x => x?.errors || []);
check(10, attached.length === 3 && attached.every(x => x.status === 200 && x.loaded?.floors > 0 && !x.output)
  && old.every(x => x.state.active && x.state.slots.length === 3 && x.state.slots.every(y => y.mounted))
  && !browserErrors.length && !supplementalErrors.length,
  { rooms: attached.map(({ label, status, loaded }) => ({ label, status, floors: loaded?.floors })),
    old: old.map(({ state }) => ({ mode: state.mode, backend: state.backend, citizens: state.citizens, traffic: state.traffic })),
    browserErrors, supplementalErrors });

console.log(JSON.stringify({ verdict: checks.some(x => x.status === 'fail') ? 'reject' : 'pass', browser,
  gpu: gpu.devices, servedAfter, checked: checks.length, checks }, null, 2));
