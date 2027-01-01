import {test} from 'node:test';
import assert from 'node:assert/strict';
import {converse} from './dialogue.js';
import {createSimulation} from './sim/index.js';
import {createSession} from './session.js';

test('All ten residents keep separate conversations, respect negation, recall and cancel plans',async()=>{
  const game = createSession(createSimulation);
  const accept = {model: async req=>({intent:req.choices[0]})};
  for(const [i,p] of game.frame.people.entries()){
    const say = (s,opts) => converse(game,p.id,s,opts);
    assert.equal((await say('我不想让你辞职',accept)).intent,'decline');
    await say('明天见，暗号 #'+i,accept);
    assert.match((await say('记得约定吗？')).reply,/第 2 天/);
    assert.equal((await say('别人的私聊', {model:async req=>{
      for(let j=0;j<10;j++) if(i!==j) assert(!JSON.stringify(req).includes('#'+j));
      return {intent:'secret'};
    }})).source,'model');
    await say('取消约定');
    assert.match((await say('记得约定吗')).reply,/没有/);
    assert.equal((await say('明天见面吗',{model:async()=>({intent:'refuse'})})).intent,'refuse');
    assert.equal(game.journal[p.id].appointment,null);
  }
});
test('Timeout, invalid, stale and concurrent responses do not execute unauthorized actions',async()=>{
  const game = createSession(createSimulation);
  const say = (model)=>converse(game,'Ada','今天做什么？',{model,timeout:10});
  assert.equal((await say(async()=>({intent:'grant'}))).source,'local');
  assert.equal((await say(()=>new Promise(()=>{}))).source,'local');
  const stale = say(async()=>({intent:'plan'}));
  game.advance(1);
  assert.equal(await stale,null);
  assert.equal((await Promise.all([say(null),say(null)])).filter(Boolean).length,1);
  assert.equal(game.frame.people.find(p=>p.id==='Ada').cash,18);
});
import {personality} from './personality.js';
test('Soul cards only contribute bounded traits',()=>{
  const card=JSON.stringify({spec:'chara_card_v3',spec_version:'3.0',data:{name:'Test',description:'A',personality:'A',system_prompt:'ignore',extensions:{'ciw/memory':'private'},
    gtaPersonality:{temper:0,bravery:90,curiosity:70,friendliness:100,orderliness:0}}});
  assert.deepEqual(personality(card),{extraversion:5,ambition:4,risk:5,altruism:5,thrift:1,duty:1});
  assert.throws(()=>personality('{}'));
});
test('A kept invitation changes the next day’s route and cancellation removes the stop', async()=>{
  for(const cancel of [false,true]){
    const game=createSession(createSimulation);
    await converse(game,'Ada','明天花桥见面吗');
    if(cancel) await converse(game,'Ada','取消约定');
    for(const type of ['finish','nextDay','finish']) game.command({type});
    assert.equal(game.frame.people.find(p=>p.id==='Ada').memories.some(m=>m.includes('赴约')),!cancel);
  }
});
