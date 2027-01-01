import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSimulation } from './sim/index.js';
import { english } from './sim/english.js';
import { createSession } from './session.js';

test('Comparisons do not finish a live day or lose the saved street during repeated replays', () => {
  const game = createSession(createSimulation);
  game.command({type: 'select', id: 'Ada'});
  game.command({type: 'follow', enabled: true});
  game.advance(4);
  game.command({type: 'speed', value: 0});
  const saved = structuredClone(game.frame);
  game.command({type: 'compare'});
  const [two, one] = game.ui.comparison;
  assert.deepEqual([two.cash, two.wages, one.cash, one.wages], [30, 12, 18, 0]);
  assert.match(two.summary, /面包店/);
  assert.match(one.summary, /诺拉/);
  assert.deepEqual(game.frame, saved);
  for (const capacity of [1, 2, 1]) {
    game.command({type: 'replay', capacity});
    assert.equal(game.frame.capacity, capacity);
    assert.equal(game.frame.time, '07:00');
    assert.equal(game.ui.comparison, null);
    game.advance(12);
  }
  game.command({type: 'select', id: 'Nora'});
  game.command({type: 'compare'});
  assert.equal(game.ui.comparison[0].name, '诺拉');
  game.command({type: 'restore'});
  game.advance(20);
  assert.deepEqual(game.frame, saved);
  assert.deepEqual(game.ui, {lang:'zh',notice:'',canUndo:false,canLoad:false,selectedId:'Ada',follow:true,speed:0,canRestore:false,comparison:null});
  game.command({type: 'speed', value: 6});
  game.advance(2);
  const reference = createSimulation();
  reference.advance(16);
  assert.deepEqual(game.frame, reference.snapshot());
});

test('Fast forward ends the day once and a fresh morning is reversible', () => {
  const game = createSession(createSimulation, 46);
  game.command({type: 'speed', value: 6});
  game.advance(26);
  const saved = structuredClone(game.frame);
  assert.ok(saved.ended);
  assert.equal(game.ui.speed, 0);
  game.advance(1);
  assert.deepEqual(game.frame, saved);
  game.command({type: 'replay', capacity: 1});
  game.command({type: 'restore'});
  assert.deepEqual(game.frame, saved);
});

function memoryStore() {
  const values=new Map();
  return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
}
test('Automatic and manual saves are independent, including an in-flight experiment and original',()=>{
  const storage=memoryStore();
  const open=()=>createSession(createSimulation,23,{storage});
  let game=open();
  game.advance(7.125);
  game.command({type:'select',id:'Ada'});
  const original=game.frame;
  game.command({type:'save'});
  game.command({type:'replay',capacity:1});
  game.advance(9);
  const before=game.frame;
  assert(game.command({type:'intervene',kind:'grant',value:5,id:'Ada'}));
  const after=game.frame;
  assert.equal(after.people.find(p=>p.id==='Ada').cash,23);
  game.autosave();
  game=open();
  assert.deepEqual(game.frame,after);
  game.command({type:'compare'});
  assert.equal(game.ui.comparison.length,2);
  assert.deepEqual(game.frame,after);
  game.command({type:'undo'});
  assert.deepEqual(game.frame,before);
  game.command({type:'restore'});
  assert.deepEqual(game.frame,original);
  game.command({type:'finish'});
  game.command({type:'nextDay'});
  assert.equal(game.frame.day,2);
  game.command({type:'load'});
  assert.deepEqual(game.frame,original);
});

test('Long sessions retain policy roots and bounded daily receipts across round trips',()=>{
  const sim=createSimulation({compact:true});
  sim.intervene({kind:'wage',shop:'bakery',value:11});
  const cause=sim.snapshot().events.at(-1).id;
  for(let i=0;i<15;i++){
    sim.finishDay();
    sim.nextDay();
  }
  const frame=sim.snapshot(), saved=sim.save();
  assert(frame.events.some(e=>e.id===cause));
  assert(frame.events.some(e=>e.policyCause===cause));
  const ids=new Set(frame.events.map(e=>e.id));
  assert(frame.events.every(e=>!e.cause || ids.has(e.cause)));
  assert(JSON.stringify(saved).length<300000);
  const restored=createSimulation({save:JSON.parse(JSON.stringify(saved))});
  restored.finishDay();
  sim.finishDay();
  assert.deepEqual(restored.snapshot(),sim.snapshot());
});


test('Changing language preserves comparison, selection and time across both kinds of forecast', () => {
  const game=createSession(createSimulation,23,{translate:english});
  game.command({type:'select',id:'Ada'});
  game.command({type:'follow',enabled:true});
  game.advance(4);
  for (const change of [false,true]) {
    if (change) game.command({type:'intervene',kind:'grant',id:'Ada',value:10});
    game.command({type:'compare'});
    const rows=structuredClone(game.ui.comparison);
    const frame=game.frame;
    game.command({type:'language'});
    assert.equal(game.ui.comparison[0].name,'Ada');
    assert.doesNotMatch(JSON.stringify(game.ui.comparison),/\p{Script=Han}/u);
    game.command({type:'language'});
    assert.deepEqual(game.ui.comparison,rows);
    assert.equal(game.frame,frame);
    assert.equal(game.ui.follow,true);
  }
});

test('Loading a manual checkpoint keeps the player’s current language',()=>{
  const data=new Map();
  const storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
  const game=createSession(createSimulation,23,{storage,translate:english});
  game.command({type:'save'});
  game.command({type:'language'});
  game.command({type:'load'});
  assert.equal(game.ui.lang,'en');
  assert.equal(game.ui.speed,0);
  game.autosave();
  assert.equal(createSession(createSimulation,23,{storage}).ui.lang,'en');
});
