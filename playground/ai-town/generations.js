import {TRADES} from './sim/data.js';
import {draw} from './sim/engine.js';

// A yearly projection, rooted in a live snapshot. No daily-world object is retained.
// Permanent IDs and parent links follow Twinbridge's family register.
export function genealogy(frame, seed) {
  const people = {};
  const events = [];
  const shops = structuredClone(frame.shops ?? {});
  let serial = 0, year = 0, treasury = frame.treasury ?? 0, outside = 0;
  const random = (id, purpose) => draw(seed,year,id,purpose);
  const active = () => Object.values(people).filter(p=>!p.death);
  const employedAge = p => !p.death && p.age >= 18 && p.age < 65;
  const record = (kind,ids,amount=0,shop=null) => events.push({year,kind,ids,amount,shop});
  const families = p => [p.id,...p.ancestors];
  const relative = (a,b) => families(a).some(id=>families(b).includes(id));
  const trades = Object.keys(shops);
  for (const p of frame.people) {
    const job = p.job ?? frame.events.find(e=>e.kind==='wage' && e.who[1]===p.id)?.who[0];
    people[p.id] = {id:p.id,name:p.name,age:p.age,cash:p.cash,social:p.social??3,trust:{...p.trust},
      parents:[],children:[],ancestors:[],generation:1,job:trades.includes(job) ? job : null};
  }
  function retire(p) {
    const shop = p.job;
    p.job = null;
    if (!shop) return;
    const next = p.children.map(id=>people[id]).find(q=>employedAge(q) && !q.job);
    if (next) next.job = shop;
    record(next?'succession':'vacancy',next?[p.id,next.id]:[p.id],0,shop);
  }
  function farewell(p) {
    p.death = year;
    retire(p);
    const heirs = p.children.map(id=>people[id]).filter(q=>!q.death);
    const partner = people[p.partner];
    if (!heirs.length && partner && !partner.death) heirs.push(partner);
    record('death',[p.id],p.age);
    if (!heirs.length) {
      treasury += p.cash;
      record('estate',[p.id],p.cash);
    }
    for (let i=0;i<heirs.length;i++) {
      const share = Math.floor(p.cash/heirs.length) + Number(i<p.cash%heirs.length);
      heirs[i].cash += share;
      record('inherit',[p.id,heirs[i].id],share);
    }
    p.cash = 0;
  }
  function work() {
    const workers = active().filter(employedAge);
    for (const shop of trades) {
      const s = shops[shop];
      const wage = s.wage;
      let seats = frame.capacity-workers.filter(p=>p.job===shop).length;
      for (const p of workers) {
        if (seats<=0 || s.cash<wage) break;
        if (p.job || random(p.id,shop)>.35) continue;
        p.job=shop;
        seats--;
        record('hire',[p.id],0,shop);
      }
      // One representative order per worker and year. Outside demand and wages are separate.
      for(const p of workers.filter(p=>p.job===shop)){
        const order = TRADES[shop].quote;
        if (s.cash < wage) {
          p.job=null;
          record('vacancy',[p.id],0,shop);
          continue;
        }
        const tax = Math.floor(wage*(frame.tax??0)/100);
        s.cash += order-wage;
        outside -= order;
        p.cash += wage-tax;
        treasury += tax;
      }
    }
    for(const p of workers) {
      const expense = Math.min(p.cash,frame.price??3);
      p.cash -= expense;
      outside += expense;
    }
  }
  function formFamilies() {
    const eligible = active().filter(p=>!p.partner && p.age>=20 && p.age<=50);
    for(const a of eligible) {
      if (a.partner) continue;
      const score = b => (a.trust[b.id]??0)+(b.trust[a.id]??0)+b.social+random(a.id,b.id)*5;
      const b = eligible.filter(b=>!b.partner && Math.abs(a.age-b.age)<=12 && !relative(a,b) &&
        (a.trust[b.id]??0)>=0 && (b.trust[a.id]??0)>=0).sort((x,y)=>score(y)-score(x))[0];
      if(!b || random(a.id,'pair')>(a.social+b.social)/24) continue;
      a.partner=b.id;
      b.partner=a.id;
      a.union=b.union=year;
      record('couple',[a.id,b.id]);
    }
    for(const a of active()) {
      const b=people[a.partner];
      if (!b || b.death || a.id>b.id || year===a.union || Math.max(a.age,b.age)>48 ||
        a.children.length>=2 || a.cash+b.cash<20 || random(a.id,'birth')>.27) continue;
      const share=Math.max(Math.min(10,a.cash),20-b.cash);
      a.cash-=share;
      b.cash-=20-share;
      outside+=20;
      const id='T'+(++serial);
      const name=['安','桐','舟','夏','南','雨','岚','屿'][Math.floor(random(id,'name')*8)]+' · '+serial;
      people[id]={id,name,age:0,cash:0,social:1+Math.floor(random(id,'social')*5),trust:{},
        generation:Math.max(a.generation,b.generation)+1, parents:[a.id,b.id],children:[],
        ancestors:[...new Set([...families(a),...families(b)])],birth:year,job:null};
      a.children.push(id);
      b.children.push(id);
      record('birth',[a.id,b.id,id],20);
    }
  }
  function advance(count=1) {
    const end=Math.min(60,year+count);
    while(year<end){
      year++;
      for (const p of active()) {
        p.age++;
        if(p.age===18) record('adult',[p.id]);
        if(p.age===65) retire(p);
        if(p.age>=94 || (p.age>=70 && random(p.id,'life')<(p.age-68)/120)) farewell(p);
      }
      work();
      formFamilies();
    }
  }
  return {advance, snapshot:()=>structuredClone({year,people,shops,treasury,outside,events})};
}
