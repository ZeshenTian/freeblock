// Bilingual lines stay paired so a language change also updates a running scene.
const line = (en, zh) => ({ en, zh });
export const commands = {
  steal_coffee: line('Snatch a coffee', '抢杯咖啡'),
  start_fight: line('Pick a fight', '找人吵架'),
  confess_love: line('Confess a crush', '当街表白'),
  plant_rumor: line('Spread a rumor', '散播谣言'),
  yell_fire: line('Raise the alarm', '大喊出事了'),
};
const scripts = {
  steal_coffee: [line('Thanks for the latte!', '拿铁我先喝了！'), line('That was my breakfast!', '那是我的早饭！'), line('Coffee changes hands. Receipt still missing.', '一杯咖啡换了主人，收据还在原主手里。')],
  start_fight: [line('You cut the line!', '你刚刚插队了！'), line('There is no line!', '这儿连队都没有！'), line('Two locals start a queue just to argue about it.', '本街新出现一支队伍，专门用来吵谁插队。')],
  confess_love: [line('I saved you the window seat.', '靠窗的位置，我给你留着。'), line('Even on Mondays?', '周一也给我留吗？'), line('Window seat suddenly attracts an audience.', '一个靠窗座位，引来半条街围观。')],
  plant_rumor: [line('The parking meter sings.', '听说咪表会唱歌。'), line('It only sings opera!', '听说只唱歌剧！'), line('Singing meter now rumored to be on tour.', '从会唱歌到巡演，咪表只用了半条街。')],
  yell_fire: [line('Something huge at the corner!', '街口出大事了！'), line('A pigeon stole a whole bagel.', '鸽子叼走了一整个贝果。'), line('Corner crisis ends with one very full pigeon.', '街口风波落幕，一只鸽子吃撑了。')],
};
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function createGodDirector(citizens) {
  const history = [], challenges = [false,false,false];
  let clock = 0, scene = null, rumorReach = 0, hornReactions = 0;
  let blocked = 0, jammed = false, hotCooldown = 5, lastHorn = -Infinity;
  const byId = id => citizens.find(c => c.id === id);
  const nearest = a => citizens.filter(c => c !== a).sort((b,c) => distance(a.position,b.position)-distance(a.position,c.position));
  function news(kind, text) {
    history.unshift({kind,...text,time:clock});
    if (history.length > 32) history.pop();
  }
  function release() {
    for (const c of citizens) {
      c.busy = false; c.goal = null; c.facing = null; c.action = null; c.bubble = null;
    }
    scene = null;
  }
  function say(c, text, action, mood) {
    c.bubble = text; c.action = action; c.mood = mood; c.busy = true;
  }
  function gather(actor, target, offset) {
    actor.busy = true;
    actor.goal = {x:target.position.x,z:target.position.z+offset};
    actor.facing = target.position;
  }
  function relation(a,b,value) {
    a.relations[b.id] = b.relations[a.id] = value;
  }
  function issue(id, cmd, partner) {
    const a = byId(id);
    if (!a || !Object.hasOwn(scripts,cmd)) return false;
    const b = partner || nearest(a)[0];
    if (!b || b === a) return false;
    release();
    const crowd = nearest(b).filter(c=>c!==a).slice(0,4)
      .sort((p,q)=>q.gossip-p.gossip).slice(0,2);
    for (const c of [a,b,...crowd]) c.busy = true;
    gather(a,b,a.position.z > b.position.z ? 1.15 : -1.15);
    b.facing = a.position;
    scene = {cmd,a,b,crowd,beat:0,time:0,heard:new Set()};
    return true;
  }
  function nextBeat(s) {
    const {cmd,a,b,crowd} = s;
    const [first,reply,headline] = scripts[cmd];
    switch (s.beat++) {
      case 0:
        say(a,first,cmd === 'start_fight' ? 'confront_argue' : 'talk_casual',cmd==='start_fight'?'angry':'alert');
        s.heard.add(a.id);
        if (cmd === 'plant_rumor') rumorReach = 1;
        else crowd.forEach((c,i)=>gather(c,b,(i?1:-1)*2.4));
        break;
      case 1: {
        const cold = a.relations[b.id] === 'rivals' || (a.relations[b.id] !== 'besties' && b.temper > 65);
        say(b,cmd==='confess_love' && cold ? line('I take the bus.', '我坐公交，谢谢。') : reply,
          cmd==='start_fight'?'confront_argue':'talk_casual',cmd==='confess_love'&&!cold?'happy':'alert');
        if (cmd==='start_fight') {
          a.temper=Math.min(100,a.temper+12); b.temper=Math.min(100,b.temper+8);
          relation(a,b,'rivals'); challenges[0]=true;
        } else if (cmd==='confess_love'&&!cold) relation(a,b,'besties');
        else if (cmd==='steal_coffee') relation(a,b,'rivals');
        if (cmd==='plant_rumor') {
          s.heard.add(b.id); rumorReach=s.heard.size; gather(b,crowd[0],1.2);
        } else news(cmd,headline);
        break;
      }
      case 2:
        if (cmd==='plant_rumor') {
          say(crowd[0],line('Tickets go on sale tonight!', '今晚开票！'), 'point_at','happy');
          s.heard.add(crowd[0].id); rumorReach=s.heard.size; challenges[1]=rumorReach>=3;
          gather(crowd[0],crowd[1],-1.2);
        } else {
          say(crowd[0],line('Front row, finally!', '可算赶上前排了！'),'point_at','happy');
          say(crowd[1],line('Give them some space.', '让一让，别围太紧。'),'wave_greet','calm');
        }
        break;
      case 3:
        if (cmd==='plant_rumor') {
          say(crowd[1],line('Sold out already?!','这就售罄了？！'),'wave_greet','alert');
          s.heard.add(crowd[1].id); rumorReach=s.heard.size; news(cmd,headline);
        } else release();
        break;
      default: release();
    }
  }
  function setRelation(id,other,value) {
    const a=byId(id), b=byId(other);
    if (!a||!b||a===b||!['besties','rivals'].includes(value)) return false;
    relation(a,b,value);
    return issue(id,value==='rivals'?'start_fight':'confess_love',b);
  }
  function vehicleEvent(event) {
    if (!['horn_honk','near_miss_car'].includes(event.type)) return false;
    const listeners=citizens.filter(c=>distance(c.position,event.position)<14 &&
      (!event.targetId||event.targetId===c.id)).sort((a,b)=>distance(a.position,event.position)-distance(b.position,event.position)).slice(0,3);
    if (!listeners.length) return false;
    release();
    for (const c of listeners) {
      const angry=c.temper>=65;
      say(c,angry?line('Hey! Use your eyes!', '看路啊！'):line('Sidewalk for me, thanks.', '我还是往里站站吧。'),angry?'confront_argue':'point_at',angry?'angry':'alert');
      c.goal={x:Math.sign(c.position.x)*(angry?5:6.8),z:c.position.z};
      c.facing=event.position;
    }
    scene={reaction:true,time:0};
    if(event.type==='horn_honk') {
      hornReactions+=listeners.length; lastHorn=clock;
      if(blocked>=2) challenges[2]=true;
    }
    news(event.type,line('Sidewalk delivers its review of the driver.', '路人已对本次驾驶发表点评。'));
    return true;
  }
  function tick(dt, queue = 0) {
    clock+=dt; blocked=queue;
    if(queue>=2 && !jammed) news('traffic_jam',line('Mercer traffic moves at the speed of gossip.', '全街堵车，消息跑得比车快。'));
    jammed=queue>=2;
    if(jammed && clock-lastHorn<8) challenges[2]=true;
    hotCooldown-=dt;
    if (!scene) {
      if(hotCooldown<=0) {
        const a=citizens.find(c=>c.temper>=80 && distance(c.position,nearest(c)[0].position)<3);
        if(a) issue(a.id,'start_fight');
        hotCooldown=12;
      }
      return;
    }
    scene.time+=dt;
    if(scene.reaction) { if(scene.time>4) release(); return; }
    const mover = scene.beat===0 ? scene.a : scene.cmd==='plant_rumor' && scene.beat===2 ? scene.b :
      scene.cmd==='plant_rumor' && scene.beat===3 ? scene.crowd[0] : null;
    if (mover?.goal && distance(mover.position,mover.goal)>.45 &&
        (!mover.facing || distance(mover.position,mover.facing)>2.8)) return;
    if(scene.time >= (scene.beat===0?.2:scene.beat===2?1.4:1.1)) { scene.time=0; nextBeat(scene); }
  }
  return {issue,tick,vehicleEvent,setRelation,
    stop() {
      release();
      lastHorn = -Infinity;
      blocked = 0;
      jammed = false;
    },
    setTemper(id,val) {
      const c=byId(id); if(!c||!Number.isFinite(val)) return false;
      c.temper=Math.max(0,Math.min(100,val)); if(c.temper>=80)c.mood='angry'; return true;
    },
    state:()=>({history,challenges,rumorReach,hornReactions,clock}),
  };
}
