import {personality} from './personality.js';
import {converse} from './dialogue.js';
import {genealogy} from './generations.js';

function add(parent, tag, text, cls) {
  const el=document.createElement(tag);
  if(cls) el.className=cls;
  if(text!=null) el.textContent=text;
  parent.append(el);
  return el;
}
function button(parent,text,action){
  const el=add(parent,'button',text);
  el.type='button';
  el.onclick=action;
  return el;
}

export function openNotebook(game,kind) {
  const {ui}=game;
  const speed=ui.speed;
  const tr=(zh,en)=>ui.lang==='zh'?zh:en;
  const frame=game.display(game.frame);
  const id=ui.selectedId??'Ada';
  const person=frame.people.find(p=>p.id===id);
  const dialog=add(document.body,'dialog',null,'notebook');
  const controller=new AbortController();
  const header=add(dialog,'header');
  const title=add(header,'strong',kind==='legacy'?tr('家谱','Family tree'):person.name);
  dialog.setAttribute('aria-labelledby','notebook-title');
  title.id='notebook-title';
  button(header,tr('返回小镇','Back'),()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
  game.command({type:'speed',value:0});
  dialog.onclose=()=>{
    controller.abort();
    dialog.remove();
    if(speed && !game.frame.ended) game.command({type:'speed',value:speed});
    game.autosave();
  };
  if(kind==='legacy') {
    let selected=id, year=60;
    const stats=add(dialog,'small');
    const names={安:'An',桐:'Tong',舟:'Zhou',夏:'Xia',南:'Nan',雨:'Yu',岚:'Lan',屿:'Yu'};
    const name=p=>ui.lang==='zh'?p.name:p.generation===1?p.id:p.name.replace(/^./,c=>names[c]??c);
    const bar=add(dialog,'nav');
    const slider=add(bar,'input');
    slider.type='range'; slider.min=0; slider.max=60; slider.value=year;
    slider.setAttribute('aria-label',tr('年份','Year'));
    const yearText=add(bar,'b');
    const body=add(dialog,'div',null,'branches');
    const labels={
      couple:tr('结为伴侣','Became partners'),birth:tr('迎来孩子','New child'),adult:tr('成年','Turned 18'),
      inherit:tr('继承财产','Inheritance'),death:tr('离世','Died'),estate:tr('遗产归镇库','Estate to town'),
      succession:tr('接班','Succession'),vacancy:tr('空出岗位','Position vacated'),hire:tr('入职','Hired'),
    };
    function draw(){
      const town=genealogy(game.frame,game.seed);
      town.advance(year);
      const {people,events,treasury}=town.snapshot();
      const all=Object.values(people);
      const shop=id=>frame.shops[id]?.name??'';
      const list=add(document.createDocumentFragment(),'div');
      const detail=add(document.createDocumentFragment(),'div');
      const card=(parent,p)=>{
        const b=button(parent,name(p),()=>{
          const scroll=list.scrollTop;
          selected=p.id;
          draw();
          body.firstChild.scrollTop=scroll;
          body.firstChild.querySelector('[aria-pressed=true]')?.focus();
        });
        b.setAttribute('aria-pressed',String(selected===p.id));
        if(p.death) b.className='past';
      };
      body.replaceChildren(list,detail);
      yearText.textContent=year?tr(year+' 年后','In '+year+(year===1?' year':' years')):tr('现在','Now');
      slider.setAttribute('aria-valuetext',yearText.textContent);
      const population=all.filter(p=>!p.death).length;
      stats.textContent=tr('在镇 '+population+' 人 · 镇库 ¥'+treasury+' · 推演不会改变今天的小镇',
        population+' residents · Treasury ¥'+treasury+' · Forecast only. Your town stays as it is.');
      if(!people[selected]) selected=id;
      for(let n=1;n<=Math.max(...all.map(p=>p.generation));n++){
        add(list,'b',tr('第 '+n+' 代','Generation '+n));
        for(const p of all.filter(p=>p.generation===n)) card(list,p);
      }
      const p=people[selected];
      add(detail,'strong',name(p)+' · '+(p.death?tr('享年 ','Died at '):'')+p.age+tr(' 岁','')+' · ¥'+p.cash+' '+shop(p.job));
      for(const [label,ids] of [[tr('父母','Parents'),p.parents],[tr('伴侣','Partner'),[p.partner].filter(Boolean)],[tr('子女','Children'),p.children]]){
        const row=add(detail,'div',null,'kin');
        add(row,'span',label);
        if(!ids.length) add(row,'small',' —');
        for(const key of ids) card(row,people[key]);
      }
      for(const e of events.filter(e=>e.ids.includes(selected)).reverse()){
        const amount=e.amount && e.kind!=='death'?' ¥'+e.amount:'';
        const others=e.ids.filter(key=>key!==selected).map(key=>name(people[key]));
        const label=e.kind==='inherit' && e.ids[0]===selected?tr('留下遗产','Left to'):labels[e.kind];
        add(detail,'p',[tr('第 '+e.year+' 年','Year '+e.year),label,shop(e.shop),others.join(' · ')].filter(Boolean).join(' · ')+amount);
      }
    }
    slider.oninput=()=>{year=Number(slider.value);draw();};
    for(const n of [0,20,40,60]) button(bar,'+'+n,()=>{slider.value=year=n;draw();});
    draw();
  } else {
    dialog.classList.add('conversation');
    add(dialog,'small',tr('心愿 · ','Goal · ')+person.goal);
    const log=add(dialog,'section',null,'chat');
    log.setAttribute('role','log');
    function show(turn){
      add(log,'p',turn.text,'mine');
      add(log,'p',turn.reply);
      const stamp=add(log,'small',tr('第 '+turn.day+' 天','Day '+turn.day)+' · '+turn.time);
      stamp.title=turn.source==='model'?tr('模型','Model'):tr('本地','Local');
      log.scrollTop=log.scrollHeight;
    }
    for(const turn of game.journal[id]?.turns??[]) show(turn);
    const quick=add(dialog,'nav');
    const form=add(dialog,'form');
    const input=add(form,'input');
    input.maxLength=180;
    input.placeholder=tr('问问今天的打算…','Ask about today…');
    input.setAttribute('aria-label',input.placeholder);
    const submit=add(form,'button',tr('发送','Send'));
    const more=add(dialog,'details');
    add(more,'summary',tr('聊聊人生选择 · 导入性格','Life choices & Soul cards'));
    const choices=add(more,'nav');
    more.ontoggle=()=>{
      if(more.open) more.scrollIntoView({block:'nearest'});
      log.scrollTop=log.scrollHeight;
    };
    const suggest=(parent,text)=>button(parent,text,()=>send(text,false));
    const option=(items,label,action)=>{
      const row=add(choices,'div',null,'pair');
      const el=add(row,'select');
      el.setAttribute('aria-label',label);
      for(const item of items) add(el,'option',item.name).value=item.id;
      suggest(row,action);
      return el;
    };
    const target=option(frame.people.filter(p=>p.id!==id),tr('交友对象','Friend'),tr('交朋友','Befriend'));
    const shop=option(Object.entries(frame.shops).map(([id,s])=>({id,name:s.name})),tr('店铺','Shop'),tr('开店','Open a shop'));
    suggest(quick,tr('今天做什么？','Any plans today?'));
    const invite=suggest(quick,tr('明天见面吗？','Meet tomorrow?'));
    const recall=suggest(quick,tr('记得约定吗？','Remember our plans?'));
    const cancel=suggest(quick,tr('取消约定','Cancel plans'));
    function syncPlans(){
      const planned=game.journal[id]?.appointment>=game.frame.day;
      invite.hidden=planned;
      recall.hidden=cancel.hidden=!planned;
    }
    syncPlans();
    suggest(choices,tr('辞职','Quit job'));
    suggest(choices,tr('搬家','Move'));
    const file=add(choices,'input');
    file.type='file';
    file.hidden=true;
    file.accept='.json';
    const profile=button(choices,tr('导入 Soul 性格','Import Soul traits'),()=>file.click());
    file.onchange=async()=>{
      const selected=file.files[0];
      if(!selected) return;
      try {
        if(selected.size>1048576) throw Error('Card too large');
        const traits=personality(await selected.text());
        if(controller.signal.aborted) return;
        if(!game.command({type:'intervene',kind:'profile',id,traits})) throw Error('Unavailable');
        profile.textContent=tr('已应用性格','Traits applied');
        game.autosave();
      } catch {profile.textContent=tr('请重选 Soul 卡','Try another Soul card');}
      file.value='';
    };
    form.onsubmit=e=>{
      e.preventDefault();
      send(input.value,true);
    };
    async function send(text,typed){
      if(submit.disabled || !text.trim()) return;
      form.setAttribute('aria-busy','true');
      const controls=dialog.querySelectorAll('nav button,nav select,form button');
      for(const el of controls) el.disabled=true;
      try {
        const turn=await converse(game,id,text,{
          signal:controller.signal, model: speed===6?null:globalThis.freeblockIntent,
          target:target.value, shop:shop.value,
        });
        if(!turn || controller.signal.aborted) return;
        if(typed && input.value===text) input.value='';
        more.open=false;
        show(turn);
        syncPlans();
        game.autosave();
      } finally {
        form.removeAttribute('aria-busy');
        for(const el of controls) el.disabled=false;
        if(!controller.signal.aborted && (typed || matchMedia('(pointer:fine)').matches)) input.focus();
      }
    }
  }
  dialog.showModal();
  const log=dialog.querySelector('.chat');
  if(log) log.scrollTop=log.scrollHeight;
}
