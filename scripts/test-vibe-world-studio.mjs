import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorldController } from '../client/world/world-controller.js';
import { decodeBlueprintFromHash } from '../client/world/world-blueprint.js';
import { parseVibeCommand, parseVibePrompt, setCustomParser } from '../client/world/vibe-command-parser.js';
import { generateTown } from '../client/world/town-generator.js';

function prompt(controller, text) {
  const blueprint = controller.exportBlueprint();
  const town = generateTown(blueprint);
  try {
    const parsed = parseVibeCommand(text, {
      blueprint,
      roomSlots: town.roomSlots,
      tiles: town.tiles,
      lang: 'zh',
    });
    const receipt = controller.applyPatch(parsed.ops, { source: 'vibe' });
    return { ...receipt, warnings: [...parsed.warnings, ...receipt.warnings] };
  } finally {
    town.dispose();
  }
}
test('Tokyo 2x2 seed 42 and traffic survive blueprint export and compact link', () => {
  const c = createWorldController({ seed: 17 });
  const { blueprint: b, applied } = prompt(c, '生成一个 2x2 的东京雨夜街区，种子 42');
  assert.ok(applied);
  assert.deepEqual(
    [b.scale, b.theme, b.meta.seed, b.weatherPreset],
    ['district_2x2', 'tokyo_shibuya_rain', 42, 'night_rain'],
  );
  assert.ok(b.spawns.trafficCount > 0);
  const parsed = new URL(c.toShareUrl('https://example.org/freeblock/?mode=studio'));
  assert.deepEqual(decodeBlueprintFromHash(parsed.hash), b);
});
test('bank entrance alarm and convenience-store citizen are one transaction', () => {
  const c = createWorldController({ seed: 42, scale: 'district_2x2' });
  const initial = c.exportBlueprint();
  const { blueprint: b } = prompt(c, '把银行门口设成警戒区，进去就拉警报，再加一个爱逛便利店的市民');
  assert.ok(b.zones[0].actions.some((a) => a.type === 'trigger_alarm'));
  assert.equal(b.spawns.autonomousNpcs[0].targetSlotId, 'slot_convenience_store');
  assert.deepEqual(c.undo().blueprint, initial);
  assert.deepEqual(c.redo().blueprint, b);
});
test('manual plaza and rotated street light survive a weather edit and its undo', () => {
  const c = createWorldController({ scale: 'crossroads', seed: 42 });
  c.applyPatch([{ op: 'set_tile', x: 1, z: 1, type: 'plaza' }]);
  const { blueprint: b } = c.applyPatch([
    { op: 'place_prop', prop: { id: 'test-lamp', type: 'streetlight', x: 2, z: 1, rotation: Math.PI / 4 } },
  ]);
  assert.equal(b.grid.tiles.find((t) => t.x === 1 && t.z === 1).type, 'plaza');
  const { blueprint: snow } = prompt(c, '把天气改成暴雪');
  assert.match(snow.weatherPreset, /snow|blizzard/);
  assert.deepEqual(snow.grid, b.grid);
  assert.deepEqual(c.undo().blueprint, b);
  assert.deepEqual(decodeBlueprintFromHash(new URL(c.toShareUrl('https://example.org/')).hash), b);
});
test('oversized city and unknown castle produce a usable town and warnings', () => {
  const c = createWorldController({});
  const { blueprint: b, warnings } = prompt(c, '把地图改成 99x99，在坐标 9999 放一个不存在的城堡.glb');
  assert.equal(b.scale, 'town_3x3');
  assert.ok(warnings.length);
  assert.ok(!b.roomSlots.some((s) => s.url?.includes('城堡')));
});
test('invalid operations are atomic and exported values are detached', () => {
  const c = createWorldController({});
  const initial = c.exportBlueprint();
  const result = c.applyPatch([{ op: 'set_seed', value: 19 }, { op: 'unknown' }]);
  assert.ok(!result.applied);
  assert.deepEqual(c.exportBlueprint(), initial);
  result.blueprint.meta.seed = 800;
  assert.deepEqual(c.exportBlueprint(), initial);
});
test('external parser adapter can supply atomic patch commands', async () => {
  setCustomParser(async () => ({ ops: [{ op: 'set_seed', value: 81 }], warnings: [] }));
  try {
    assert.equal((await parseVibePrompt('external')).ops[0].value, 81);
  } finally {
    setCustomParser(null);
  }
});

test('loopback editor publishes a revision and streams one atomic external edit', async (t) => {
  const { createStaticServer } = await import('./dev.mjs');
  const server = createStaticServer(process.cwd(), { liveWorld: true });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const url = 'http://127.0.0.1:' + server.address().port;
  const initial = await (await fetch(url + '/api/world-blueprint')).json();
  const post = (path, body, headers = {}) =>
    fetch(url + '/api/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  const save = await post('world-blueprint', {
    blueprint: { seed: 935 },
    expectedRevision: initial.revision,
    clientId: 'canvas-test',
  });
  assert.equal(save.status, 200);
  const revision = (await save.json()).revision;
  assert.equal(
    (await post('world-patch', { ops: [{ op: 'set_seed', value: 22 }] }, { Origin: 'https://example.org' }))
      .status,
    403,
  );
  const stale = await post('world-blueprint', { blueprint: { seed: 19 }, expectedRevision: revision - 1 });
  assert.equal(stale.status, 409);
  const edit = await post('world-patch', {
    ops: [{ op: 'set_theme', value: 'sunlit_coastal' }],
    expectedRevision: revision,
  });
  assert.equal(edit.status, 200);
  const abort = new AbortController();
  try {
    const events = await fetch(url + '/api/world-events', { signal: abort.signal });
    const reader = events.body.getReader(),
      decoder = new TextDecoder();
    let data = '';
    while (!data.includes('event: blueprint') || !data.endsWith('\n\n'))
      data += decoder.decode((await reader.read()).value);
    const snapshot = JSON.parse(
      data
        .split('\n')
        .find((line) => line.startsWith('data: '))
        .slice(6),
    );
    assert.equal(snapshot.blueprint.meta.seed, 935);
    assert.equal(snapshot.blueprint.theme, 'sunlit_coastal');
  } finally {
    abort.abort();
  }
});

test('nine Chinese and English storefront names attach the catalog asset', () => {
  const names = [
    ['便利店','24/7 Store','convenience_store'],['银行','Bank Lobby','bank_lobby'],
    ['酒吧','Afterglow Bar','afterglow_bar'],['咖啡馆','Corner Cafe','corner_cafe'],
    ['拉面馆','Ramen Shop','ramen_shop'],['游戏厅','Retro Arcade','retro_arcade'],
    ['洗衣房','24h Laundromat','laundromat'],['理发店','Barber Shop','barber_shop'],
    ['古董店','Antique Shop','antique_shop'],
  ];
  for (const [zh,en,module] of names) for (const word of [zh,en]) {
    const parsed = parseVibeCommand(word,{selectedSlotId:'slot_shop_4'});
    assert.equal(parsed.ops[0].slotId,'slot_shop_4');
    assert.ok(parsed.ops[0].url.endsWith('mod_'+module+'.glb'));
  }
});

test('live file saves import a new revision into the running server', async t => {
  const { mkdir,mkdtemp,writeFile } = await import('node:fs/promises');
  const { createStaticServer } = await import('./dev.mjs');
  await mkdir('artifacts',{recursive:true});
  const dir = await mkdtemp('artifacts/live-test-');
  await mkdir(dir+'/public/worlds',{recursive:true});
  const server = createStaticServer(dir,{liveWorld:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>{server.closeAllConnections();server.close();});
  const url = 'http://127.0.0.1:'+server.address().port+'/api/world-blueprint';
  await fetch(url);
  await writeFile(dir+'/public/worlds/live-blueprint.json',JSON.stringify({seed:7391,scale:'town_3x3'}));
  for(let i=0;i<40;i++){
    const event=await (await fetch(url)).json();
    if(event.source==='file'){
      assert.ok(event.revision>0);
      assert.equal(event.blueprint.meta.seed,7391);
      assert.equal(event.blueprint.roomSlots.length,9);
      return;
    }
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.fail('File watcher did not publish');
});

test('switching from a seeded coast preserves the four map sizes and their real shops', () => {
  for (const [scale, count] of [['single_street', 3], ['crossroads', 4], ['district_2x2', 6], ['town_3x3', 9]]) {
    const controller = createWorldController({ scale, seed: 42 });
    for (const theme of ['sunlit_coastal', 'neon_chinatown', 'tokyo_shibuya_rain', 'ny_neon_dusk']) {
      const { blueprint } = controller.applyPatch([{ op: 'set_theme', value: theme }]);
      assert.equal(blueprint.roomSlots.length, count);
      assert.ok(blueprint.roomSlots.every(slot => slot.url));
    }
  }
});
