import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const {chromium}=createRequire(import.meta.url)(process.env.FREEBLOCK_PLAYWRIGHT||'playwright');
const root=resolve(import.meta.dirname,'../..');
const output=resolve(root,'artifacts/fb2/ui');
await mkdir(output,{recursive:true});
const url=new URL(process.argv[2]||pathToFileURL(resolve(root,'dist/ai-town.html')));
url.searchParams.delete('lang');
const browser=await chromium.launch({channel:'chrome',headless:true,args:[
  '--enable-gpu','--ignore-gpu-blocklist','--disable-software-rasterizer',
  ...(process.platform==='darwin'?['--use-angle=metal']:[]),
]});
try {
  for(const [width,height] of [[1440,900],[844,390],[390,844],[568,320]]){
    const touch=width<900;
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
    page.setDefaultTimeout(5000);
    const el=s=>page.locator(s);
    const action=a=>el('[data-action="'+a+'"]');
    const click=loc=>touch?loc.tap():loc.click();
    const act=a=>click(action(a));
    const ask=name=>click(page.getByRole('button',{name,exact:true}));
    const lang=code=>page.waitForFunction(c=>document.documentElement.lang===c,code);
    const shot=name=>page.screenshot({path:resolve(output,width+'-'+name+'.png')});
    const esc=()=>page.keyboard.press('Escape');
    const checkEnglish=async()=>{
      const text=await el('body').innerText();
      assert.doesNotMatch(text.replace('中文',''),/\p{Script=Han}/u);
    };
    try {
      await page.goto(url.href);
      await lang('en');
      await click(el('[data-speed="0"]'));
      await act('watch-ada');
      await action('fold').waitFor();
      await checkEnglish();
      await click(el('[data-person-tab=profile]'));
      await act('fold');
      await act('language');
      await lang('zh');
      assert.equal(await action('fold').innerText(),'阿达');
      assert.equal(await action('toggle-follow').getAttribute('aria-pressed'),'true');
      assert.equal(await el('[data-person-panel=profile]').isVisible(),false);
      await shot('folded');
      await act('language');
      await lang('en');
      await act('fold');
      await el('[data-person-panel=profile]').waitFor();
      await checkEnglish();
      await act('talk');
      await el('dialog form input').fill('A draft');
      await ask('Meet tomorrow?');
      await ask('Remember our plans?');
      assert.match(await el('.chat').innerText(),/day 2/i);
      assert.equal(await el('dialog form input').inputValue(),'A draft');
      await ask('Cancel plans');
      await page.getByRole('button',{name:'Meet tomorrow?'}).waitFor();
      await click(el('summary'));
      await el('details select').first().selectOption({index:2});
      await checkEnglish();
      await page.waitForFunction(()=>{
        const log=document.querySelector('.chat');
        return log.scrollHeight-log.clientHeight-log.scrollTop<2;
      });
      assert(await el('dialog').evaluate(d=>{
        const back=d.querySelector('header button').getBoundingClientRect();
        return back.top>=d.getBoundingClientRect().top && back.bottom<=d.getBoundingClientRect().bottom;
      }));
      await shot('choices');
      await esc();
      await el('dialog').waitFor({state:'detached'});
      await action('fold').waitFor();
      if(!touch) {
        await action('toggle-residents').focus();
        await page.keyboard.press('Tab');
        assert(await action('toggle-god').evaluate(e=>e===document.activeElement));
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowRight');
        await el('[data-god-panel=ledger]').waitFor();
        await page.keyboard.press('ArrowLeft');
        await el('[data-god-panel=intervene]').waitFor();
        await shot('focus');
      } else {
        await act('toggle-god');
        await click(el('[data-god-tab=intervene]'));
      }
      const shop=el('[data-ref=wageShop]');
      await shop.selectOption('books');
      await act('language');
      await lang('zh');
      assert.equal(await shop.inputValue(),'books');
      await act('language');
      await lang('en');
      await click(el('[data-god-tab=control]'));
      await act('legacy');
      const slider=el('dialog input[type=range]');
      await slider.press('ArrowLeft');
      assert.equal(await slider.inputValue(),'59');
      await checkEnglish();
      await shot('family');
      await esc();
      await el('dialog').waitFor({state:'detached'});
      await act('compare');
      await el('[data-ref=compareRows]').waitFor();
      await checkEnglish();
      await act('language');
      await lang('zh');
      assert.match(await el('[data-ref=compareRows]').innerText(),/30 元/);
      await esc();
      await el('[data-ref=godPopover]').waitFor();
      await esc();
      assert(await action('toggle-god').evaluate(e=>e===document.activeElement));
      await esc();
      await action('watch-ada').waitFor();
      if(url.protocol!=='file:'){
        await page.reload();
        await lang('zh');
      }
      assert.deepEqual(errors,[]);
      console.log({width,height,errors});
    } catch(error){
      await shot('error');
      console.error(errors,await el('body').innerText());
      throw error;
    } finally {await page.close();}
  }
} finally {await browser.close();}
