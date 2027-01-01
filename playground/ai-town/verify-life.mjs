import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.FREEBLOCK_PLAYWRIGHT||'playwright');
const root=resolve(import.meta.dirname,'../..');
const dir=resolve(root,'artifacts/fb2',process.env.FB2_RUN||'final');
await mkdir(dir,{recursive:true});
const url=process.argv[2]||pathToFileURL(resolve(root,'dist/ai-town.html')).href;
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-software-rasterizer',
  ...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try {
  for(const [width,height] of [[1440,900],[844,390]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<900});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    if(url.startsWith('file:')) await page.context().setOffline(true);
    const loc=sel=>page.locator(sel);
    const ref=name=>loc('[data-ref="'+name+'"]');
    const click=async sel=>{
      const el=typeof sel==='string'?loc(sel):sel;
      if(width<900) await el.tap(); else await el.click();
    };
    const act=name=>click('[data-action="'+name+'"]:visible');
    const shot=name=>page.screenshot({path:resolve(dir,width+'-'+name+'.png')});
    const read=name=>ref(name).innerText();
    try {
      const chinese = new URL(url);
      chinese.searchParams.set('lang','zh');
      await page.goto(chinese.href);
      await act('watch-ada');
      await click('[data-speed="6"]');
      await page.waitForFunction(()=>document.querySelector('[data-ref=personPlace]').textContent.includes('面包店'),null,{timeout:12000});
      await click('[data-speed="0"]');
      await ref('personCard').waitFor();
      await page.waitForSelector('[data-speed="0"][aria-pressed=true]');
      await shot('inside');
      const pose=await read('time');
      await page.reload();
      await ref('personCard').waitFor();
      await page.waitForFunction(time=>document.querySelector('[data-ref=time]').textContent===time,pose);
      assert.equal(await read('personName'),'阿达');
      await click(ref('eventsList').locator('[data-action=toggle-trace]').last());
      await ref('eventsList').locator('[data-role=trace-box]:visible').first().waitFor();
      await shot('trace');
      await act('talk');
      const ask=async text=>click(page.getByRole('button',{name:text,exact:true}));
      await ask('明天见面吗？');
      await ask('记得约定吗？');
      assert.match(await loc('dialog section').innerText(),/第 2 天/);
      await shot('dialogue');
      await ask('返回小镇');
      await click('[data-person-tab=intervene]');
      await act('intervene-grant');
      await page.waitForFunction(()=>document.querySelector('[data-ref=personCash]').textContent.includes('28'));
      await act('toggle-god');
      await click('[data-god-tab=control]');
      await act('compare');
      await ref('compareCard').waitFor();
      assert.match(await read('compareRows'),/调整前/);
      await shot('experiment');
      await click(ref('compareCard').locator('[data-action=dismiss-comparison]'));
      await click(ref('undoBtn'));
      await page.waitForFunction(()=>document.querySelector('[data-ref=personCash]').textContent.includes('18'));
      await act('save');
      await act('finish');
      await click('[data-god-tab=ledger]');
      await shot('ledger');
      assert.match(await read('ledgerTransfersList'),/元/);
      await click('[data-god-tab=control]');
      await click(ref('nextDayBtn'));
      await page.waitForFunction(()=>document.querySelector('[data-ref=day]').textContent.includes('2'));
      await act('load');
      await page.waitForFunction(time=>document.querySelector('[data-ref=time]').textContent===time,pose);
      await act('legacy');
      await loc('.branches').waitFor();
      await shot('family');
      assert.match(await loc('.branches').innerText(),/第 3 代/);
      await ask('+0');
      assert(!/第 3 代/.test(await loc('.branches').innerText()));
      await ask('返回小镇');
      await act('language');
      await page.waitForFunction(()=>document.documentElement.lang==='en');
      await shot('english');
      assert.equal(await read('personName'),'Ada');
      assert.deepEqual(errors,[]);
      console.log({width,pose,errors});
    } catch(e) {
      await shot('failure');
      console.error(errors, (await page.locator('body').innerText()).slice(-850));
      throw e;
    } finally {await page.close();}
  }
} finally {await browser.close();}
