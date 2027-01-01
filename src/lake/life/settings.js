// A recipe contains day-one inputs only. The engine owns all subsequent values.
export const fields = {
  cash: ['初始现金', '经济', 0, 60, 12, '元', '买过面包，手上还够不够赴约？'],
  affection: ['对莱奥的好感', '情感', 0, 100, 46, '', '喜欢他，也要留够花销才能答应。'],
  trust: ['对邮差的信任', '社交', 0, 100, 54, '', '信任不足会放弃编辑的约稿。'],
  family: ['与外公的亲密度', '家庭', 0, 100, 65, '', '亲密度高时，先去河边看望外公。'],
  duty: ['责任感', '精神', 0, 100, 50, '', '越重视承诺，越愿意先去报平安。'],
  energy: ['出门体力', '身体', 10, 100, 84, '', '体力低于 24 时走得更慢。'],
  ginoEnergy: ['出门体力', '身体', 10, 100, 32, '', '等得太累会到树下休息。'],
  hunger: ['饥饿感', '身体', 0, 100, 40, '', '越饿，越难一直站在河边。'],
  savings: ['初始现金', '经济', 0, 40, 2, '元', '攒够 10 元就能买外孙女的明信片。'],
  skill: ['烘焙等级', '成长', 0, 2, 1, '级', '练习一炉升一级，二级就能独立当班。'],
  optimism: ['乐观程度', '精神', 0, 100, 55, '', '被婉拒后，选择去看船或早点回家。'],
  leoEnergy: ['出门体力', '身体', 10, 100, 68, '', '下班后要不要坐下歇脚？'],
  wage: ['熟手日薪', '经济', 6, 16, 9, '元', '店主按等级发薪，学徒只拿一半（向上取整）。'],
  bake: ['烘焙用时', '成长', 1, 12, 3, '秒', '延迟开炉会让客人等得更久。'],
  postage: ['送信报酬', '经济', 0, 24, 14, '元', '跑腿收入影响明天还买不买得起早餐。'],
  courierEnergy: ['出门体力', '身体', 10, 100, 65, '', '低体力会拖慢送信的脚步。'],
  budget: ['约稿预算', '经济', 0, 70, 39, '元', '编辑用这笔钱支付修片费和稿费。'],
  fee: ['单张稿费', '社交', 8, 28, 16, '元', '预算不足时不会托邮差捎信。'],
  price: ['面包单价', '经济', 4, 18, 10, '元', '影响两位顾客的购买力。'],
  grant: ['早市补贴', '社会', 0, 12, 6, '元', '开市时现金不足 10 元的居民可以领取。'],
  tax: ['面包销售税', '社会', 0, 40, 0, '%', '从店主每笔销售额扣除，四舍五入交回镇库。'],
};
export const groups = {
  Marta: ['cash', 'affection', 'trust', 'family', 'duty', 'energy'],
  Gino: ['ginoEnergy', 'hunger', 'savings'],
  Leo: ['skill', 'optimism', 'leoEnergy'],
  Gabriella: ['wage', 'bake'],
  Arturo: ['postage', 'courierEnergy'],
  Bianca: ['budget', 'fee'],
  Town: ['price', 'grant', 'tax'],
};
export const defaults = Object.fromEntries(Object.entries(fields).map(([key, row]) => [key, row[4]]));
export function recipe(values = {}) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) throw Error('配置格式不正确');
  for (const [key, value] of Object.entries(values)) {
    if (!Object.hasOwn(fields, key)) throw Error('不支持的属性');
    const [name, , min, max] = fields[key];
    if (!Number.isInteger(value) || value < min || value > max)
      throw Error(name + '应为 ' + min + ' 至 ' + max + ' 的整数');
  }
  return { ...defaults, ...values };
}
export function encode(values) {
  return JSON.stringify({ format: 'freeblock.behavior/1', values: recipe(values) });
}
export function decode(text) {
  if (text.length > 4096) throw Error('配置超过 4 KB');
  const data = JSON.parse(text);
  if (data?.format !== 'freeblock.behavior/1' || !data.values) throw Error('请使用 Behavior Studio 导出的配置');
  return recipe(data.values);
}
