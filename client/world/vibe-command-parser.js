import catalog from '../../public/worlds/room-catalog.json' with { type: 'json' };
import { validatePatchOps } from './world-controller.js';
import { GRID_TILE_SIZE, ROOM_SLOT_IDS } from './world-blueprint.js';

const REGIONS = [
  ['tokyo_shibuya_rain', /东京|澀谷|涩谷|shibuya|tokyo/iu],
  ['neon_chinatown', /唐人街|中国城|華埠|chinatown/iu],
  ['sunlit_coastal', /滨海|沿海|海岸|海滨|海边|coastal|seaside|harbour town|harbor town/iu],
  ['ny_neon_dusk', /纽约|紐約|新约克|\bnyc\b|new york|mercer dusk/iu],
];
const PROP_PATTERNS = [
  ['streetlight', /路灯|街灯|street\s*lights?|lampposts?|street lamps?/iu],
  ['bench', /长椅|长凳|benches|bench/iu],
  ['vending_machine', /售货机|贩卖机|vending\s+machine/iu],
  ['police_car', /警车|police\s+car/iu],
  ['sports_car', /跑车|sports\s+car|coupe/iu],
  ['hydrant', /消火栓|消防栓|fire\s+hydrant/iu],
  ['tree', /棵树|行道树|street tree/iu],
];
const MODEL_URL = /(?:https?:\/\/|\.\/|\/worlds\/)[^\s"'<>，。]+?\.glb(?:\?[^\s"'<>，。]+)?/iu;
const scaleMatch = /\b(\d{1,5})\s*(?:x|×|\*|乘)\s*(\d{1,5})\b/iu;
const positiveAction = /刷|加|放|摆|投|种|添加|放置|place|add|drop|plant|spawn|create|put/iu;

function words(context, en, zh) {
  return context.lang === 'zh' ? zh + ' / ' + en : en + ' / ' + zh;
}

function coordinates(command) {
  const named = /\bx\s*[=:：]?\s*(-?\d+(?:\.\d+)?)\s*[,，\s]+z\s*[=:：]?\s*(-?\d+(?:\.\d+)?)/iu.exec(command);
  if (named) return { x: Number(named[1]), z: Number(named[2]) };
  const marked = /(?:坐标|格子|tile|cell|coordinates?|at\b)\s*[:：]?\s*[(（]?\s*(-?\d+(?:\.\d+)?)(?:\s*[,，/]\s*(-?\d+(?:\.\d+)?))?/iu.exec(command);
  if (marked) return { x: Number(marked[1]), z: Number(marked[2] ?? 0) };
  const pair = /[(（]\s*(-?\d+(?:\.\d+)?)\s*[,，/]\s*(-?\d+(?:\.\d+)?)\s*[)）]/u.exec(command);
  return pair ? { x: Number(pair[1]), z: Number(pair[2]) } : null;
}

function nearestTile(position, context) {
  const worldTiles = Array.isArray(context.tiles) ? context.tiles : [];
  if (worldTiles.length) {
    const distance = tile => Math.hypot(tile.x - position.x, tile.z - position.z);
    const tile = worldTiles.reduce((best, current) => distance(current) < distance(best) ? current : best);
    return { x: tile.gridX ?? tile.x, z: tile.gridZ ?? tile.z };
  }
  const grid = context.blueprint?.grid;
  const width = grid?.width ?? 3;
  const height = grid?.height ?? 3;
  return { x: Math.round(position.x / GRID_TILE_SIZE + (width - 1) / 2), z: Math.round(position.z / GRID_TILE_SIZE + (height - 1) / 2) };
}

const shopAliases = [/便利店|超市|convenience|24\/7 store/iu, /银行|銀行|bank/iu, /酒吧|afterglow|\bbar\b/iu,
  /咖啡馆|咖啡店|corner caf[eé]/iu, /拉面馆|拉麵|ramen/iu, /游戏厅|街机厅|retro arcade/iu,
  /洗衣房|laundromat/iu, /理发店|barber/iu, /古董店|antique/iu];
function namedShop(command) {
  const index = shopAliases.findIndex(pattern => pattern.test(command));
  return index < 0 ? null : catalog[index];
}
function selectedSlot(command, context) {
  const shop = namedShop(command);
  const slots = context.blueprint?.roomSlots ?? context.roomSlots ?? [];
  const matching = shop && slots.find(slot => slot.url === shop.url);
  return matching?.id ?? context.selectedSlotId ?? slots[0]?.id;
}

function zonePoint(command, context, explicit, warnings) {
  if (explicit) return explicit;
  if (/银行|銀行|bank/iu.test(command)) {
    const bankSlot = context.blueprint?.roomSlots?.find(slot => slot.url === catalog[1].url)?.id;
    const bank = context.roomSlots?.find(slot => slot.id === bankSlot);
    if (bank?.entryPoint || bank?.position) return bank.entryPoint ?? bank.position;
    const grid = context.blueprint?.grid;
    const tile = grid?.tiles?.find(tile => bankSlot && tile.slotId === bankSlot);
    if (tile) return {
      x: (tile.x - (grid.width - 1) / 2) * GRID_TILE_SIZE,
      z: (tile.z - (grid.height - 1) / 2) * GRID_TILE_SIZE,
    };
    warnings.push(words(context, 'The bank slot is unavailable. The zone was placed at your position.', '当前没有银行槽位，区域已放在你所在的位置。'));
  }
  return context.position ?? { x: 0, z: 0 };
}

export function parseVibeCommand(input, context = {}) {
  const command = typeof input === 'string' ? input.trim().slice(0, 1000) : '';
  const ops = [];
  const warnings = [];
  const add = (op, value) => ops.push({ op, value });
  if (!command) return { ops, warnings: [words(context, 'Enter a world command.', '请输入一句改城指令。')] };
  const dimensions = scaleMatch.exec(command);
  if (dimensions) {
    const width = Number(dimensions[1]);
    const height = Number(dimensions[2]);
    const area = Math.max(1, width, height);
    add('set_scale', area === 1 ? 'single_street' : area === 2 ? 'district_2x2' : 'town_3x3');
    if (area > 3) warnings.push(words(context, `The largest town is 3×3. ${width}×${height} was reduced to 3×3.`, `最大支持 3×3 街区，${width}×${height} 已缩为 3×3。`));
    else if (width !== height) warnings.push(words(context, 'The selected layout uses square blocks.', '已使用方形街区布局。'));
  } else if (/单街|一条街|single (?:street|block)/iu.test(command)) add('set_scale', 'single_street');
  else if (/十字路口|交叉路口|crossroads|intersection/iu.test(command) && !/改为|改成|换成|turn .* into|convert|replace/iu.test(command)) add('set_scale', 'crossroads');
  const seed = /(?:种子|seed)\s*[:=：#]?\s*(-?\d+)/iu.exec(command);
  if (seed) add('set_seed', Number(seed[1]));
  const theme = REGIONS.find(([, pattern]) => pattern.test(command));
  if (theme) add('set_theme', theme[0]);
  if (/黄昏|傍晚|dusk|sunset/iu.test(command)) add('set_time','dusk');
  else if (/夜|night/iu.test(command)) add('set_time','night');
  else if (/白天|daytime/iu.test(command)) add('set_time','day');
  if (/暴雪|大雪|下雪|blizzard|snow/iu.test(command)) add('set_weather','snow');
  else if (/雨|rain/iu.test(command)) add('set_weather','rain');
  else if (/晴天|晴朗|放晴|clear|sunny/iu.test(command)) add('set_weather','clear');
  else if (/阴天|阴雾|cloudy|overcast/iu.test(command)) add('set_weather','overcast');
  if (/原版|默瑟原街|mercer flagship|original mercer/iu.test(command)) add('set_base_layout', 'mercer_flagship');
  else if (/程序街区|程序生成|generated (?:layout|town)/iu.test(command)) add('set_base_layout', 'generated');
  const traffic = /(?:车流|车辆数|traffic(?:\s+count)?)\s*(?:改为|设为|到|to|[:=：])?\s*(-?\d+)/iu.exec(command);
  if (traffic) add('set_traffic_count', Number(traffic[1]));

  const explicitPosition = coordinates(command);
  const current = explicitPosition ?? context.position ?? { x: 0, z: 0 };
  const tileRequest = /广场|plaza|lot_shop|lot_building|road_(?:straight|corner|cross|t)|改成路口|改为路口|into an intersection/iu.exec(command);
  if (tileRequest) {
    const match = tileRequest[0].toLowerCase();
    const type = match.startsWith('lot_') || match.startsWith('road_') ? match : /路口|intersection/iu.test(match) ? 'road_cross' : 'plaza';
    const gridPosition = explicitPosition && /格子|\btile\b|\bcell\b/iu.test(command) ? explicitPosition : nearestTile(current, context);
    ops.push({ op: 'set_tile', ...gridPosition, type });
  }
  if (positiveAction.test(command)) {
    for (const [type, pattern] of PROP_PATTERNS) {
      if (pattern.test(command)) ops.push({ op: 'place_prop', prop: { type, x: current.x, y: current.y ?? 0, z: current.z } });
    }
  }
  if (/\.glb\b/iu.test(command)) {
    const url = MODEL_URL.exec(command)?.[0];
    const slotId = selectedSlot(command, context);
    if (url && slotId) ops.push({ op: 'attach_room', slotId, url, profile: 'baked_room' });
    else warnings.push(words(context, 'No usable GLB URL and room slot were supplied. The default building was kept.', '没有可用的 GLB 地址或房间槽位，已保留默认建筑。'));
    const limit = context.blueprint?.grid?.width ? GRID_TILE_SIZE * context.blueprint.grid.width / 2 : 56;
    if (explicitPosition && (Math.abs(current.x) > limit || Math.abs(current.z) > limit)) {
      warnings.push(words(context, 'The model coordinates are outside town bounds.', '模型坐标超出城镇边界。'));
    }
  }
  if (/警戒区|区域|进入就|进去就|终点|alarm zone|warning zone|trigger zone|goal zone|finish line|on entry/iu.test(command)) {
    const actions = [];
    const isAlarm = /警报|警戒|alarm/iu.test(command);
    const isGoal = /终点|目标|goal|finish/iu.test(command);
    const isToast = /提示|通知|toast|message/iu.test(command);
    if (isAlarm) actions.push({ type: 'trigger_alarm' });
    if (isGoal) actions.push({ type: 'mark_goal' });
    const label = isAlarm ? words(context, 'Bank security zone', '银行警戒区') : isGoal
      ? words(context, 'Finish line', '终点') : words(context, 'Zone entered', '已进入区域');
    if (isToast || !actions.length) actions.push({ type: 'show_toast', message: label });
    const point = zonePoint(command, context, explicitPosition, warnings);
    ops.push({ op: 'add_zone', zone: { x: point.x, z: point.z, radius: isAlarm ? 2.4 : 3, label, actions } });
  }
  if (/删除市民|移除市民|remove (?:the )?citizen|delete (?:the )?citizen/iu.test(command)) ops.push({op:'remove_npc'});
  else if (/市民|居民|行人|citizens?|pedestrians?|autonomous\s+npc/iu.test(command) && positiveAction.test(command)) {
    const count = /(?:加|放|spawn|add)\s*(?:出|进|入)?\s*([1-3一二两三])\s*(?:个|名|位|\bcitizens?\b|\bpedestrians?\b)/iu.exec(command)?.[1];
    const amount = Number(count) || ({ 一: 1, 二: 2, 两: 2, 三: 3 })[count] || 1;
    for (let index = 0; index < amount; index += 1) {
      const targetSlotId = selectedSlot(command, context) ?? ROOM_SLOT_IDS[0];
      ops.push({ op: 'spawn_npc', npc: { targetSlotId, ...(explicitPosition ? { x: current.x, z: current.z } : {}) } });
    }
  }
  const shop = namedShop(command);
  if (shop && !/警戒|区域|alarm|zone|市民|citizen|\.glb/iu.test(command)) {
    const slotId = context.selectedSlotId ?? selectedSlot(command, context);
    if (slotId) ops.push({ op: 'attach_room', slotId, url: shop.url, profile: shop.profile });
  }
  if (!ops.length && !warnings.length) warnings.push(words(context, 'Try a scale, theme, weather, prop, zone, or citizen command.', '可以试试改规模、换皮肤、改天气、放道具、设区域或加市民。'));
  return { ops, warnings };
}

let customParser = null;

export function setCustomParser(parser) {
  if (parser !== null && typeof parser !== 'function') throw new TypeError('Parser must be a function or null.');
  customParser = parser;
}

export async function parseVibePrompt(text, context = {}) {
  if (!customParser) return parseVibeCommand(text, context);
  try {
    const answer = await customParser(text, context);
    const ops = Array.isArray(answer) ? answer : answer?.ops;
    if (validatePatchOps(ops).length === 0) {
      return { ops, warnings: Array.isArray(answer?.warnings) ? answer.warnings.filter(message => typeof message === 'string').slice(0, 8) : [] };
    }
  } catch {
    // A failed external parser still leaves local editing available.
  }
  const result = parseVibeCommand(text, context);
  result.warnings.unshift(words(context, 'The custom parser could not provide a valid patch. Built-in commands were used.', '自定义解析器未提供有效指令，已使用内置解析器。'));
  return result;
}
