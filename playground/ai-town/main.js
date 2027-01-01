import {createSimulation} from './sim/index.js';
import {english} from './sim/english.js';
import {mountHud} from './hud/index.js';
import {residentStyle} from './scene/residents.js';
import {mountScene} from './scene/index.js';
import {createSession} from './session.js';
import {openNotebook} from './notebook.js';

const language=new URLSearchParams(location.search).get('lang');

function start() {
  let storage;
  try { storage=window.localStorage; } catch {}

  const game=createSession(createSimulation,23,{storage,language:language==='zh'?'zh':'en',translate:english});
  if (language==='en' || language==='zh') game.ui.lang=language;
  const scene=mountScene(document.querySelector('#street'),{
    onSelect:id=>{
      if (id===null && hud.dismissOverlay()) return;
      game.command({type:'select',id});
    },
  });
  let noticeTimer;
  const hud=mountHud(document.querySelector('#controls'),{residentStyle,onCommand(cmd){
    if (['legacy','talk'].includes(cmd.type)) return openNotebook(game,cmd.type);
    const applied=game.command(cmd);
    clearTimeout(noticeTimer);
    if (game.ui.notice) noticeTimer=setTimeout(()=>{game.ui.notice='';},3600);
    if (cmd.type==='language' && language && location.protocol!=='file:') {
      const url=new URL(location.href);
      url.searchParams.set('lang',game.ui.lang);
      history.replaceState(history.state,'',url);
    }
    game.autosave();
    return applied;
  }});
  let last, lastSave=0, source, view, lang;
  document.addEventListener('visibilitychange',()=>{
    last=undefined;
    if(document.hidden) game.autosave();
  });
  window.addEventListener('pagehide',game.autosave);
  function tick(now) {
    if(last!==undefined && !document.hidden) game.advance(Math.min(.25,(now-last)/1000));
    last=now;
    const {frame,ui}=game;
    if (lang!==ui.lang) {
      document.documentElement.lang=ui.lang;
      document.title=ui.lang==='en'?'FreeBlock · 3D AI Town':'FreeBlock · 3D AI 小镇';
      document.querySelector('#street').setAttribute('aria-label',document.title);
    }
    if(source!==frame || lang!==ui.lang) {
      source=frame;
      lang=ui.lang;
      view=game.display(frame);
      if(now-lastSave>5000 || frame.ended) {game.autosave();lastSave=now;}
    }
    scene.render(view,ui);
    hud.render(view,ui);
    requestAnimationFrame(tick);
  }
  tick(performance.now());
}

try {
  start();
} catch (error) {
  const failure=document.querySelector('#failure');
  if (language==='zh') {
    document.documentElement.lang='zh';
    document.title='FreeBlock · 3D AI 小镇';
  } else {
    document.documentElement.lang='en';
    document.title='FreeBlock · 3D AI Town';
    failure.textContent='The town couldn’t load. Check that WebGL 2 is available, then reload the page.';
  }
  failure.hidden=false;
  console.error(error);
}
