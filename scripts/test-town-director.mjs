import assert from 'node:assert/strict';
import { test } from 'node:test';
import { commands, createGodDirector } from '../client/director/god-director.js';

function setup() {
  const cast = Array.from({length:6}, (_,i)=>({
    id:String(i), position:{x:-5,z:i*1.5}, temper:i?30:72, gossip:i*10, relations:{},
  }));
  const director = createGodDirector(cast);
  function advance(seconds) {
    for(let t=0;t<seconds;t+=.1) {
      for(const actor of cast) if(actor.goal) {
        Object.assign(actor.position,actor.goal);
        actor.goal=null;
      }
      director.tick(.1);
    }
  }
  return {cast,director,advance};
}
for (const cmd of Object.keys(commands)) test(cmd,()=>{
  const {cast,director,advance}=setup();
  assert.ok(director.issue('0',cmd));
  advance(2);
  assert.ok(cast.filter(c=>c.bubble?.en && c.bubble.zh).length>=2);
  advance(8);
  const {history,challenges,rumorReach}=director.state();
  assert.ok(history.some(h=>h.kind===cmd));
  if(cmd==='plant_rumor') {assert.equal(rumorReach,4);assert.ok(challenges[1]);}
  if(cmd==='start_fight') {assert.equal(cast[0].relations['1'],'rivals');assert.ok(challenges[0]);}
});
test('A nearby horn and a queue of two cars complete the driving challenge',()=>{
  const {cast,director}=setup();
  director.vehicleEvent({type:'horn_honk',position:{x:900,z:0}});
  director.tick(.1,2);
  assert.equal(director.state().challenges[2],false);
  director.vehicleEvent({type:'horn_honk',position:{x:-2,z:0}});
  assert.ok(director.state().challenges[2]);
  assert.ok(cast.some(c=>c.mood==='angry') && cast.some(c=>c.mood==='alert'));
  director.stop();
  assert.ok(cast.every(c=>!c.bubble && !c.busy));
});
test('A hothead starts a scene on encountering another resident',()=>{
  const {director,advance}=setup();
  assert.ok(director.setTemper('1',100));
  advance(12);
  assert.ok(director.state().challenges[0]);
});
test('Relationships change in both directions and a new scene cancels the previous one',()=>{
  const {cast,director,advance}=setup();
  assert.ok(director.setRelation('0','3','rivals'));
  assert.equal(cast[3].relations['0'],'rivals');
  assert.ok(director.setRelation('3','0','besties'));
  advance(9);
  assert.equal(cast[0].relations['3'],'besties');
  assert.equal(director.state().challenges[0],false);
  assert.ok(director.state().history.some(h=>h.kind==='confess_love'));
});
