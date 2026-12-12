// Run against a static or local server. Never submit messages to a provider.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chrome } from './qa-street.mjs';

const base = process.argv[2] || 'http://127.0.0.1:4173/';
const out = 'artifacts/day11/qa-'+Date.now();
await mkdir(out,{recursive:true});
const browser = await chrome();
const errors = [];
async function open() {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400) errors.push([r.status(),r.url()]);});
  await page.goto(base+'?mode=studio&soul=1&lang=zh&seed=42&time=day&weather=clear');
  await page.waitForSelector('#stage[data-ready=true]',{timeout:90000});
  const renderer = await page.evaluate(()=>{
    const gl = document.querySelector('#stage canvas').getContext('webgl2');
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  assert.doesNotMatch(renderer,/swiftshader|llvmpipe/i);
  console.log(renderer);
  return page;
}
try {
  const p = await open();
  await p.screenshot({path:out+'/studio.png'});
  await p.click('#mode-chat');
  await p.fill('#chat-input','老店的霓虹灯几点熄灭');
  assert.match(await p.innerText('#lore'),/九点/);
  await p.click('#clear');
  await p.fill('#chat-input','天气如何');
  assert.equal(await p.innerText('#lore'),'无');
  await p.click('#mode-preview');
  await p.fill('#profile-name','Day Eleven');
  await p.reload();
  await p.waitForSelector('#stage[data-ready=true]');
  assert.equal(await p.inputValue('#profile-name'),'Day Eleven');
  const [file] = await Promise.all([p.waitForEvent('download'),p.click('#export')]);
  const raw = await readFile(await file.path(),'utf8');
  assert.doesNotMatch(raw,/ciw\/memory|"history"|约定/);
  await p.close();
  const q = await open();
  await q.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(raw)});
  await q.waitForFunction(()=>document.querySelector('#profile-name')?.value==='Day Eleven');
  let origin;
  for (const high of [true,false]) {
    if (!high) await q.locator('#trait-curiosity').press('Home');
    await q.click('#save-character');
    await q.waitForSelector('#wave',{timeout:90000});
    const state = () => q.evaluate(()=>window.__freeblockDebug.getSoulState());
    const spawn = (await state()).position;
    if (origin) assert.deepEqual(spawn,origin);
    origin = spawn;
    await q.click('#wave');
    assert.equal((await state()).lastReaction.action,high?'curious':'greet_warm');
    await q.waitForFunction(()=>window.__freeblockDebug.getSoulState()?.lastAction,null,{timeout:45000});
    const {lastAction} = await state();
    assert.equal(lastAction.kind,high?'operate':'seat');
    if (high) assert.equal(lastAction.effect.active,true);
    console.log(spawn,lastAction);
    await q.screenshot({path:out+'/'+lastAction.kind+'.png'});
    if (high) {
      await q.click('#return-soul');
      await q.waitForSelector('#stage[data-ready=true]');
    } else await q.waitForFunction(()=>window.__freeblockDebug.getSoulState().state==='stand_up');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',out);
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
