// Bilingual (zh / en) dictionary and localization helpers for the FreeBlock 2.0 HUD.

export function normalizeLang(lang) {
  return lang === 'en' ? 'en' : 'zh';
}

const STRINGS = {
  zh: {
    residents:'所有居民', closeResidents:'关闭居民列表', searchResidents:'搜姓名、地点或活动', emptyResidents:'没找到居民，换个关键词试试。',
    townTab:'调整小镇', townRequest:'告诉小镇助手你想怎么改', wish:'试试「给每人补贴 2 元」', preview:'预览',
    unclear:'请说出想改的项目和数值，比如「早餐改成 2 元」。', single:'一次先改一项，请只给一个数值。',
    range:'可用范围', unchanged:'与当前相同', chooseShop:'请说明是哪家店，比如「面包店日薪 18 元」。',
    aidEffect:'补贴每天发一次。今天还没领的居民会立即领取，镇库余额不足时停发。', thinking:'正在理解…', stale:'设置已变化，请重新预览。',
    assistant:'小镇助手', confirmPolicy:'确认调整', dailyAid:'每日补贴',
    fold: '收起详情', expand: '展开详情', grantAmount: '拨款金额', trustValue: '信任值',
    topBarLabel: '小镇观察控制栏',
    clockLabel: '小镇时间',
    speedGroupLabel: '时间倍速',
    popLabel: '小镇人数',
    popUnit: '人',
    ended: '今天结束了',
    pause: '暂停',
    replayPrefix: '重演 ',
    nextDay: '下一天',
    finishDay: '结束今天',
    langToggleTitle: 'Switch to English',
    langToggleLabel: 'EN',
    godMode: '上帝模式',
    godModeTitle: '上帝模式',
    godBadgeUnit: '岗',
    personCardLabel: '居民状态',
    closePersonLabel: '关闭居民卡片',
    closeGodLabel: '关闭上帝模式',
    talk: '聊聊',
    follow: '跟随',
    following: '跟随中',
    cash: '余额',
    energy: '精力',
    action: '正在做',
    why: '原因',
    goal: '愿望',
    ageUnit: '岁',
    defaultPlace: '小镇街上',
    jobNone: '自由身',
    tabEvents: '动态',
    tabProfile: '档案',
    tabIntervene: '干预',
    tabControl: '实验与存档',
    tabLedger: '账本',
    todayEvents: '今日记录',
    eventsEmpty: '今天还没有记录',
    causePrefix: '因：',
    policyPrefix: '政策：',
    policyTag: '政策来源',
    traceHint: '点此追因',
    traceTitle: '事情的经过',
    traceStepsSuffix: ' 个环节',
    balanceLabel: '余额',
    memoriesTitle: '回忆',
    memoriesEmpty: '暂无回忆',
    traitsTitle: '性格与倾向',
    traitsEmpty: '暂无性格数据',
    socialLabel: '社交',
    relationsTitle: '人际关系',
    relationsEmpty: '暂无互动记录',
    replayLabel: '每店岗位',
    replayTag: '从第 1 天早上重来',
    slot1: '每店 1 岗',
    slot2: '每店 2 岗',
    compare: '对比两种开局',
    compareIntervention: '对比调整前后',
    compareInterventionHint: '截至明晚',
    dismissCompare: '关闭对比',
    restore: '回到原局',
    restoreTitleReady: '恢复到更改岗位前的原局',
    restoreTitleDisabled: '修改岗位后可回到原局',
    sessionTitle: '小镇进度',
    undo: '撤回',
    save: '保存',
    load: '读档',
    legacy: '家谱',
    reset: '重开',
    resetPrompt: '重新开始？手动存档会保留。',
    resetConfirm: '确认重开',
    cancel: '取消',
    liveCapLabel: '每店岗位',
    liveCapTag: '下轮招聘生效',
    liveCap1: '1 岗',
    liveCap2: '2 岗',
    shopWageLabel: '店铺日薪',
    apply: '应用',
    policyTitle: '生活与税收',
    priceLabel: '早餐价',
    taxLabel: '税率',
    subsidyLabel: '补贴',
    perPersonUnit: '/人',
    grantLabel: '镇库拨款',
    grantBtn: '拨款',
    socialAdjustLabel: '社交倾向',
    trustAdjustLabel: '信任程度',
    targetLabel: '对象',
    shopLabel: '店铺',
    choicesLabel: '人生选择',
    choiceQuit: '辞职',
    choiceStart: '创业',
    choiceMove: '搬家',
    choiceBond: '结伴',
    noOtherResidents: '无其他居民',
    treasuryLabel: '镇库',
    residentsTotalLabel: '居民总额',
    shopsTotalLabel: '店铺总额',
    shopsTitle: '三店经营',
    stockLabel: '库存',
    ordersLabel: '订单',
    wageLabel: '日薪',
    ledgerTitle: '近期账目',
    ledgerEmpty: '暂无资金流水',
    compareTitle: '开局对比',
    compareInterventionTitle: '对比调整前后',
    currentChip: '当前',
    dayEndLabel: '日终',
    wagesLabel: '工资',
    hintText: '点一位居民看计划',
    watchAda: '跟随阿达',
    fallbackEvent: '发生了一件事',
    noticeLabel: '小镇提示',
    dismissNotice: '关闭提示',
  },
  en: {
    residents:'Residents', closeResidents:'Close residents', searchResidents:'Search names, places or activities', emptyResidents:'No matches. Try another search.',
    townTab:'Town', townRequest:'Ask the town assistant for a change', wish:'Try “Give everyone 2”', preview:'Preview',
    unclear:'Name one setting and a value, e.g. “Breakfast 2”.', single:'Change one setting at a time with one number.',
    range:'Allowed range', unchanged:'Already set', chooseShop:'Name a shop, e.g. “Bakery pay 18”.',
    aidEffect:'Paid once daily while funds last. Anyone still due today gets paid now.', thinking:'Thinking…', stale:'Settings changed. Preview again.',
    assistant:'Town assistant', confirmPolicy:'Confirm', dailyAid:'Daily subsidy',
    fold: 'Hide details', expand: 'Show details', grantAmount: 'Grant amount', trustValue: 'Trust level',
    topBarLabel: 'Town observer bar',
    clockLabel: 'Town clock',
    speedGroupLabel: 'Simulation speed',
    popLabel: 'Town population',
    popUnit: 'residents',
    ended: 'Ended',
    pause: 'Pause',
    replayPrefix: 'Replay ',
    nextDay: 'Next day',
    finishDay: 'End day',
    langToggleTitle: '切换到中文',
    langToggleLabel: '中文',
    godMode: 'God Mode',
    godModeTitle: 'God Mode',
    godBadgeUnit: ' slots',
    personCardLabel: 'Resident details',
    closePersonLabel: 'Close resident card',
    closeGodLabel: 'Close God Mode',
    talk: 'Talk',
    follow: 'Follow',
    following: 'Following',
    cash: 'Cash',
    energy: 'Energy',
    action: 'Action',
    why: 'Reason',
    goal: 'Goal',
    ageUnit: 'yrs',
    defaultPlace: 'Town street',
    jobNone: 'Unassigned',
    tabEvents: 'Events',
    tabProfile: 'Profile',
    tabIntervene: 'Adjust',
    tabControl: 'Play & saves',
    tabLedger: 'Ledger',
    todayEvents: "Today's Events",
    eventsEmpty: 'No events recorded yet today',
    causePrefix: 'Because: ',
    policyPrefix: 'Policy: ',
    policyTag: 'Policy',
    traceHint: 'Trace cause',
    traceTitle: 'How it happened',
    traceStepsSuffix: ' steps',
    balanceLabel: 'Balance',
    memoriesTitle: 'Memories',
    memoriesEmpty: 'No personal memories yet',
    traitsTitle: 'Traits',
    traitsEmpty: 'No trait profile available',
    socialLabel: 'Social',
    relationsTitle: 'Trust & Ties',
    relationsEmpty: 'No relationship ties yet',
    replayLabel: 'Jobs per shop',
    replayTag: 'Replay from day 1',
    slot1: '1 job',
    slot2: '2 jobs',
    compare: 'Compare outcomes',
    compareIntervention: 'Compare changes',
    compareInterventionHint: 'By tomorrow night',
    dismissCompare: 'Close',
    restore: 'Restore',
    restoreTitleReady: 'Restore the original run',
    restoreTitleDisabled: 'Available after a replay',
    sessionTitle: 'Progress',
    undo: 'Undo',
    save: 'Save',
    load: 'Load',
    legacy: 'Family tree',
    reset: 'Restart',
    resetPrompt: 'Restart? Your manual save will be kept.',
    resetConfirm: 'Confirm Restart',
    cancel: 'Cancel',
    liveCapLabel: 'Jobs per shop',
    liveCapTag: 'Next hiring round',
    liveCap1: '1 job',
    liveCap2: '2 jobs',
    shopWageLabel: 'Daily pay',
    apply: 'Apply',
    policyTitle: 'Cost of living',
    priceLabel: 'Breakfast',
    taxLabel: 'Tax',
    subsidyLabel: 'Subsidy',
    perPersonUnit: '/ea',
    grantLabel: 'Town grant',
    grantBtn: 'Grant',
    socialAdjustLabel: 'Sociability',
    trustAdjustLabel: 'Trust in others',
    targetLabel: 'Target',
    shopLabel: 'Shop',
    choicesLabel: 'Life choices',
    choiceQuit: 'Quit Job',
    choiceStart: 'Start Shop',
    choiceMove: 'Move',
    choiceBond: 'Bond',
    noOtherResidents: 'No other residents',
    treasuryLabel: 'Treasury',
    residentsTotalLabel: 'Residents',
    shopsTotalLabel: 'Shops',
    shopsTitle: 'Shops',
    stockLabel: 'Stock',
    ordersLabel: 'Orders',
    wageLabel: 'Wage',
    ledgerTitle: 'Recent transfers',
    ledgerEmpty: 'No cash transfers yet',
    compareTitle: 'Job comparison',
    compareInterventionTitle: 'Before & after',
    currentChip: 'Active',
    dayEndLabel: 'Cash',
    wagesLabel: 'Wages',
    hintText: 'Pick a resident to see plans',
    watchAda: 'Follow Ada',
    fallbackEvent: 'Something happened',
    noticeLabel: 'Town notice',
    dismissNotice: 'Dismiss notice',
  },
};

const SHOP_NAMES = {
  bakery: { zh: '面包店', en: 'Bakery' },
  books: { zh: '旧书摊', en: 'Bookshop' },
  dock: { zh: '花店', en: 'Florist' },
};

const TRAIT_NAMES = {
  extraversion: { zh: '外向', en: 'Extraversion' },
  social: { zh: '外向', en: 'Social' },
  ambition: { zh: '野心', en: 'Ambition' },
  risk: { zh: '冒险', en: 'Risk' },
  altruism: { zh: '利他', en: 'Altruism' },
  thrift: { zh: '节俭', en: 'Thrift' },
  duty: { zh: '责任', en: 'Duty' },
  responsibility: { zh: '责任', en: 'Duty' },
};

const EVENT_KIND_NAMES = {
  choice: { zh: '决策', en: 'Choice' },
  apply: { zh: '申请', en: 'Apply' },
  reserve: { zh: '接班', en: 'Hired' },
  blocked: { zh: '受阻', en: 'Blocked' },
  depart: { zh: '出发', en: 'Depart' },
  cross: { zh: '过桥', en: 'Cross' },
  arrival: { zh: '抵达', en: 'Arrive' },
  complete: { zh: '收工', en: 'Done' },
  wage: { zh: '工钱', en: 'Wage' },
  purchase: { zh: '消费', en: 'Buy' },
  sale: { zh: '货款', en: 'Sale' },
  meet: { zh: '碰面', en: 'Meet' },
  cooperate: { zh: '合作', en: 'Co-op' },
  evening: { zh: '傍晚', en: 'Evening' },
  shelter: { zh: '歇脚', en: 'Shelter' },
  grant: { zh: '拨款', en: 'Grant' },
  tax: { zh: '税收', en: 'Tax' },
  subsidy: { zh: '补贴', en: 'Subsidy' },
  intervene: { zh: '干预', en: 'Action' },
  quit: { zh: '辞职', en: 'Quit' },
  start: { zh: '入行', en: 'Start' },
  move: { zh: '搬家', en: 'Move' },
  bond: { zh: '结伴', en: 'Bond' },
  trust: { zh: '信任', en: 'Trust' },
  talk: { zh: '对话', en: 'Talk' },
  promise: { zh: '约定', en: 'Promise' },
};

/**
 * Look up a localized UI label by key.
 * @param {'zh' | 'en' | string | undefined} lang
 * @param {string} key
 * @returns {string}
 */
export function t(lang, key) {
  const code = normalizeLang(lang);
  return STRINGS[code][key] ?? STRINGS.zh[key] ?? key;
}

/**
 * Localize a shop identifier, falling back to an explicit shop name when provided.
 * @param {string} shopId
 * @param {'zh' | 'en' | string | undefined} lang
 * @param {string} [providedName]
 * @returns {string}
 */
export function formatShopName(shopId, lang = 'zh', providedName = '') {
  const code = normalizeLang(lang);
  if (typeof providedName === 'string' && providedName.trim()) {
    return providedName.trim();
  }
  const entry = SHOP_NAMES[shopId];
  if (entry) return entry[code];
  return shopId || '';
}

/**
 * Localize a trait key name.
 * @param {string} key
 * @param {'zh' | 'en' | string | undefined} lang
 * @returns {string}
 */
export function formatTraitName(key, lang = 'zh') {
  const code = normalizeLang(lang);
  const lower = String(key || '').toLowerCase();
  const entry = TRAIT_NAMES[lower];
  if (entry) return entry[code];
  return String(key || '');
}

/**
 * Localize an event kind badge.
 * @param {string} kind
 * @param {'zh' | 'en' | string | undefined} lang
 * @returns {string}
 */
export function formatEventKind(kind, lang = 'zh') {
  const code = normalizeLang(lang);
  const entry = EVENT_KIND_NAMES[String(kind || '').toLowerCase()];
  if (entry) return entry[code];
  return String(kind || '');
}
