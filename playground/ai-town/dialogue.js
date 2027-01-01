// Only the selected resident's own memories and candidate labels cross the model boundary.
const major = ['quit','start','move','bond'];
const negation = /不想|不要|不准|不打算|不搬|不辞|不开|不见|不需要|没有同意|别(?!人)|不用|不能|拒绝|取消|不去|没说|不约|算了|不许|不了|不愿|\b(no|not|never|cancel|don't|won't|stop|decline)\b/i;
const topics = [
  ['secret',/秘密|私聊|secret|private/i],
  ['recall',/记得|约好了|约定|remember|promise/i],
  ['quit',/辞职|辞工|quit|resign/i], ['start',/创业|开店|start a business|open a shop/i],
  ['move',/搬家|搬走|move/i], ['bond',/交朋友|交个朋友|befriend/i],
  ['invite',/明天|约|见面|tomorrow|meet/i],
];

function requestFor(person, memory, text, day, lang) {
  const topic = negation.test(text) ? 'decline' : topics.find(([,re]) => re.test(text))?.[0] ?? 'plan';
  const choices = [topic];
  if (major.includes(topic) || topic === 'invite') choices.push('refuse');
  return {
    day, lang, text, topic, choices,
    actor: {id:person.id, name:person.name, cash:person.cash, goal:person.goal, action:person.action,
      traits:person.traits, energy:person.energy, job:person.job, memories:person.memories?.slice(-4)},
    conversation: memory.slice(-6),
  };
}

function localChoice(person, request) {
  const {topic} = request;
  if (topic === 'invite' && (person.energy < 25 || person.social < 3)) return 'refuse';
  if (topic === 'start' && person.cash < 30) return 'refuse';
  if (topic === 'quit' && (!person.job || person.cash < 12)) return 'refuse';
  if (topic === 'move' && person.cash < 15) return 'refuse';
  if (topic === 'bond' && person.social < 3) return 'refuse';
  return topic;
}

async function choose(request, model, ms) {
  if (!model) return null;
  const controller = new AbortController();
  let timer;
  try {
    const response = await Promise.race([
      model(structuredClone(request),controller.signal),
      new Promise(resolve => { timer = setTimeout(() => resolve(null), ms); }),
    ]);
    if (request.choices.includes(response?.intent)) return response.intent;
  } catch {
    // Provider failures cannot interrupt a day or book a second transaction.
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
  return null;
}

export async function converse(game, id, input, {model, timeout=3500, target, shop, signal} = {}) {
  const text = input.trim().slice(0,180);
  const {frame,journal,ui} = game;
  const person = game.display(frame).people.find(p=>p.id === id);
  if (!text || !person) return null;
  const tr = (zh,en) => ui.lang === 'en' ? en : zh;
  const history = journal[id] ??= {turns:[], appointment:null};
  const previous = history.turns.at(-1);
  const request = requestFor(person,history.turns,text,frame.day,ui.lang);
  const selected = await choose(request, ui.speed === 6 ? null : model, timeout);
  if (signal?.aborted || frame !== game.frame || journal !== game.journal || previous !== history.turns.at(-1)) return null;
  let intent = selected ?? localChoice(person,request);
  if (major.includes(intent)) {
    const change = {type:'intervene',kind:intent,id,shop:intent==='start'?shop:undefined,target};
    if (!game.command(change)) intent = 'refuse';
  }
  const day = frame.day;
  if (intent === 'invite') history.appointment = day + 1;
  if (intent === 'decline' && /明天|约|见面|取消|tomorrow|meet|cancel/i.test(text)) history.appointment = null;
  const date = history.appointment;
  if (intent === 'invite' || (intent === 'decline' && !date)) game.command({type:'appointment',id,day:date});
  const replies = {
    plan:tr('我打算'+person.action+'。'+person.why+' 我想'+person.goal+'。',person.action+'. '+person.why+' '+person.goal),
    decline:/取消约定|cancel plans/i.test(text)
      ? tr('好，那我们改天再约。','Okay, let’s meet another time.')
      : tr('好，那就算了。','Okay, I’ll leave it.'),
    invite:tr('那就第 '+date+' 天，花桥见。','Flower Bridge on day '+date+'. See you then.'),
    recall:date ? tr('我们约在第 '+date+' 天去花桥。','We’re meeting at Flower Bridge on day '+date+'.')
      : tr('我们还没有约好时间。','We haven’t made plans.'),
    secret:tr('别人的私聊我不知道。','I don’t know about private conversations.'),
    refuse:tr('这次我不答应。我有自己的打算。','I’ll pass this time. I have my own plans.'),
    start:tr('我决定试试开店。','I’ll try running a shop.'),
    quit:tr('我决定辞掉这份工作。','I decided to quit.'),
    move:tr('我决定搬家。','I’ll move house.'),
    bond:tr('我愿意和这位街坊交朋友。','I’d like to be friends.'),
  };
  const turn = {day,time:frame.time,text,intent,reply:replies[intent],source:selected?'model':'local'};
  history.turns.push(turn);
  if (history.turns.length > 24) history.turns.shift();
  return turn;
}
