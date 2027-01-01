import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=createRequire(import.meta.url)(process.env.FREEBLOCK_PLAYWRIGHT||'playwright');
const root=resolve(import.meta.dirname,'../..');
const output=resolve(root,'artifacts/fb2/town');
await mkdir(output,{recursive:true});
const audit=process.env.HUD_AUDIT && await readFile(process.env.HUD_AUDIT,'utf8');
const url=process.argv[2]||pathToFileURL(resolve(root,'dist/ai-town.html')).href;
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-gpu','--ignore-gpu-blocklist',...(process.platform==='darwin'?['--use-angle=metal']:[]),
]});
try {
  for(const [width,height] of [[1440,900],[844,390],[390,844],[568,320]]){
    const touch=width<900;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
    page.setDefaultTimeout(6000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const el=s=>page.locator(s);
    const click=s=>touch?el(s).tap():el(s).click();
    const act=a=>click('[data-action="'+a+'"]');
    const shot=async name=>{
      const path=resolve(output,width+'-'+name);
      await page.screenshot({path:path+'.png',animations:'disabled'});
      if(audit) await writeFile(path+'.json',JSON.stringify(await page.evaluate(audit),null,2));
      const overflow=await page.evaluate(()=>[...document.querySelectorAll('.fb2-card,.fb2-directory-list,.fb2-top-bar,.fb2-panel-body,.fb2-top-right')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.className));
      assert.deepEqual(overflow,[]);
    };
    try {
      const chinese = new URL(url);
      chinese.searchParams.set('lang','zh');
      await page.goto(chinese.href);
      await click('[data-speed="0"]');
      await page.waitForSelector('[data-speed="0"][aria-pressed=true]');
      await shot('start');
      if(touch) await act('toggle-residents');
      else {
        await el('[data-action=toggle-residents]').focus();
        await page.keyboard.press('Enter');
        assert(await el('[data-ref=residentSearch]').evaluate(e=>e===document.activeElement));
      }
      assert.equal(await el('[data-resident]:visible').count(),10);
      await shot('residents');
      const find=el('[data-ref=residentSearch]');
      await find.fill('zzzz');
      await el('[data-ref=noResidents]').waitFor();
      await find.fill('Ada');
      assert.equal(await el('[data-resident]:visible').count(),1);
      await click('[data-resident=Ada]');
      await el('[data-action=toggle-follow][aria-pressed=true]').waitFor();
      assert.equal(await el('[data-ref=personName]').innerText(),'阿达');
      await shot('following');
      await act('close-person');
      await act('toggle-residents');
      await find.fill('');
      await act('toggle-god');
      assert(!await el('.fb2-directory').isVisible());
      await shot('town');
      if(!touch) {
        await page.evaluate(()=>{
          globalThis.freeblockIntent=async request=>{
            if(request.topic!=='town'||'actor' in request) return null;
            return {intent:'tax'};
          };
        });
        await el('.fb2-command input').fill('withhold 9');
        await click('.fb2-command button');
        await el('.fb2-answer button').waitFor();
        assert.match(await el('.fb2-answer').innerText(),/0 → 9%/);
        await page.evaluate(()=>{delete globalThis.freeblockIntent;});
      }
      const input=el('.fb2-command input');
      const ask=async text=>{await input.fill(text);await click('.fb2-command button');};
      await ask('镇库还有多少钱？');
      assert.match(await el('.fb2-answer').innerText(),/10 位居民/);
      await ask('不要涨税到20%');
      assert(!await el('.fb2-answer button').isVisible());
      await ask('税率调到 15%');
      assert.match(await el('.fb2-answer').innerText(),/0 → 15%/);
      assert.equal(await el('[data-ref=taxInput]').inputValue(),'0');
      await shot('preview');
      await act('language');
      await page.waitForFunction(()=>document.documentElement.lang==='en');
      await ask('make it 12');
      assert.match(await el('.fb2-answer').innerText(),/Tax 0 → 12%/);
      await click('.fb2-answer button');
      await page.waitForFunction(()=>document.querySelector('[data-ref=taxInput]').value==='12');
      await click('[data-god-tab=ledger]');
      assert.match(await el('[data-ref=ledgerPolicies]').innerText(),/12%/);
      await click('[data-god-tab=intervene]');
      await click('[data-ref=interveneUndoBtn]');
      await page.waitForFunction(()=>document.querySelector('[data-ref=taxInput]').value==='0');
      const tax=el('[data-ref=taxInput]');
      await tax.fill('99');
      await act('intervene-tax');
      assert.equal(await tax.inputValue(),'99');
      assert(!await el('[data-ref=interveneUndoBtn]').isVisible());
      await tax.fill('0');
      await click('[data-live-capacity="1"]');
      await el('[data-live-capacity="1"][aria-pressed=true]').waitFor();
      await shot('options');
      await page.keyboard.press('Escape');
      await act('toggle-residents');
      await shot('english');
      await page.keyboard.press('Escape');
      assert(await el('[data-action=toggle-residents]').evaluate(e=>e===document.activeElement));
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
    } catch(e) {
      console.log(width,errors,await el('body').innerText());
      await page.screenshot({path:resolve(output,width+'-error.png')});
      throw e;
    } finally {await page.close();}
  }
} finally {await browser.close();}
