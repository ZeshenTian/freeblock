import {formatShopName,t} from './i18n.js';

const ranges={price:[2,10],tax:[0,50],subsidy:[0,5],capacity:[1,2],wage:[1,40]};
const shops={bakery:/面包|bakery/i,books:/书店|书摊|旧书|books?/i,dock:/花店|花铺|florist|flower/i};
const topics={
  price:/早餐|早饭|早点|餐价|breakfast|meal price/i,
  tax:/税|tax/i,
  subsidy:/补贴|津贴|福利|每人发|每人给|给每人|给大家发|give everyone|subsid|allowance|stipend/i,
  capacity:/岗位|招聘|职位|工位|招人|招工|jobs?|slots?|capacity|hiring/i,
  wage:/工资|薪|工钱|wages?|\bpay\b|salary/i,
};

// Offline nearest-example classifier for requests without an explicit policy name.
const examples={
  price:['吃饭便宜点','让大家吃得起饭','吃饭太贵了','cheaper meals','make food affordable'],
  tax:['少扣点钱','多留一点到手收入','take less from paychecks'],
  subsidy:['给大家发钱','每人发点钱','给全镇发钱','给居民发钱','给大家一点生活费','give everyone money','give everyone cash','help everyone with living costs'],
  capacity:['让更多人有工作','增加就业','多招点人','让每家店多招人','create more work','hire more people','more employment'],
};
function grams(text) {
  const s=text.toLowerCase().replace(/[\s\p{P}\d]/gu,'');
  return new Set([...s].slice(1).map((_,i)=>s.slice(i,i+2)));
}
const samples=Object.entries(examples).flatMap(([kind,phrases])=>phrases.map(s=>[kind,grams(s)]));
function classify(text) {
  const input=grams(text);
  let best=.48,result;
  for(const [kind,sample] of samples) {
    let hits=0;
    for(const token of input) if(sample.has(token)) hits++;
    const score=2*hits/(sample.size+input.size);
    if(score>best) {best=score; result=kind;}
  }
  return result;
}

export function proposal(input,frame,previous,modelIntent) {
  const text=input.normalize('NFKC').trim();
  if(/镇库|小镇现状|小镇怎么样|镇上怎么样|全镇情况|town report|treasury|how is the town/i.test(text)&&!/\d/.test(text)){
    return {report:true,cash:frame.treasury,people:frame.people.length,working:frame.people.filter(p=>p.job).length};
  }
  if(!text || /不要|别|取消|不改|不想|不用|不能|不许|无需|先不|千万不|[?？]|[-−]\s*\d|\d\.\d|\b(no|not|never|cancel|don't|stop)\b/i.test(text)) return {error:'unclear'};
  const matches=Object.keys(topics).filter(k=>topics[k].test(text));
  const stores=Object.keys(shops).filter(k=>shops[k].test(text));
  const numbers=text.match(/\d+/g)||[];
  if(matches.length>1||stores.length>1||numbers.length>1) return {error:'single'};
  const follow=previous && /^(?:改成|改为|换成|那就|那|make it|instead|to)?\s*\d+\s*(?:元|块|%|吧|岗)?$/i.test(text);
  const local=classify(text);
  const kind=matches[0]||(follow?previous.kind:local||modelIntent);
  if(!Object.hasOwn(ranges,kind)) return {error:'unclear'};
  const shop=stores[0]||(follow?previous.shop:null);
  if(kind==='wage'&&!shop) return {error:'chooseShop'};
  const current=shop&&kind==='wage'?frame.shops[shop]?.wage:frame[kind];
  const [min,max]=ranges[kind];
  const down=/降低|便宜|少收|少扣|降|减|cheaper|lower|less|reduce/i.test(text);
  const up=/提高|上调|加|涨|增加|更多|多招|more|increase|raise/i.test(text);
  let value=numbers.length?Number(numbers[0]):undefined;
  if(value===undefined) {
    if(/免税|零税|tax.free/i.test(text)) value=0;
    else if(local==='subsidy') value=2;
    else if(local==='capacity') value=2;
    else if(local==='price'||local==='tax'||down||up) value=current+(up?1:-1)*(kind==='tax'?5:1);
  } else if(!/到|至|成|为|\bto\b/i.test(text)&&/加|涨|减|降|便宜|\bby\b/i.test(text)){
    value=current+(down?-value:value);
  }
  if(!Number.isInteger(value)||value<min||value>max) return {error:'range',kind,min,max};
  if(current===value) return {error:'unchanged',kind,value};
  return {kind,value,current,...(kind==='wage'?{shop}:{})};
}

export function townAssistant(root,emit,getFrame) {
  const q=s=>root.querySelector(s);
  const form=q('.fb2-command'),input=form.querySelector('input');
  const answer=q('.fb2-answer'),reply=answer.querySelector('span'),apply=answer.querySelector('button');
  let lang,plan,previous,request;
  function draw() {
    answer.hidden=!plan;
    if(!plan)return;
    apply.hidden=!!plan.error||!!plan.report;
    if(plan.report){
      const {people,working,cash}=plan;
      reply.textContent=lang==='zh'?'镇上有 '+people+' 位居民，'+working+' 人有工作。镇库还有 '+cash+' 元。':
        working+' of '+people+' residents have jobs. The treasury has ¥'+cash+'.';
      return;
    }
    const {kind,shop,current,value,error,min,max}=plan;
    const label=kind?(shop?formatShopName(shop,lang)+' · ':'')+t(lang,kind==='capacity'?'liveCapLabel':kind+'Label'):'';
    const unit=kind==='tax'?'%':kind==='capacity'?'':lang==='zh'?' 元':' CNY';
    let hint=kind==='wage'||kind==='capacity'?t(lang,'liveCapTag'):'';
    if(kind==='subsidy'&&value>0){
      const total=getFrame().people.length*value;
      hint=lang==='zh'?'今天起每天最多支出 '+total+' 元':'Up to ¥'+total+' daily, starting today';
    }
    reply.textContent=error==='range'?label+' · '+t(lang,'range')+' '+min+'–'+max+unit:
      error==='unchanged'?label+' · '+value+unit+' · '+t(lang,error):
      error?t(lang,error):label+' '+current+' → '+value+unit+(hint?' · '+hint:'');
  }
  function clear() {
    request?.abort();
    request=null;
    plan=null;
    draw();
  }
  input.oninput=clear;
  form.onsubmit=async event=>{
    event.preventDefault();
    clear();
    const text=input.value.trim();
    if(!text)return;
    let intent;
    const model=globalThis.freeblockIntent;
    if(typeof model==='function') {
      const controller=request=new AbortController();
      const choices=[...Object.keys(ranges),'unknown'];
      plan={error:'thinking'};
      draw();
      const timer=setTimeout(()=>controller.abort(),3500);
      try {
        const response=await Promise.race([
          model({topic:'town',text,lang,choices:[...choices]},controller.signal),
          new Promise(resolve=>controller.signal.addEventListener('abort',()=>resolve(null),{once:true})),
        ]);
        if(choices.includes(response?.intent)) intent=response.intent;
      } catch { /* Continue with the offline classifier. */ }
      finally { clearTimeout(timer);controller.abort(); }
      if(request!==controller)return;
      request=null;
    }
    plan=proposal(text,getFrame(),previous,intent);
    if(plan.kind) previous=plan;
    draw();
    answer.scrollIntoView({block:'nearest'});
  };
  apply.onclick=()=>{
    if(!plan||plan.error||plan.report)return;
    const {kind,shop,value,current}=plan;
    const frame=getFrame();
    if((shop?frame.shops[shop]?.wage:frame[kind])!==current) {
      plan={error:'stale'};
      return draw();
    }
    if(emit({type:'intervene',kind,value,...(shop?{shop}:{})})!==false){
      input.value='';
      clear();
      input.focus({preventScroll:true});
    }
  };
  return {
    clear() {clear();previous=null;},
    translate(next) {
      if(next===lang)return;
      lang=next;
      input.placeholder=t(lang,'wish');
      input.setAttribute('aria-label',t(lang,'townRequest'));
      draw();
    },
  };
}
