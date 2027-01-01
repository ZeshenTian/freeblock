import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.FREEBLOCK_PLAYWRIGHT||'playwright');
const dir=resolve(import.meta.dirname,'../../artifacts/fb2/routes');
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-software-rasterizer']});
try {
  for(const [name,route,selector] of [
    ['default','','[data-speed]'],['english','?lang=en','[data-action="watch-ada"]'],
    ['mercer','?mode=play','canvas#viewport'],['world','?mode=studio','.studio-navigation'],['editor','?mode=studio&view=build','#studio-dock'],
    ['soul','?mode=studio&soul=1','#export'],['character','character.html','header:not([inert])'],
    ['behavior','behavior.html','canvas'],['generations','generations/','button'],
  ]) {
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',res=>{if(res.status()>=400) errors.push(res.status()+' '+res.url());});
    await page.goto(new URL(route,process.argv[2]).href);
    await page.waitForSelector(selector,{timeout:15000});
    if(name==='english') assert.match(await page.locator(selector).innerText(),/Ada/);
    await page.waitForLoadState('networkidle');
    await page.screenshot({path:resolve(dir,name+'.png')});
    console.log(name,page.url(),errors);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {await browser.close();}
