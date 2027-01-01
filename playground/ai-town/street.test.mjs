import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from './sim/index.js';
import {Walkway} from './sim/map.js';
import {INTERIORS} from './scene/shops.js';
import {PLACES} from './sim/data.js';
test('All nine stores receive autonomous arrivals, including every payroll station',()=>{
  const targets=new Set(Object.values(INTERIORS).map(p=>p[2]));
  const seen={};
  for(let seed=1;seed<=60 && targets.size;seed++){
    const sim=createSimulation({seed});
    sim.finishDay();
    for(const e of sim.snapshot().events){
      if(e.kind!=='arrival') continue;
      const place=e.text.slice(2);
      if(targets.delete(place)) seen[place]=[seed,e.who[0],e.time];
    }
  }
  console.log(seen);
  assert.deepEqual([...targets],[]);
});
test('A physically sealed work station cannot pay wages',t=>{
  const original=Walkway.prototype.test;
  const [tx,tz]=PLACES.round;
  t.mock.method(Walkway.prototype,'test',function(x,z,r){
    return Math.hypot(x-tx,z-tz)>0.5 && original.call(this,x,z,r);
  });
  const sim=createSimulation();
  sim.finishDay();
  const events=sim.snapshot().events.filter(e=>e.who.includes('Ada'));
  assert(events.some(e=>e.kind==='blocked'&&e.text.includes('路不通')));
  assert(!events.some(e=>e.kind==='wage'&&e.who[0]==='bakery'));
});
