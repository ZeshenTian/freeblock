import {test} from 'node:test';
import assert from 'node:assert/strict';
import {genealogy} from './generations.js';
import {createSimulation} from './sim/index.js';

const sum = s=>s.treasury+s.outside+[...Object.values(s.people),...Object.values(s.shops)].reduce((n,p)=>n+p.cash,0);
test('Thirty seeds × sixty years: independent descendants, intact estates, repeatable playback',()=>{
  let triples=0, successors=0, largest=0;
  const before=process.memoryUsage().heapUsed, start=performance.now();
  for(let seed=1;seed<=30;seed++){
    const sim=createSimulation({seed});
    sim.finishDay();
    const f=sim.snapshot();
    const a=genealogy(f,seed), b=genealogy(f,seed);
    const total=sum(a.snapshot());
    a.advance(60);
    for(let i=0;i<60;i++) b.advance();
    const end=a.snapshot();
    assert.equal(sum(end),total);
    assert.deepEqual(end,b.snapshot());
    const people=Object.values(end.people);
    for(const p of people){
      assert(p.cash>=0);
      if(p.partner){
        const q=end.people[p.partner];
        assert(!p.ancestors.includes(q.id) && !q.ancestors.includes(p.id));
        assert(!p.ancestors.some(id=>q.ancestors.includes(id)));
      }
    }
    const child=people.find(p=>p.generation>=3);
    if(child){
      triples++;
      if(seed===23) console.log({seed,child,parents:child.parents.map(id=>end.people[id].parents)});
    }
    successors+=end.events.filter(e=>e.kind==='succession').length;
    largest=Math.max(largest,JSON.stringify(end).length);
    assert.deepEqual(f,sim.snapshot());
  }
  console.log({triples,successors,largest,ms:performance.now()-start,heapChange:process.memoryUsage().heapUsed-before});
  assert(triples>0 && successors>0);
});
test('Last estate goes to the town and the empty street remains empty',()=>{
  const world=genealogy({people:[{id:'a',name:'A',age:93,cash:90}],events:[]},1);
  world.advance(60);
  const end=world.snapshot();
  assert.equal(end.treasury,90);
  assert.equal(end.people.a.death,1);
  assert.equal(end.events.filter(e=>e.kind==='estate').length,1);
});
