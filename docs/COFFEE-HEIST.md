# Street Coffee Heist Chaos, 45° God View & Tabloid Director · 抢咖啡大乱斗、上帝视角与街头导演系统

> Reusable, zero-UI-coupling Three.js modules for orchestrating a 10-citizen living street: 3-skill prank director (`snatch_coffee`, `shove_chaos`, `scare_crowd`), relay coffee chases, spill-and-refill 3D props, traffic brake-dive stampedes, offline Web Audio SFX, 45° God View, and bilingual Mercer Street Tabloid recaps.
>
> 零 UI 耦合的 Three.js 街头大乱斗与上帝视角导演模块：支持 10 位市民群演、3 招点选搞事（抢/截胡、推搡拱火、惊吓乱窜）、热咖啡接力追逐、打翻洒地与自动补杯、逼停街车急刹、零素材 Web Audio 音效、45° 上帝视角与双语街头头条小报结算。

---

## 1. Reusable Modules / 独立可复用模块

| Module | Exports | Responsibility |
| --- | --- | --- |
| `client/director/god-director.js` | `createGodDirector(citizens, hooks)`, `SKILLS` | Stateful street chaos director orchestrating relay coffee snatches (`snatch_coffee`), rival shoves (`shove_chaos`), crowd stampedes (`scare_crowd`), traffic brake/horn reactions, 3 live challenges, 30s Chaos Rush mode, and bilingual tabloid recap generation. |
| `client/director/town-cast.js` | `createTownCast(options)`, `PROFILES`, `PACE_SPEEDS` | Spawns and animates 10 Mercer Street residents with A* street routing, gesture/knockback reactions, anti-overlap 3D speech bubbles, target ring highlights, and handheld coffee prop attachment. |
| `client/world/coffee-props.js` | `createCoffeeProps({ parent, floorAt })` | Procedural 3D hot-coffee cups with rising steam wisps, ground-spill puddles with tumbled cups, and clean recycle/reset lifecycle—zero external `.glb` or texture files required. |
| `client/audio/town-sfx.js` | `createTownSfx({ muted })` | Zero-asset procedural Web Audio synthesizer for snatch zips, shoves, stampede gasps, tire-screech brake dives, horns, spills, and tabloid chimes, with safe browser autoplay unlock and mute toggle. |
| `src/town-hud.js` | `createTownHud(options)` | Minimalist cat-laser-pointer HUD: collapsible 3-goal checklist, live 2-line street news ticker, bottom 3-skill toolbar (`1` / `2` / `3`), 45° God View (`V`) & weather/rush/tabloid pills, and bilingual Tabloid modal. |

---

## 2. 10-Line Integration (Any Three.js Scene) / 十分钟接入任意 Three.js 场景

```js
import { createTownCast } from '../client/director/town-cast.js';
import { createGodDirector } from '../client/director/god-director.js';
import { createTownSfx } from '../client/audio/town-sfx.js';

const sfx = createTownSfx();
const cast = await createTownCast({ scene, grid, floorAt, isBlocked });
const director = createGodDirector(cast.citizens, {
  onSpeech: (c, text) => cast.say(c.id, text),
  onSfx: type => sfx.play(type),
  onCoffeeChange: (holderId, spillPos) => cast.syncCoffee(holderId, spillPos),
});

// Trigger a prank on click & step every frame:
director.issueSkill(pickedCitizenId, 'snatch_coffee');
director.tick(dt);
```

---

## 3. Controls & Prank Skills / 操控与搞事三招

| Key / Input | Action (EN) | 动作（中文） | Behavior / Chain Reaction |
| --- | --- | --- | --- |
| `1` + Click citizen | Snatch / Relay | 抢 / 截胡 | Nearest rival sprints to intercept the hot oat latte, triggering a multi-citizen relay chase across lanes and sidewalks. |
| `2` + Click citizen | Shove Chaos | 推搡拱火 | Shoves target into a nearby local with knockback recoil, spiking tempers and escalating street arguments. |
| `3` + Click citizen | Scare Crowd | 惊吓乱窜 | Triggers an area-of-effect stampede scattering nearby citizens into crosswalks, forcing oncoming cars into emergency brake-dive stops. |
| `V` | Toggle 45° God View | 切换上帝视角 | Smoothly elevates the camera to an angled 45° overview (`WASD` pans the block) so you can direct the entire street at once. |
| `E` | Board / Exit Coupe | 上车 / 下车 | Seamlessly hop into the crimson coupe mid-chaos to block traffic yourself or chase the coffee runner. |
| `30s Rush` / `Tabloid` | Timed Rush & Recap | 30 秒冲榜与头条小报 | Runs a 30-second chaos timer and publishes a bilingual **Mercer Street Tabloid** summarizing snatches, cars halted, and locals pulled into the stampede. |

---

## 4. Lifecycle & Isolation / 生命周期与模式隔离

- **Clean Coexistence with Workbench Modes**: `Play Town` (`?mode=play`, default) mounts its own isolated `town.root` group (`citizens`, `coffeeProps`, `car`, `traffic`) separate from `Walk & Play` (`?mode=walk`). Switching modes immediately hides `town.root`, clears active speech bubbles, dismisses open tabloid overlays, and keeps the topbar interactive.
- **Deterministic Offline Verification**: Both `scripts/test-town-director.mjs` (director state machine, relay chains, spill/refill, 30s rush & reset) and `scripts/test-town-routing.mjs` (10-citizen 3D routing & traffic stampede) run headlessly via Node without a GPU or API keys.
