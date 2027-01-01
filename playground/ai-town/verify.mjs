import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.FREEBLOCK_PLAYWRIGHT || 'playwright');
const root = resolve(import.meta.dirname, '../..');
const dir = resolve(root, 'artifacts/fb2/final');
await mkdir(dir, { recursive: true });
const url = process.argv[2] || pathToFileURL(resolve(root, 'dist/ai-town.html')).href;
const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: ['--enable-gpu','--ignore-gpu-blocklist','--disable-software-rasterizer',
    ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
});
try {
  for (const [width, height, touch] of [[1440,900,false],[844,390,true]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:touch});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    const click = async selector => {
      const loc = page.locator(selector);
      if (touch) await loc.tap();
      else await loc.click();
    };
    const read = key => page.locator('[data-ref="' + key + '"]').innerText();
    const shot = name => page.screenshot({path: resolve(dir, width + '-' + name + '.png')});
    const anchor = () => page.evaluate(() =>
      document.querySelector('[data-fb2-scene]').__fb2SceneDebug.getResidentScreenPos('Ada'));
    const chinese = new URL(url);
    chinese.searchParams.set('lang','zh');
    await page.goto(chinese.href);
    await page.waitForSelector('[data-speed="0"]');
    assert.match(await read('popCount'), /10/);
    await page.waitForFunction(() => {
      const info = document.querySelector('[data-fb2-scene]').__fb2SceneDebug.getRendererInfo();
      return info.mercer && info.castCount === 10;
    });
    await shot('start');
    if (width === 1440) await page.screenshot({path:resolve(dir,'cover.png'),style:'#controls{display:none!important}'});
    await click('[data-speed="0"]');
    await page.waitForSelector('[data-speed="0"][aria-pressed=true]');
    const at = await anchor();
    assert(at.x > 0 && at.x < width && at.y > 0 && at.y < height, JSON.stringify(at));
    if (touch) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    await page.waitForSelector('[data-ref="personCard"]:visible');
    assert.equal(await read('personName'), '阿达');
    assert.match(await read('personWhy'), /面包|挣|烤/);
    await click('[data-action="toggle-follow"]');
    await page.waitForFunction(() =>
      document.querySelector('[data-fb2-scene]').__fb2SceneDebug.getCameraState().following);
    await click('[data-speed="1"]');
    await page.waitForFunction(() => document.querySelector('[data-ref="personPlace"]').textContent === '花桥'
      && Math.abs(document.querySelector('[data-fb2-scene]').__fb2SceneDebug.getResidentScreenPos('Ada').worldX) < 1.5,
      null, {timeout: 12000});
    await click('[data-speed="0"]');
    await page.waitForSelector('[data-speed="0"][aria-pressed=true]');
    const original = [await read('time'), await read('personCash'), await read('personPlace')];
    const pose = await anchor();
    await shot('follow');
    await click('[data-action="toggle-god"]');
    assert.equal(await read('time'), original[0]);
    assert.equal((await anchor()).leftLegAngle, pose.leftLegAngle);
    await click('[data-god-tab=control]');
    await click('[data-capacity="1"]');
    await page.waitForSelector('[data-capacity="1"][aria-pressed=true]');
    await click('[data-speed="6"]');
    await page.waitForSelector('[data-speed="6"][aria-pressed=true]');
    await page.waitForFunction(() => document.querySelector('[data-ref="eventsList"]').textContent.includes('诺拉'),
      null, {timeout: 12000});
    await click('[data-speed="0"]');
    await shot('changed');
    await click('[data-action="compare"]');
    await page.waitForSelector('[data-ref="compareCard"]:visible');
    const text = await read('compareRows');
    for (const word of ['30 元','18 元','12 元','诺拉','面包店']) assert(text.includes(word), text);
    await shot('compare');
    await click('[data-ref="compareRestoreBtn"]');
    await page.waitForSelector('[data-ref="compareCard"]', {state:'hidden'});
    assert.deepEqual([await read('time'),await read('personCash'),await read('personPlace')],original);
    assert.equal(await page.locator('[data-live-capacity="2"]').getAttribute('aria-pressed'),'true');
    await click('[data-action="close-god"]');
    await click('[data-action="close-person"]');
    await click('[data-action="watch-ada"]');
    await page.waitForSelector('[data-action="toggle-follow"][aria-pressed=true]');
    assert.equal(await read('personName'), '阿达');
    assert.deepEqual(errors, []);
    const renderer = await page.evaluate(() =>
      document.querySelector('[data-fb2-scene]').__fb2SceneDebug.getRendererInfo());
    console.log({width,original,renderer,errors});
    await page.close();
  }
} finally {
  await browser.close();
}
