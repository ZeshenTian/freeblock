// Bilingual localization (English / Chinese) for Behavior Studio.
// Keeps the deterministic rule engine in src/lake/life/ canonical while
// translating all UI labels, parameters, presets, bubbles, and causal traces.

export function resolveLang(search = typeof location !== 'undefined' ? location.search : '') {
  const param = new URLSearchParams(search).get('lang')?.toLowerCase() ?? '';
  if (param.startsWith('zh')) return 'zh';
  if (param.startsWith('en')) return 'en';
  return 'en';
}

export const SYSTEM_EN = {
  经济: 'Economy',
  情感: 'Romance',
  社交: 'Social',
  精神: 'Mind',
  家庭: 'Family',
  成长: 'Growth',
  身体: 'Body',
  社会: 'Civic',
};

export const PLACE_EN = {
  steps: 'Café Steps',
  door: 'Bakery Door',
  oven: 'Bakery Window',
  till: 'Bakery Counter',
  order: 'Bakery',
  round: 'Bakery',
  quay: 'River Rail',
  visit: 'River Rail',
  shade: 'Plane Tree',
  shadeVisit: 'Plane Tree',
  rail: 'Flower Bridge',
  portrait: 'Flower Bridge',
  lookout: 'Flower Bridge',
  west: 'Flower Bridge',
  east: 'Flower Bridge',
  mill: 'Bridge West End',
  bench: 'Bell Tower Steps',
  books: 'Bookstall',
  print: 'Bookstall',
  counter: 'Bookstall',
  letter: 'Bookstall',
  square: 'Bell Tower Square',
  lane: 'West Bank Lane',
  stop: 'River Rail',
  flower: 'Flower Cart',
  pier: 'Pier Crossing',
};

export const ROSTER_EN = {
  Marta: ['Marta', 'Photographer', 'Promised Grandpa breakfast today. Keeps her word no matter how busy.'],
  Gino: ['Gino', 'Retired Miller', 'Early riser all his life. Wants to revisit the river bend from old photos.'],
  Leo: ['Leo', 'Baker Apprentice', 'Keeps burning the first batch. Wants to run a solo shift—and invite Marta to watch boats.'],
  Gabriella: ['Gabriella', 'Bakery Owner', 'Glad to pay full baker wages once her apprentice can bake a clean batch solo.'],
  Arturo: ['Arturo', 'Postman', 'Takes detours if needed so every spoken message arrives in person.'],
  Bianca: ['Bianca', 'Postcard Editor', 'Only buys photos taken by locals to preserve everyday life on Flower Bridge.'],
};

export const ROLE_EN = {
  摄影师: 'Photographer',
  退休磨坊工: 'Retired Miller',
  面包学徒: 'Baker Apprentice',
  面包师: 'Baker',
  面包店主: 'Bakery Owner',
  邮差: 'Postman',
  明信片编辑: 'Postcard Editor',
};

export const FIELD_EN = {
  cash: ['Starting Cash', 'Economy', '$', 'After buying bread, will she still have enough left to accept the invite?'],
  affection: ['Affection for Leo', 'Romance', '', 'She needs both affection and spare cash before saying yes.'],
  trust: ['Trust in Postman', 'Social', '', 'Low trust causes Marta to decline the editor’s commission.'],
  family: ['Bond with Grandpa', 'Family', '', 'High closeness makes her visit Grandpa by the river first.'],
  duty: ['Sense of Duty', 'Mind', '', 'Higher duty makes her check in first so Grandpa won’t worry.'],
  energy: ['Starting Energy', 'Body', '', 'Below 24 energy, walking speed drops.'],
  ginoEnergy: ['Starting Energy', 'Body', '', 'If he tires out waiting, he moves under the plane tree.'],
  hunger: ['Hunger', 'Body', '', 'Higher hunger shortens how long he can stand by the river.'],
  savings: ['Starting Cash', 'Economy', '$', 'Saving $10 lets him buy his granddaughter’s postcard.'],
  skill: ['Baking Level', 'Growth', ' lv', 'One practice batch adds a level; Level 2 unlocks solo shifts.'],
  optimism: ['Optimism', 'Mind', '', 'If turned down, decides whether to watch boats solo or go home early.'],
  leoEnergy: ['Starting Energy', 'Body', '', 'Determines whether he needs to sit on the steps after work.'],
  wage: ['Baker Daily Wage', 'Economy', '$', 'Full wage at Level 2; apprentices receive half (rounded up).'],
  bake: ['Baking Time', 'Growth', 's', 'Slower baking keeps customers waiting longer.'],
  postage: ['Delivery Fee', 'Economy', '$', 'Courier earnings affect whether he can afford breakfast tomorrow.'],
  courierEnergy: ['Starting Energy', 'Body', '', 'Low energy slows down mail delivery.'],
  budget: ['Commission Budget', 'Economy', '$', 'Editor budget for retouching wages and photo fees.'],
  fee: ['Photo Commission', 'Social', '$', 'If budget falls short, she won’t send the postman with a message.'],
  price: ['Bread Price', 'Economy', '$', 'Directly shifts purchasing power for bakery customers.'],
  grant: ['Morning Stipend', 'Civic', '$', 'Paid at market open to residents with less than $10 cash.'],
  tax: ['Bread Sales Tax', 'Civic', '%', 'Deducted from each loaf sold and returned to the town treasury.'],
};

export const PRESETS = [
  { zh: ['花桥邀约（默认）', '12 元 · 好感 46'], en: ['Flower Bridge Invite (Baseline)', '$12 · Affection 46'], values: {} },
  { zh: ['提高好感', '12 元 · 好感 80'], en: ['Raise Affection', '$12 · Affection 80'], values: { affection: 80 } },
  { zh: ['增加现金', '20 元 · 好感 46'], en: ['Add Starting Cash', '$20 · Affection 46'], values: { cash: 20 } },
  { zh: ['两项都提高', '20 元 · 好感 80'], en: ['Raise Cash & Affection', '$20 · Affection 80'], values: { cash: 20, affection: 80 } },
  { zh: ['面包涨价实验', '面包单价提高到 17 元'], en: ['Bread Price Experiment', 'Raise bread price to $17'], values: { price: 17 } },
  { zh: ['没有补贴的早晨', '6 元 · 早市补贴 0 元'], en: ['Morning Without Stipend', '$6 · Stipend $0'], values: { cash: 6, grant: 0 } },
  { zh: ['邮差的口信', '对邮差的信任降到 20'], en: ['Postman’s Message', 'Lower trust in postman to 20'], values: { trust: 20 } },
  { zh: ['第一次当班', '莱奥的烘焙等级从 0 起步'], en: ['First Bakery Shift', 'Leo starts at baking level 0'], values: { skill: 0 }, actor: 'Leo' },
];

export const UI = {
  zh: {
    docTitle: 'Behavior Studio · FreeBlock 行为工作台',
    sceneTitle: '微缩街区',
    cases: '实验',
    library: '保存与分享',
    tabPerson: '居民属性',
    tabTown: '全镇规则',
    tabHistory: '行为记录',
    reset: '恢复初始值',
    rerun: '重新模拟',
    applyRerun: '应用并重跑',
    rerunTitle: '从第一天重新开始',
    applyTitle: '从第一天应用所有修改',
    stageAria: '实时模拟',
    pause: '暂停',
    resume: '继续',
    full: '切换全景',
    close: '关闭',
    loading: '正在准备街景…',
    loadFail: '场景未能启动，请开启硬件加速并刷新。',
    townHeading: '全镇规则',
    townDesc: '修改第一天的物价和政策。镇库初始有 240 元。',
    allFilter: '全部',
    emptyHistory: '本局还没有这类记录。',
    traceTitle: '行为追溯',
    watchPrefix: '跟拍',
    casesTitle: '选择实验',
    casesDesc: '选择一组初始值，从第一天早上 7 点开始。',
    libraryTitle: '保存与分享',
    libraryDesc: '保存当前面板中的初始值。载入配置会重开第一天。',
    save: '保存到本机',
    restore: '读取上次保存',
    exportJson: '导出 JSON',
    importJson: '导入 JSON',
    linkLabel: '实验链接',
    offlineLinkLabel: '离线配置码（粘贴在页面地址末尾）',
    copyLink: '复制链接',
    copyCode: '复制配置码',
    shareHint: '本机地址仅在这台电脑可用。跨设备可交换 JSON，也可以在相同站点打开分享链接。',
    copiedLink: '链接已复制。',
    copiedCode: '配置码已复制。',
    copyFallback: '已选中链接，请手动复制。',
    savedLocal: '已保存至本机浏览器。',
    saveFail: '浏览器不允许保存，请导出 JSON。',
    noSaved: '本机还没有配置。',
    readFail: '无法读取保存的配置。',
    fileTooBig: '配置超过 4 KB。',
    badJson: '文件不是有效的 JSON。',
    resetNotice: '所有属性已恢复默认，重新模拟后生效。',
    badHashKeep: '配置链接无效，已保留当前实验。',
    badHashDefault: '配置链接无效，已使用默认初始值。',
    inviteHeading: '花桥邀约',
    dayLabel: (d, t) => `第 ${d} 天　${t}`,
    whoStats: (title, name, role, cash) => `${title}　/　${name} · ${role}　${cash} 元`,
    townStats: (treasury, sales) => `实时镇库 ${treasury} 元　今日售出 ${sales} 份`,
    personStats: (cash, energy, affection) =>
      `实时现金 ${cash} 元　体力 ${energy}${affection != null ? '　好感 ' + affection : ''}`,
    priorRun: (cash, affection, after) => `上轮 · ${cash} 元 / 好感 ${affection} · ${after}`,
    langBtn: 'EN',
    langTitle: 'Switch to English',
  },
  en: {
    docTitle: 'Behavior Studio · FreeBlock',
    sceneTitle: 'Canal District',
    cases: 'Presets',
    library: 'Save & Share',
    tabPerson: 'Residents',
    tabTown: 'Town Rules',
    tabHistory: 'Causal Log',
    reset: 'Reset',
    rerun: 'Re-simulate',
    applyRerun: 'Apply & Re-run',
    rerunTitle: 'Restart from Day 1',
    applyTitle: 'Apply all parameter changes from Day 1',
    stageAria: 'Live Simulation',
    pause: 'Pause',
    resume: 'Resume',
    full: 'Toggle Fullscreen',
    close: 'Close',
    loading: 'Preparing district…',
    loadFail: 'Scene failed to start. Enable hardware acceleration and reload.',
    townHeading: 'Town Rules',
    townDesc: 'Adjust Day 1 prices and policy. Town treasury starts with $240.',
    allFilter: 'All',
    emptyHistory: 'No events recorded in this category yet.',
    traceTitle: 'Causal Trace',
    watchPrefix: 'Follow ',
    casesTitle: 'Choose Experiment',
    casesDesc: 'Pick a Day 1 preset starting at 07:00.',
    libraryTitle: 'Save & Share',
    libraryDesc: 'Save current Day 1 parameters. Loading a recipe restarts Day 1.',
    save: 'Save Locally',
    restore: 'Load Saved',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    linkLabel: 'Shareable Link',
    offlineLinkLabel: 'Offline Config Hash (append to page URL)',
    copyLink: 'Copy Link',
    copyCode: 'Copy Hash',
    shareHint: 'Local URLs work only on this machine. Exchange JSON files or share links on the same site.',
    copiedLink: 'Link copied.',
    copiedCode: 'Config hash copied.',
    copyFallback: 'Link selected—press Ctrl/Cmd+C to copy.',
    savedLocal: 'Saved to browser storage.',
    saveFail: 'Browser blocked storage—export JSON instead.',
    noSaved: 'No saved recipe on this device yet.',
    readFail: 'Could not read saved recipe.',
    fileTooBig: 'Recipe file exceeds 4 KB.',
    badJson: 'File is not valid JSON.',
    resetNotice: 'All parameters reset to defaults. Re-simulate to apply.',
    badHashKeep: 'Invalid share link; kept current experiment.',
    badHashDefault: 'Invalid share link; loaded defaults.',
    inviteHeading: 'Flower Bridge Invite',
    dayLabel: (d, t) => `Day ${d} · ${t}`,
    whoStats: (title, name, role, cash) => `${title} / ${name} · ${role} · $${cash}`,
    townStats: (treasury, sales) => `Treasury $${treasury} · Sold Today ${sales}`,
    personStats: (cash, energy, affection) =>
      `Cash $${cash} · Energy ${energy}${affection != null ? ' · Affection ' + affection : ''}`,
    priorRun: (cash, affection, after) => `Prev run · $${cash} / Affection ${affection} · ${after}`,
    langBtn: '中文',
    langTitle: '切换到中文',
  },
};

const NAME_EN = {
  玛尔塔: 'Marta',
  吉诺: 'Gino',
  莱奥: 'Leo',
  加布里埃拉: 'Gabriella',
  阿图罗: 'Arturo',
  比安卡: 'Bianca',
};

const EXACT_EN = {
  // Task labels
  收工回去: 'Heading home',
  收工歇脚: 'Done for the day',
  买热面包: 'Buy warm bread',
  买面包: 'Buy bread',
  给外公送早餐: 'Deliver breakfast',
  去赴约: 'Meet at bridge',
  拍一张明信片: 'Shoot postcard',
  陪外公看船: 'Watch boats with Grandpa',
  练习构图: 'Practice framing',
  等外孙女: 'Wait for Marta',
  开炉烤面包: 'Bake first batch',
  独自看店: 'Run bakery solo',
  跟店主学烘焙: 'Learn baking',
  整理明信片: 'Sort postcards',
  去书摊取件: 'Pick up mail',
  先去报个平安: 'Check in with Grandpa',
  帮忙修照片: 'Retouch photos',
  接过面包: 'Pick up bread',
  选下期封面: 'Pick next cover',
  和外孙女吃早餐: 'Breakfast with Marta',
  陪外公吃早餐: 'Breakfast with Grandpa',
  给玛尔塔让出机位: 'Make room for photo',
  一起看船: 'Watch boats together',
  去交照片: 'Deliver photo',
  去树下歇脚: 'Rest under plane tree',
  买一张明信片: 'Buy postcard',
  去花桥看船: 'Watch boats on bridge',
  在树下乘凉: 'Rest in the shade',
  照看面包店: 'Tend bakery',
  一个人去看船: 'Watch boats alone',
  等玛尔塔: 'Wait for Marta',
  去石阶休息: 'Rest on steps',
  捎口信给玛尔塔: 'Deliver message to Marta',
  送信到花店: 'Deliver mail to florist',
  把明信片送去钟楼: 'Bring postcards to square',

  // Task reasons & bubbles
  '走累了，早点回去歇脚。': 'Tired from walking—heading home early.',
  '忙完了，回去休息。': 'All done for the day—heading home.',
  '今天的事办完了。': 'Finished everything for today.',
  '趁面包还是热的，赶快送过去。': 'Bring it over while the loaf is still warm.',
  '答应了莱奥，陪他去花桥看船。': 'Said yes to Leo—meeting at Flower Bridge.',
  '外公总说，湖上每天的船都不一样。': 'Grandpa says no two boats on the canal look alike.',
  '没有委托，也想留一张花桥的照片。': 'No commission today, still wants a bridge shot.',
  '约好在栏杆边吃早饭，顺便看看船。': 'Waiting by the rail for breakfast and boats.',
  '先烤两份，今天的收入要够发薪。': 'Baking two loaves to cover today’s wages.',
  '已经出师，今天能领师傅的工钱。': 'Ready for solo shifts and full baker wages.',
  '再练一炉就能独立当班。': 'One more batch before running shifts solo.',
  '先从学会生火开始。': 'Starting from the basics of oven heat.',
  '想收一张花桥的新照片，托邮差捎个信。': 'Needs a fresh Flower Bridge photo—sending word via postman.',
  '先问问编辑有没有要带的话。': 'Checking if the editor has a message to pass on.',
  '上回外公等累了，今天先告诉他我到了。': 'Grandpa got tired waiting last time—checking in first.',
  '惦记外公，想先让他安心。': 'Wants to reassure Grandpa before buying bread.',
  '手头的钱够买一份热面包。': 'Has enough cash for a warm loaf.',
  '答应了外公一起吃早饭。': 'Promised Grandpa breakfast together.',
  '刚好，下一趟得走到河对面。': 'Just in time—next delivery is across the canal.',
  '吃饱了，能再走一趟花桥。': 'Fed and ready to cross Flower Bridge again.',
  '留一个软的，外公牙口不好。': 'A soft loaf please—easier for Grandpa.',
  '这张好，我要把它印成明信片。': 'Lovely shot—printing this for our next postcard.',
  '这期预算用完了。': 'Out of budget for this issue.',
  '和比安卡再看一遍照片。': 'Reviewing the shots with Bianca.',
  '够买面包了！': 'Enough for bread now!',
  '领到工钱了，外公还在等我。': 'Got paid—hurrying back for Grandpa.',
  '外公，我已经到了，去买个面包就回来。': 'Grandpa, I’m here—grabbing bread right now!',
  '外公在等，买个热面包就回来。': 'Grandpa is waiting—picking up a warm loaf.',
  '跑这么远，先陪我歇会儿吧。': 'You came all this way—sit with me a bit.',
  '还热着呢！走，带你去看船。': 'Still warm! Let’s go watch the boats.',
  '她记得我喜欢软面包。': 'She remembered I like soft bread.',
  '陪他吃完再走。': 'Staying until he finishes breakfast.',
  '从桥头看船，不挡她拍照。': 'Stepping aside so she has a clear frame.',
  '看，那条船又回来了。': 'Look—that sailboat is coming back.',
  '慢一点，船就要经过花桥了。': 'Take it slow—the boat is passing Flower Bridge.',
  '先陪莱奥看一会儿船，再拍照。': 'Watching boats with Leo before shooting.',
  '把花桥的照片亲手交给编辑。': 'Handing the Flower Bridge photo to the editor.',
  '这一张，给我留着吧。': 'Save this postcard for me.',
  '腿有些酸，还是去树下等吧。': 'Legs are sore—waiting under the tree instead.',
  '站得太久了，得找片阴凉。': 'Stood too long—looking for shade.',
  '攒够十元了，去书摊看看外孙女拍的照片。': 'Saved $10—going to buy Marta’s postcard.',
  '吃过早饭，想给外孙女指指旧航线。': 'After breakfast, wants to point out old boat routes.',
  '晚了些，今天不赶船了。': 'A bit late—skipping the bridge today.',
  '第一炉好了，趁热吃。': 'First batch is out—get it while it’s hot!',
  '卖完这一炉就收摊。': 'Closing once this batch sells out.',
  '学会了火候，能接下独立班次。': 'Mastered the oven—ready for solo shifts.',
  '这次没烤焦！我来看店吧。': 'Didn’t burn it this time! I can tend the counter.',
  '那就说好了，花桥见！': 'It’s a date—see you on Flower Bridge!',
  '不急，改天再一起看船。': 'No rush—we’ll watch boats another day.',
  '答应了莱奥，饭后一起看船。': 'Agreed to meet Leo on the bridge after breakfast.',
  '说好了吃过早饭再见。': 'Waiting for Marta after breakfast.',
  '站了一上午，腿都酸了。': 'Been on his feet all morning.',
  '下班沿着河走走。': 'Taking a stroll along the canal after work.',
  '见到玛尔塔，请她帮我拍张花桥。': 'If you see Marta, ask her for a Flower Bridge shot.',
  '比安卡托我带个话，去河边找她。': 'Carrying Bianca’s message to Marta by the river.',
  '今天没信，先去买早饭。': 'No messages today—grabbing breakfast first.',
  '送完口信，买份面包当午饭。': 'Message delivered—buying bread for lunch.',
  '等了好一阵，先去吃点东西。': 'Waited a while—getting something to eat.',
  '带着今天选好的照片去摆摊。': 'Taking today’s postcards to Bell Tower Square.',

  // Events & transitions
  玛尔塔先去看望外公: 'Marta checked on Grandpa first',
  先报平安再买面包: 'Check in first, then buy bread',
  '钱不够，玛尔塔改道去挣工钱': 'Short on cash—Marta detoured to earn wages',
  先去书摊修照片: 'Retouch photos at bookstall first',
  '没等到出炉，决定先离开': 'Bread not ready—decided to leave',
  不再等面包: 'Stopped waiting for bread',
  面包店缴纳销售税: 'Bakery paid sales tax',
  '阿图罗吃了面包，继续送件': 'Arturo ate bread and resumed deliveries',
  '比安卡收下花桥照片，付了稿费': 'Bianca accepted Flower Bridge photo and paid fee',
  稿费没着落: 'Commission fee fell through',
  明早先接零工: 'Take odd jobs tomorrow morning',
  '修好旧照片，玛尔塔领到工钱': 'Marta retouched photos and got paid',
  领过工钱仍买不起面包: 'Still cannot afford bread after wages',
  先回去攒钱: 'Head home and save up',
  没有接到修片工作: 'No retouching work available',
  明天再来: 'Try again tomorrow',
  '记得上次扑了空，先来见外公': 'Remembered missing him last time—checked in first',
  先让外公安心: 'Reassured Grandpa first',
  见过面再去买早餐: 'Checked in before buying breakfast',
  玛尔塔把早餐交给了外公: 'Marta delivered breakfast to Grandpa',
  外公空着肚子: 'Grandpa was hungry',
  在树下补上了早餐: 'Caught up under the plane tree',
  赶上了早饭: 'Made it in time for breakfast',
  '吉诺吃完面包，有力气走动了': 'Gino ate bread and recovered energy',
  两个人如约在花桥碰面: 'Marta and Leo met on Flower Bridge',
  花桥上没能碰面: 'Missed each other on Flower Bridge',
  等了很久: 'Waited a long time',
  先走一步: 'Moved on first',
  玛尔塔拍好约稿照片: 'Marta shot the commissioned photo',
  玛尔塔练习拍摄花桥: 'Marta practiced shooting Flower Bridge',
  吉诺买下外孙女拍的明信片: 'Gino bought Marta’s postcard',
  吉诺把外孙女的作品收进相册: 'Gino added Marta’s photo to his album',
  '吉诺站累了，离开约好的地方': 'Gino grew tired and left the meeting spot',
  去梧桐树下歇脚: 'Moved under the plane tree',
  '吉诺歇够了，准备回家': 'Gino rested enough and headed home',
  '面包店开门，两份热面包出炉': 'Bakery opened with 2 warm loaves',
  未开门: 'Closed',
  '在售 2 份': '2 loaves ready',
  营业中: 'Open',
  已收摊: 'Closed',
  '在石阶歇脚，莱奥缓过劲来': 'Leo rested on the steps and recovered',
  莱奥学会控制炉温: 'Leo mastered oven temperature',
  莱奥约玛尔塔去花桥看船: 'Leo invited Marta to watch boats on Flower Bridge',
  发出邀请: 'Sent invite',
  答应饭后见: 'Accepted—meet after breakfast',
  '婉拒，先照顾外公': 'Declined—prioritized Grandpa',
  '听到婉拒，莱奥不再追问': 'Leo respected the refusal',
  收工后独自去河边: 'Walk to the river alone after work',
  '心情低落，收工后回家': 'Disappointed—headed home after work',
  店主付给莱奥当班工钱: 'Gabriella paid Leo’s shift wage',
  '店里现金不足，今天没领到工钱': 'Bakery short on cash—no wage paid today',
  先回家: 'Head home',
  '站完一班，莱奥得歇一会儿': 'Leo finished his shift and felt tired',
  比安卡要收一张花桥近照: 'Bianca wants a fresh Flower Bridge photo',
  编辑的想法: 'Editor’s plan',
  待托人捎信: 'Looking for a messenger',
  比安卡托阿图罗给玛尔塔捎信: 'Bianca asked Arturo to message Marta',
  还不知道: 'Unaware',
  亲耳听到约稿: 'Heard commission in person',
  '阿图罗送信到花店，收到跑腿费': 'Arturo delivered mail to florist and earned postage',
  阿图罗当面转达花桥约稿: 'Arturo passed Bianca’s commission to Marta',
  '没听过这个说法，先不接单': 'Skeptical of the message—declined commission',
  去花桥自己练习: 'Practice at Flower Bridge solo',
  比安卡在广场卖出一批明信片: 'Bianca sold postcards at Bell Tower Square',
};

const REASON_PART_EN = {
  '余钱不足 8 元': 'less than $8 spare cash',
  '好感低于 48': 'affection below 48',
  上次让外公等久了: 'kept Grandpa waiting last time',
  '已到 09:12': 'past 09:12',
};

export function trText(str, lang) {
  if (lang !== 'en' || !str) return str;
  if (EXACT_EN[str]) return EXACT_EN[str];

  let m;
  if ((m = /^邮差捎来口信，比安卡出 (\d+) 元收一张花桥照。$/.exec(str)))
    return `Postman brought word: Bianca pays $${m[1]} for a Flower Bridge shot.`;
  if ((m = /^刚领了 (\d+) 元，够给外公买个面包了。$/.exec(str)))
    return `Just received $${m[1]} stipend—enough to buy Grandpa bread.`;
  if ((m = /^面包要 (\d+) 元，我得先挣一笔。$/.exec(str)))
    return `Bread costs $${m[1]}—need to earn wages first.`;
  if ((m = /^花了 (\d+) 元。拿好就去找外公。$/.exec(str)))
    return `Spent $${m[1]}. Heading to Grandpa with the loaf.`;
  if ((m = /^比安卡想收张花桥照，稿费 (\d+) 元！$/.exec(str)))
    return `Bianca wants a Flower Bridge photo—pays $${m[1]}!`;
  if ((m = /^(.+)领到早市补贴$/.exec(str)))
    return `${NAME_EN[m[1]] ?? m[1]} received morning stipend`;
  if ((m = /^(.+)买下热面包$/.exec(str)))
    return `${NAME_EN[m[1]] ?? m[1]} bought warm bread`;
  if ((m = /^(.+)没买成面包$/.exec(str)))
    return `${NAME_EN[m[1]] ?? m[1]} could not buy bread`;
  if ((m = /^只有 (\d+) 元，面包要 (\d+) 元$/.exec(str)))
    return `Only $${m[1]} on hand; bread costs $${m[2]}`;
  if ((m = /^面包店收摊，今日卖出 (\d+) 份$/.exec(str)))
    return `Bakery closed (${m[1]} sold today)`;
  if ((m = /^原打算(.+)$/.exec(str)))
    return `Planned: ${trText(m[1], 'en')}`;
  if ((m = /^(.+) (\d+) 元$/.exec(str)) && NAME_EN[m[1]])
    return `${NAME_EN[m[1]]} $${m[2]}`;
  if ((m = /^(.+) (\d+) 元 · (.+) \+(\d+)$/.exec(str)))
    return `${NAME_EN[m[1]] ?? m[1]} $${m[2]} · ${NAME_EN[m[3]] ?? m[3]} +$${m[4]}`;
  if ((m = /^体力 (\d+)$/.exec(str))) return `Energy ${m[1]}`;
  if ((m = /^余额 (\d+) 元 · 镇库 −(\d+)$/.exec(str)))
    return `Cash $${m[1]} · Treasury -$${m[2]}`;
  if ((m = /^余额 (\d+) 元$/.exec(str))) return `Cash $${m[1]}`;
  if ((m = /^余额 (\d+)$/.exec(str))) return `Cash $${m[1]}`;
  if ((m = /^亲密度 (\d+) · 责任感 (\d+)$/.exec(str)))
    return `Bond ${m[1]} · Duty ${m[2]}`;
  if ((m = /^税率 (\d+)%$/.exec(str))) return `Tax rate ${m[1]}%`;
  if ((m = /^镇库 \+(\d+) 元$/.exec(str))) return `Treasury +$${m[1]}`;
  if ((m = /^莱奥的好感 (\d+)$/.exec(str))) return `Leo’s affection ${m[1]}`;
  if ((m = /^作品 (\d+)$/.exec(str))) return `Photos ${m[1]}`;
  if ((m = /^收藏 (\d+) 张$/.exec(str))) return `Album ${m[1]}`;
  if ((m = /^烘焙 (\d+) · 可独立当班$/.exec(str))) return `Baking lv ${m[1]} · Solo ready`;
  if ((m = /^烘焙 (\d+) · 继续跟班$/.exec(str))) return `Baking lv ${m[1]} · Apprentice`;
  if ((m = /^烘焙 (\d+)$/.exec(str))) return `Baking lv ${m[1]}`;
  if ((m = /^对邮差的信任 (\d+)$/.exec(str))) return `Trust in postman ${m[1]}`;
  if ((m = /^信任 (\d+)$/.exec(str))) return `Trust ${m[1]}`;
  if ((m = /^余钱 (\d+) 元 · 好感 (\d+)。(.+)。$/.exec(str))) {
    const [, cash, aff, tail] = m;
    if (tail === '钱和好感都够，时间也来得及')
      return `Spare cash $${cash} · Affection ${aff}. Enough cash, affection, and time.`;
    const parts = tail.split('，').map((p) => REASON_PART_EN[p] ?? p);
    return `Spare cash $${cash} · Affection ${aff}. Declined: ${parts.join(', ')}.`;
  }

  return str;
}

export function trSystem(sys, lang) {
  return lang === 'en' ? (SYSTEM_EN[sys] ?? sys) : sys;
}

export function trPlace(placeId, zhLabel, lang) {
  return lang === 'en' ? (PLACE_EN[placeId] ?? zhLabel) : zhLabel;
}

export function trPerson(id, p, lang) {
  if (lang !== 'en') return [p.name, p.role, p.goal];
  const [name, defaultRole, goal] = ROSTER_EN[id] ?? [p.name, p.role, p.goal];
  return [name, ROLE_EN[p.role] ?? defaultRole, goal];
}

export function trField(key, row, lang) {
  if (lang !== 'en') return { label: row[0], sys: row[1], unit: row[5], hint: row[6] };
  const [label, sys, unit, hint] = FIELD_EN[key];
  return { label, sys, unit, hint };
}
