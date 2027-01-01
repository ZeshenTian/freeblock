import {test} from 'node:test';
import assert from 'node:assert/strict';
import {proposal} from './hud/town-assistant.js';
import {createSimulation} from './sim/index.js';
import {createSession} from './session.js';

test('Bilingual town requests are previews and can be revised before use',()=>{
  const game=createSession(createSimulation,23,{});
  const frame=game.frame;
  const ask=text=>proposal(text,frame);
  assert.equal(ask('镇库还有多少？').cash,frame.treasury);
  assert.equal(ask('让大家吃得起饭').value,2);
  assert.equal(ask('早餐便宜1块').value,2);
  assert.equal(ask('给每人补贴 2 元').value,2);
  assert.equal(ask('Give everyone 2').kind,'subsidy');
  assert.equal(ask('每店岗位改为1个').value,1);
  const wage=ask('花店日薪调到20元');
  assert.deepEqual(wage,{kind:'wage',shop:'dock',current:16,value:20});
  assert.equal(proposal('改成 18',frame,wage).shop,'dock');
  const plan=proposal('make it 12',frame,ask('税率改成15%'));
  assert.equal(frame.tax,0);
  assert(game.command({type:'intervene',kind:plan.kind,value:plan.value}));
  assert.equal(game.frame.tax,12);
  game.command({type:'undo'});
  assert.equal(game.frame.tax,0);
});
test('Ambiguous or unsupported changes cannot execute a command',()=>{
  const frame=createSimulation().snapshot();
  for(const text of ['税率60%','别发补贴2元','每店1岗，再改税率10%','早餐-2','工资20','raise taxes by 2.5','Do not change tax to 20','关闭小镇']){
    assert(proposal(text,frame).error,text);
  }
  assert(proposal('重开 2',frame,null,'reset').error);
  assert.equal(proposal('withhold 12',frame,null,'tax').value,12);
});
