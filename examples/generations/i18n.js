// Bilingual localization (English / Chinese) for the Multi-Generation Town Simulator.

export function resolveLang(search = typeof location !== 'undefined' ? location.search : '') {
  const param = new URLSearchParams(search).get('lang')?.toLowerCase() ?? '';
  if (param.startsWith('zh')) return 'zh';
  if (param.startsWith('en')) return 'en';
  return 'en';
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAYS_ZH = '一二三四五六日';

export const PRIORITIES_EN = {
  habit: 'Follow past habits',
  study: 'Focus on study & career',
  friend: 'Prioritize family & friends',
  money: 'Work & save money',
  fun: 'Hobbies & health',
  custom: 'Custom priorities',
};

export const FIELDS_EN = {
  energy: 'Energy',
  health: 'Health',
  money: 'Savings',
  study: 'Study',
  work: 'Career',
  friend: 'Friends',
  family: 'Family',
  love: 'Romance',
  care: 'Parenting',
  fun: 'Hobbies',
};

export const EXACT_EN = {
  // Stages & roles
  一生回望: 'Life Retrospect',
  童年: 'Childhood',
  中学: 'High School',
  大学: 'University',
  晚年: 'Later Years',
  中年: 'Midlife',
  成家: 'Family Life',
  初入社会: 'Early Career',
  往事: 'Memories',
  小学生: 'Primary Student',
  中学生: 'High Schooler',
  大学一年级: 'Freshman',
  大学二年级: 'Sophomore',
  大学三年级: 'Junior',
  大学四年级: 'Senior',
  大学补修: 'Extended Study',
  退休生活: 'Retired',
  小店店主: 'Shop Owner',
  自由接活: 'Freelancer',
  项目主管: 'Project Lead',
  设计师: 'Designer',
  面包师: 'Baker',

  // Next stage labels
  上中学: 'Start High School (Age 12)',
  毕业选路: 'Graduation Crossroads (Age 18)',
  毕业审核: 'Degree Review',
  三十岁: 'Turn 30',
  四十岁: 'Turn 40',
  退休选择: 'Retirement Decision (Age 60)',
  退休宴: 'Retirement Banquet (Age 65)',
  生命终点: 'End of Lifetime (60+ yrs)',

  // Action reasons
  已完成: 'Done',
  已错过: 'Missed',
  时间不足: 'Too late',
  精力不足: 'Low energy',

  // Locations
  家: 'Home',
  考场: 'Exam Hall',
  '教学楼 A203': 'Hall A203',
  '教学楼 B102': 'Hall B102',
  学校: 'School',
  图书馆: 'Library',
  书桌: 'Desk',
  操场: 'Field',
  河畔小店: 'Riverside Shop',
  工作室: 'Studio',
  工坊: 'Workshop',
  公司: 'Office',
  设计所: 'Design Firm',
  文化馆: 'Community Center',
  校门口: 'School Gate',
  河畔餐厅: 'Riverside Bistro',
  花桥边: 'Flower Bridge',
  花桥: 'Flower Bridge',
  老家: 'Parents’ Home',
  办公室: 'Faculty Office',
  教务处: 'Registrar',
  咖啡馆: 'Café',
  医院: 'Clinic',
  河边: 'Riverbank',
  茶馆: 'Teahouse',
  河岸: 'Canal Bank',

  // Action titles
  参加期末考试: 'Take Final Exam',
  语文课: 'Literature Class',
  自然课: 'Nature Science',
  美术课: 'Art Class',
  数学课: 'Math Class',
  体育课: 'PE Class',
  高等数学: 'Calculus',
  微观经济学: 'Microeconomics',
  设计基础: 'Design Foundations',
  统计学: 'Statistics',
  市场营销: 'Marketing',
  物理实验: 'Physics Lab',
  英语课: 'English Class',
  几何课: 'Geometry',
  写作课: 'Writing Seminar',
  化学课: 'Chemistry',
  市场营销案例课: 'Marketing Case Study',
  写完今天的作业: 'Finish Homework',
  整理错题本: 'Review Study Notes',
  校报采风: 'School Paper Reporting',
  参加社团: 'Join Club Activity',
  开门营业: 'Open Shop for Business',
  带团队做项目: 'Lead Team Project',
  准时上班: 'Work Regular Shift',
  投简历去面试: 'Interview for Jobs',
  争取项目负责人: 'Pitch for Team Lead',
  阿禾推荐的实习: 'Internship via Ahe',
  教邻居画画: 'Teach Neighbors Painting',
  去接孩子: 'Pick Up Child',
  林夏约你吃晚饭: 'Dinner with Lin Xia',
  阿禾约你去散步: 'Canal Walk with Ahe',
  阿禾约你打球: 'Play Ball with Ahe',
  回家吃饭: 'Family Dinner at Home',
  补做数据分析: 'Finish Data Analysis Solo',
  整理小组数据: 'Prepare Group Data',
  定稿并交论文: 'Finalize & Submit Paper',
  写论文初稿: 'Draft Term Paper',
  找老师申请延期: 'Request Deadline Extension',
  找老师补课: 'Attend Makeup Class',
  参加补考: 'Take Makeup Exam',
  复习功课: 'Study & Review',
  咖啡馆双薪替班: 'Double-Pay Café Shift',
  去咖啡馆兼职: 'Part-Time Café Shift',
  去门诊看病: 'Visit Medical Clinic',
  暴雨中帮阿禾搬家: 'Help Ahe Move in Storm',
  给小镇拍宣传照: 'Town Promo Photoshoot',
  给林夏留段语音: 'Send Voice Note to Lin Xia',
  给宝宝洗澡哄睡: 'Care for Baby',
  陪孩子读书: 'Read with Child',
  和孩子视频: 'Video Call Child',
  帮爸妈做家务: 'Help Parents with Chores',
  给妈妈打电话: 'Call Mom',
  给爸爸打电话: 'Call Dad',
  带点心去找阿禾和好: 'Bring Snacks & Reconcile with Ahe',
  约阿禾喝茶: 'Have Tea with Ahe',
  在花桥办小画展: 'Host Mini Art Show on Bridge',
  沿河写生: 'Sketch by the Canal',
  回家歇一会儿: 'Rest at Home',

  // Action hints
  '平时分至少 45，缺勤少于 8 次。缺考可补考。': 'Needs Study ≥ 45 and < 8 absences. Makeup exam available.',
  缺席会记入考勤: 'Skipping adds an absence.',
  '带着案例去讨论，能加平时分': 'Case discussion boosts coursework score.',
  '和阿禾分工，完成一半合作进度': 'Split work with Ahe (half of group progress).',
  放到明天会扣平时分: 'Leaving it undone deducts study points.',
  客源随事业变化: 'Shop revenue scales with career skill.',
  旷工会影响工资和去留: 'Missing shifts hurts pay and job security.',
  '事业达到 40 可入职': 'Reach Career 40 to land a full-time role.',
  '事业达到 75 可升职加薪': 'Reach Career 75 for promotion and raise.',
  '假期跟项目，毕业后能更快独当一面': 'Holiday project speeds up post-grad career.',
  迟到会让孩子失望: 'Being late disappoints your child.',
  '“今晚留给我们俩，好吗？”': '“Save tonight just for us?”',
  '“老地方等你！”': '“See you at the usual spot!”',
  '妈妈又做了你最爱吃的菜。': 'Mom cooked your favorite dish.',
  '爸爸在等你。': 'Dad is waiting for you.',
  '没参加分工，只能独自做完整份分析。': 'Missed planning—must finish the full analysis solo.',
  '把数据发给阿禾，完成合作。': 'Send data to Ahe to finish group work.',
  '扣 3 分，延到周六深夜': 'Costs 3 Study; extends deadline to Saturday night.',
  抵消两次缺勤: 'Clears 2 absences.',
  '平时分达到 50 就能补回本学期': 'Reach Study 50 to pass the makeup exam.',
  '“今晚缺人，你能来吗？”': '“Short-staffed tonight—can you cover?”',
  当日结清: 'Paid the same day.',
  休养期提前结束: 'Clears recovery time immediately.',
  '阿禾发来定位，搬家车陷在泥里了。': 'Ahe sent a pin—the moving van is stuck in mud.',
  '摄影师临时请假，今天有人能顶上吗？': 'Photographer called in sick—can you cover today?',

  // Story choices & outcomes
  换上新校服: 'New School Uniform',
  '同桌要去竞赛班，阿禾却想和你办一份手写校报。周三下午只能去一个地方。':
    'Your deskmate is joining Olympiad prep, while Ahe wants to start a handwritten school paper.',
  和同桌准备竞赛: 'Join Olympiad Prep',
  跟阿禾一起办报: 'Start School Paper with Ahe',
  毕业后的第一站: 'First Step After High School',
  '录取通知书到了。面包房也留着一个学徒的位置。':
    'Your university offer arrived—and the bakery also saved an apprentice spot.',
  去大学报到: 'Enroll in University',
  留在镇上当学徒: 'Stay as Bakery Apprentice',
  先靠零工生活: 'Start Freelancing',
  没能和同学一起毕业: 'Short on Credits',
  '延毕一年，先补一门': 'Stay an extra year to finish',
  '肄业，到工坊上班': 'Leave school and join the workshop',
  毕业照拍完了: 'Graduation Day Crossroads',
  '设计所给了你一份合同，河边也有一间小铺正在转租。':
    'A design firm offered you a contract, while a riverside shop is up for lease.',
  去设计所上班: 'Join Design Firm',
  '拿出 ¥2500 开店': 'Invest ¥2,500 to Open Shop',
  做自由职业者: 'Work Freelance',
  电影散场后: 'After the Late Movie',
  '林夏没去赶末班车。走到第二座桥时，才问你愿不愿意牵手。':
    'Lin Xia skipped the last bus. On the second bridge, they asked to hold your hand.',
  牵住林夏的手: 'Hold Lin Xia’s Hand',
  说好继续做朋友: 'Stay Good Friends',
  隔着八小时时差: 'Eight Time Zones Apart',
  '林夏拿到了交换名额，明年才回来。': 'Lin Xia won an exchange program abroad for a year.',
  '花 ¥500 去探望': 'Spend ¥500 to Visit',
  '留在镇上，约好每周通话': 'Stay in town & call weekly',
  '在车站告别，结束恋爱': 'Part ways at the station',
  两把钥匙: 'Two Keys',
  '租约到期了，林夏在看一套有露台的房子。': 'The lease is up, and Lin Xia found a flat with a terrace.',
  '登记结婚，一起搬家': 'Get Married & Move In Together',
  '继续恋爱，不结婚': 'Keep Dating Without Marriage',
  '分开生活，各自重新开始': 'Part Ways & Start Fresh',
  露台旁的小房间: 'The Spare Room by the Terrace',
  '一起养育一个孩子，还是把房间留给彼此的爱好？':
    'Raise a child together, or turn the spare room into a studio?',
  '迎接孩子，添置用品 ¥1200': 'Welcome a Child (¥1,200)',
  把小房间改成画室: 'Turn It Into an Art Studio',
  餐桌上的两只冷碗: 'Two Cold Bowls at Dinner',
  '林夏说，已经记不清上次一起吃饭是哪天了。':
    'Lin Xia can barely remember the last evening you shared dinner.',
  '减少工作，试着修复关系': 'Cut back on work & mend the bond',
  '离婚，各自生活': 'Divorce & go separate ways',
  结束这段关系: 'End the relationship',
  部门解散了: 'Department Restructured',
  '新团队愿意从头带你。也可以离开公司，自己找客户。':
    'A new team will retrain you—or you can go independent.',
  '转岗，从新人重新做起': 'Transfer & start fresh',
  '离职，靠零工过渡': 'Leave & freelance',
  空出来的临街铺面: 'Vacant Corner Storefront',
  '街角的铺子空了。你可以接手，也可以继续眼下的工作。':
    'The corner shop is available. Take it over, or stay the course at work.',
  '投入 ¥3000，自己开店': 'Invest ¥3,000 to Open Shop',
  留下来争取升职: 'Stay & Aim for Promotion',
  四十岁的入学信: 'Admission Letter at Forty',
  '夜校接受你的申请，脱产读完需要四年。':
    'The university accepted your mature-student application (4 years full-time).',
  '放下工作，重回大学': 'Pause career & return to university',
  继续现在的生活: 'Keep your current path',
  妈妈打来三通电话: 'Three Missed Calls from Mom',
  '爸爸在医院等检查，你正要去做一场重要汇报。':
    'Dad is waiting for hospital tests right before your big presentation.',
  请假去陪爸爸: 'Take leave & stay with Dad',
  '请阿禾帮忙，先做汇报': 'Ask Ahe to help & finish the pitch',
  爸爸的最后一程: 'Dad’s Final Journey',
  '电话那头，妈妈说爸爸快撑不住了。': 'Mom called—Dad doesn’t have much time left.',
  赶最后一班车回家告别: 'Catch the last bus home to say goodbye',
  在电话里陪他到最后: 'Stay with him on the phone',
  体检报告: 'Checkup Results',
  '医生建议住院观察，手头的工作还差最后一周。':
    'The doctor recommends hospital rest, with one week left on a deadline.',
  '住院休养 ¥600': 'Rest in Hospital (¥600)',
  先忙完这一周: 'Push through the final week',
  '最后一次打卡？': 'One Last Clock-In?',
  '每天早上醒来，你想把时间留在哪里？': 'How do you want to spend your mornings from here on?',
  '退休，领养老金': 'Retire & draw pension',
  再干五年: 'Work five more years',
  老同事的退休宴: 'Retirement Banquet',
  '大家为你留了靠窗的位置。': 'Old colleagues saved you the window seat.',
  '退休，接过纪念册': 'Retire & accept the keepsake album',
  继续做喜欢的工作: 'Keep working on what you love',
  最后一段语音: 'The Last Voice Message',
  '妈妈走了。旧手机里，那句「今晚回家吃饭吗」还在。':
    'Mom passed away. Her old voice note—“Coming home for dinner?”—is still saved.',
  回家整理妈妈的相册: 'Go home & organize Mom’s photo album',
  把语音留在身边: 'Keep the voice message close',
  写给后来的人: 'For Those Who Follow',
  '想把积蓄和这些年攒下的照片交给谁？': 'Who should inherit your savings and lifelong photo album?',
  留给孩子: 'Leave to your child',
  留给林夏: 'Leave to Lin Xia',
  留给阿禾: 'Leave to Ahe',
  捐给镇上的图书馆: 'Donate to the Town Library',

  // Common diary & book records
  '妈妈把我出生那天戴的小手环，夹进了家庭相册。': 'Mom tucked my hospital bracelet from birth into the family album.',
  '第一天搬进宿舍，阿禾帮我铺好了床。': 'Moved into the dorm on Day 1; Ahe helped make the bed.',
  '大二开学，阿禾在图书馆给我留了座。': 'Sophomore year began; Ahe saved me a seat at the library.',
  '开学了，和阿禾约好放学一起走。': 'School started; promised to walk home with Ahe.',
  '拿到毕业证，阿禾在礼堂外等我合影。': 'Received your diploma—Ahe waited outside for a graduation photo.',
  '通过了期末考试。': 'Passed final exams.',
  '没通过期末考试。复习到 50 分后还能补考。': 'Failed final exams. Study to 50 to pass the makeup.',
  '接连缺勤，丢了工作。可以重新面试或去接零工。': 'Lost your job after repeated absences. Re-interview or freelance.',
  '补考通过，终于能放下书包。': 'Passed the makeup exam!',
  '补考没过，复习到 50 分再试。': 'Failed makeup exam—reach Study 50 and retry.',
  '第一次带团队，工资也涨了。': 'Promoted to Project Lead with a raise!',
  '工坊打电话来了，明早九点上班。': 'Got hired at the workshop—first shift tomorrow at 09:00.',
  '妈妈说「今晚回家吃饭吗？」': 'Mom asked: “Coming home for dinner tonight?”',
  '爸爸说「别忘了带伞。」': 'Dad reminded you: “Don’t forget an umbrella.”',
  '终于攒够办画展的作品，周六可以在桥边展出了。': 'Collected enough pieces to host a Saturday bridge art show!',
  '上午没去上课，记了一次缺勤。': 'Skipped morning class (+1 absence).',
  '落下了案例课，扣掉 3 分。': 'Missed case study seminar (-3 Study).',
  '作业没交，明天要更努力了。': 'Missed homework (-2 Study).',
  '错过分工，阿禾把数据分析留给了你。': 'Missed group kickoff; Ahe left the data analysis to you.',
  '论文逾期，扣掉 12 分。': 'Term paper overdue (-12 Study).',
  '阿禾熬夜补完数据，下次不想再约你了。': 'Ahe pulled an all-nighter to cover your part (-16 Friend).',
  '按时交齐了！阿禾想下次继续组队。': 'Submitted everything on time! Ahe wants to team up again.',
  '今天没能到岗。': 'Missed today’s work shift (-9 Career).',
  '孩子在门卫室等到天黑。': 'Your child waited at the gate until dusk (-4 Parenting).',
  '林夏取消了餐厅订位。': 'Lin Xia canceled the dinner reservation (-3 Romance).',
  '熬夜让身体吃不消。': 'Staying up late took a toll on your health.',
  '欠款在身，睡得不好。可以接零工或卖画补贴家用。': 'In debt and losing sleep. Take shifts or sell art to recover.',
  '一觉醒来发烧了，今天精力有限。': 'Woke up with a fever—energy is low today.',
  '阿禾来信「我们分完工了，周五前把数据分析给我吧。」': 'Note from Ahe: “We split the tasks—send the data analysis by Friday.”',
  '阿禾来信「周五前把数据分析发给我吧。」': 'Note from Ahe: “Send me the data analysis before Friday.”',
  '孩子离家读书，给你留了长长一封信。': 'Your child left for college and wrote you a heartfelt letter.',
  '孩子自己搬走了，没告诉我新地址。': 'Your child moved out without leaving a forwarding address.',
  '孩子把这些年一起读过的书放回了老书架。': 'Your child returned the books you read together to the old shelf.',
  '孩子收到消息才匆匆赶回镇上。': 'Your child hurried back to town upon hearing the news.',
  '林夏把露台的另一把椅子留在了原地。': 'Lin Xia left the second chair on the terrace untouched.',
  '阿禾带来一张旧照片，背后写着「老地方等你」。': 'Ahe brought an old photo inscribed: “See you at the usual spot.”',
  '本学期未通过 · 新学期前可补考，平时分需达到 50': 'Term failed · Makeup exam open before next term (needs Study 50)',
  '正在欠款 · 每次月结仍未还清会损失 3 点健康': 'In debt · Unpaid balance costs 3 Health each month',
};

const HEIR_EN = {
  小镇图书馆: 'the Town Library',
  双桥镇图书馆: 'the Town Library',
  孩子: 'your child',
  伴侣: 'Lin Xia',
  阿禾: 'Ahe',
};

const PROJECT_EN = {
  河岸客流调查: 'Canal Footfall Survey',
  旧城改造提案: 'Old Town Renewal Proposal',
  小店定价分析: 'Local Shop Pricing Analysis',
  社区交通调研: 'Neighborhood Transit Study',
};

export function fmtDate(d, lang) {
  if (lang !== 'en') return `${d.y}年${d.m}月${d.n}日`;
  return `${MONTHS_EN[d.m - 1]} ${d.n}, ${d.y}`;
}

export function fmtHeading(d, lang) {
  if (lang !== 'en') return `${d.m}月${d.n}日`;
  return `${MONTHS_EN[d.m - 1]} ${d.n}`;
}

export function fmtSubdate(d, lang) {
  if (lang !== 'en') return `${d.y} 年　星期${DAYS_ZH[d.wd]}`;
  return `${DAYS_EN[d.wd]}, ${d.y}`;
}

export function trText(str, lang) {
  if (lang !== 'en' || !str) return str;
  if (EXACT_EN[str]) return EXACT_EN[str];

  let m;
  if ((m = /^小组分工 · (.+)$/.exec(str))) return `Group Kickoff · ${PROJECT_EN[m[1]] ?? m[1]}`;
  if ((m = /^进度 (\d+)\/2，交稿才算完成$/.exec(str))) return `Progress ${m[1]}/2 — submit to complete`;
  if ((m = /^修满了 (\d+) \/ 8 学期。可以留校补修，也可以带着作品集去面试。$/.exec(str)))
    return `Completed ${m[1]}/8 terms. Stay an extra year, or enter the job market with your portfolio.`;
  if ((m = /^全勤，复习了 (\d+) 次。拿到学期奖学金 ¥1200。$/.exec(str)))
    return `Perfect attendance with ${m[1]} study sessions—awarded ¥1,200 scholarship!`;
  if ((m = /^月结 · 收入 ¥(\d+)，生活开销 ¥(\d+)。$/.exec(str)))
    return `Monthly ledger · Income ¥${m[1]}, Living costs ¥${m[2]}.`;
  if ((m = /^今天满 (\d+) 岁。(.+)$/.exec(str))) {
    const tail =
      m[2] === '阿禾照旧在花桥等我吹蜡烛。'
        ? 'Ahe waited on Flower Bridge with a birthday candle as always.'
        : 'Ahe didn’t call like in the old days.';
    return `Turned ${m[1]} today. ${tail}`;
  }
  if ((m = /^在小镇走完了 (\d+) 年。(.+)接过了相册。(.+)$/.exec(str))) {
    const heir = HEIR_EN[m[2]] ?? m[2];
    const tailM = /^留下了 ¥(\d+)。$/.exec(m[3]);
    const tail = tailM ? `Left ¥${tailM[1]} behind.` : 'The last page holds a photo of Flower Bridge.';
    return `Lived ${m[1]} years in FreeBlock Town. ${heir[0].toUpperCase() + heir.slice(1)} inherited the album. ${tail}`;
  }
  if ((m = /^第 (\d+) 代接过了相册(?:与 ¥(\d+) 家产)?，在小镇开始新的人生。$/.exec(str))) {
    return `Generation ${m[1]} inherited the album${m[2] ? ` and ¥${m[2]} savings` : ''} to begin a new chapter.`;
  }
  if ((m = /^距期末 (\d+) 天 · (.+)$/.exec(str))) {
    const sub = /^已修 (\d+) \/ 8 学期$/.exec(m[2])
      ? `${m[2].match(/\d+/)[0]}/8 terms passed`
      : `Study ${m[2].match(/\d+/)[0]}`;
    return `${m[1]}d to finals · ${sub}`;
  }
  if ((m = /^(.+) · 周([一二三四五六日]) 23:59 截止 · 合作 (\d+)\/2，论文 (\d+)\/2$/.exec(str))) {
    const dayName = DAYS_EN[DAYS_ZH.indexOf(m[2])] ?? m[2];
    return `${PROJECT_EN[m[1]] ?? m[1]} · Due ${dayName} 23:59 · Group ${m[3]}/2, Paper ${m[4]}/2`;
  }
  if ((m = /^奖学金 ¥1200 · 期末需全勤、90 分、复习 (\d+)\/12 次$/.exec(str)))
    return `Scholarship ¥1,200 · Needs 0 absences, Study 90, Review ${m[1]}/12`;
  if ((m = /^本学期缺勤 (\d+) 次 · 满 8 次须补课才能及格$/.exec(str)))
    return `${m[1]} absences this term · 8+ requires makeup classes`;
  if ((m = /^每月 1 日结算食宿及收入 · (.+)$/.exec(str))) {
    const tail =
      m[1] === '当日结算营业额'
        ? 'Shop revenue settles daily'
        : m[1] === '按次结算'
          ? 'Paid per gig'
          : '¥160/shift (¥185 as Lead), paid on the 1st';
    return `Monthly bills on the 1st · ${tail}`;
  }
  if ((m = /^本月到账工资 ¥(\d+)$/.exec(str))) return `Salary received this month: ¥${m[1]}`;
  if ((m = /^身体不适 · 还需休养 (\d+) 天，去门诊可提前恢复$/.exec(str)))
    return `Under the weather · ${m[1]}d rest needed (or visit clinic)`;
  if (str.includes(' · ')) {
    const parts = str.split(' · ');
    return parts.map((p) => trText(p, 'en')).join(' · ');
  }
  return str;
}

export const UI = {
  zh: {
    docTitle: '多代小镇模拟器 · FreeBlock',
    brandSub: '多代小镇',
    newLife: '新人生',
    fastForward: '快进时间 ▸▸',
    langBtn: 'EN',
    langTitle: 'Switch to English',
    close: '关闭',
    brokenSave: '原存档无法读取，暂不覆盖。开始新人生可重新保存。',
    saveFail: '保存失败，关闭页面会丢失进度。',
    lastDay: '这一生的最后一天',
    pendingStatus: '有件事，等你决定',
    morning: '早上好',
    afternoon: '下午好',
    evening: '晚上好',
    ageUnit: (n) => `${n} 岁`,
    genBadge: (g) => `第 ${g} 代`,
    tabToday: '今天',
    tabEnd: '终章',
    tabPeople: '家谱与身边人',
    tabBook: '回忆簿',
    majorEvents: '一生中的大事',
    recentDiary: '最近的日常',
    peopleTitle: '身边的人',
    lineageTitle: '家族传承',
    lineageRow: (r) => `第 ${r.generation} 代 · 享年 ${r.age} 岁（${r.diedYear} 年）· ${r.role} · 继承人：${r.heir}`,
    lifeSummaryTag: 'FreeBlock 小镇 · 一生回望',
    livedYears: (n) => `在这里，度过了 ${n} 年`,
    browseLife: '翻一翻这一生',
    nextGenBtn: (g) => `开启第 ${g + 1} 代接班 ›`,
    anotherLife: '重开第 1 代人生',
    sleepBtn: '睡到明早',
    dontForget: '别忘了',
    freeDayNote: '今天可以留给自己。',
    recentHeading: '最近发生',
    footerSaved: '自动保存于本机',
    footerUnsaved: '本次暂未保存',
    footerBrand: 'FreeBlock 多代小镇模拟',
    todayPlan: '今天的安排',
    todoCount: (n) => `${n} 项待办`,
    noTimed: '今天没人催你。去河边坐坐，或者睡个懒觉。',
    tasksHeading: '抽空处理',
    freeHeading: '自由时间',
    hoursUnit: (h) => `${h} 小时`,
    emptyLog: '这一天才刚刚开始。',
    reportTag: '快进回顾',
    daysPassed: (n) => `过去了 ${n.toLocaleString()} 天`,
    noDelta: '各项数值未变',
    quietDays: '这段日子过得很平静。',
    viewFullBook: '查看完整回忆',
    takeToday: '亲自过今天',
    resumeSkip: '继续快进 ›',
    turningPoint: '人生转折',
    decisionHint: '选择后停在这一天，由你决定是否继续快进。',
    closeness: (v) => `亲近 ${v}`,
    friendName: '阿禾',
    friendClose: '从小一起长大的朋友',
    friendFar: '最近疏远了，去喝杯茶吧',
    momName: '妈妈',
    momAlive: (a) => `今年 ${a} 岁 · 喜欢等你回家吃饭`,
    momGone: '已离世 · 「今晚回家吃饭吗？」',
    dadName: '爸爸',
    dadAlive: (a) => `今年 ${a} 岁 · 每周日回家吃饭`,
    dadGone: '已离世 · 相册里留着他年轻时的笑脸',
    partnerName: '林夏',
    partnerMarried: '爱人',
    partnerDating: '恋人',
    partnerSplit: '各自生活',
    childName: '孩子',
    waitUntil: (t) => `从现在等到 ${t}，这段时间也会过去。`,
    willMiss: (s) => `会错过 ${s}`,
    confirmAct: '就这么安排',
    skipTitle: '快进时间（可达 60 年+）',
    waitNextToday: '只等到今天下一项安排',
    targetLabel: '去往',
    targetNext: '下一个有安排的早晨',
    targetWeek: '下周一',
    targetYear: '一年后',
    targetTerm: '本学期期末考后',
    targetAge: '指定年龄',
    targetEnd: '生命终点',
    ageLabel: '哪一年生日',
    planLabel: '这段时间怎么过',
    customLabel: '优先安排哪些事？',
    customNeedOne: '至少选择一项',
    stopLabel: '遇到人生大事，停下来让我选',
    autoHint: '自动选择会优先升学、就业、照顾家人和退休，默认不主动恋爱、结婚或生育。',
    skipWarn: '从今天剩余的时间开始自动生活。缺勤、开销和关系照常结算。时间只能向前走。',
    startSkip: '开始快进',
    newLifeTitle: '新的人生',
    newLifeDesc: '选择起点后会替换本机这一局的进度。每年 9 月 14 日长一岁。',
    start6: '6 岁 · 第一次上学',
    start18: '18 岁 · 大学报到',
    start19: '19 岁 · 大二开学',
    arrivedAt: (t) => `到了 ${t} 的时间`,
    sleepTitle: '睡到明早',
    sleepSkip: (s) => `今天不再处理 ${s}。`,
    sleepDone: '今天就到这里吧。',
    sleepNote: '已错过的约定和到期事项会照常结算。',
  },
  en: {
    docTitle: 'Multi-Generation Town Simulator · FreeBlock',
    brandSub: 'Generations',
    newLife: 'New Life',
    fastForward: 'Fast-Forward ▸▸',
    langBtn: '中文',
    langTitle: '切换到中文',
    close: 'Close',
    brokenSave: 'Saved data could not be read; not overwriting. Start a new life to save again.',
    saveFail: 'Browser storage unavailable; progress will not persist.',
    lastDay: 'Final day of this lifetime',
    pendingStatus: 'A turning point awaits',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    ageUnit: (n) => `Age ${n}`,
    genBadge: (g) => `Gen ${g}`,
    tabToday: 'Today',
    tabEnd: 'Epilogue',
    tabPeople: 'Lineage & Kin',
    tabBook: 'Memoir',
    majorEvents: 'Life Milestones',
    recentDiary: 'Recent Days',
    peopleTitle: 'People in Your Life',
    lineageTitle: 'Family Lineage',
    lineageRow: (r) => `Gen ${r.generation} · Lived to ${r.age} (${r.diedYear}) · ${trText(r.role, 'en')} · Heir: ${HEIR_EN[r.heir] ?? r.heir}`,
    lifeSummaryTag: 'FreeBlock Town · Life Retrospect',
    livedYears: (n) => `Lived ${n} years in town`,
    browseLife: 'Read Full Memoir',
    nextGenBtn: (g) => `Continue as Generation ${g + 1} ›`,
    anotherLife: 'Start Fresh (Gen 1)',
    sleepBtn: 'Sleep Until Morning',
    dontForget: 'Reminders',
    freeDayNote: 'No deadlines today—the day is yours.',
    recentHeading: 'Recent Log',
    footerSaved: 'Auto-saved locally',
    footerUnsaved: 'Not saved',
    footerBrand: 'FreeBlock Multi-Generation Town',
    todayPlan: 'Today’s Schedule',
    todoCount: (n) => `${n} scheduled`,
    noTimed: 'Nobody is rushing you today. Stroll by the river or rest.',
    tasksHeading: 'Tasks',
    freeHeading: 'Free Time',
    hoursUnit: (h) => `${h}h`,
    emptyLog: 'The day has just begun.',
    reportTag: 'Fast-Forward Summary',
    daysPassed: (n) => `${n.toLocaleString()} days passed`,
    noDelta: 'No stat changes',
    quietDays: 'Those days passed quietly.',
    viewFullBook: 'Open Full Memoir',
    takeToday: 'Play Today Manually',
    resumeSkip: 'Keep Fast-Forwarding ›',
    turningPoint: 'Life Crossroads',
    decisionHint: 'Time pauses here so you decide whether to play manually or keep fast-forwarding.',
    closeness: (v) => `Bond ${v}`,
    friendName: 'Ahe',
    friendClose: 'Childhood friend from town',
    friendFar: 'Drifted apart lately—grab tea together',
    momName: 'Mom',
    momAlive: (a) => `Age ${a} · Loves cooking dinner when you visit`,
    momGone: 'Passed away · “Coming home for dinner?”',
    dadName: 'Dad',
    dadAlive: (a) => `Age ${a} · Sunday family dinners`,
    dadGone: 'Passed away · His young smile remains in the album',
    partnerName: 'Lin Xia',
    partnerMarried: 'Spouse',
    partnerDating: 'Partner',
    partnerSplit: 'Living separate lives',
    childName: 'Child',
    waitUntil: (t) => `Waiting until ${t} also advances the clock.`,
    willMiss: (s) => `Will miss: ${s}`,
    confirmAct: 'Schedule This',
    skipTitle: 'Fast-Forward (Up to 60+ Years)',
    waitNextToday: 'Wait until next appointment today',
    targetLabel: 'Jump to',
    targetNext: 'Next scheduled morning',
    targetWeek: 'Next Monday',
    targetYear: 'One year later',
    targetTerm: 'After finals',
    targetAge: 'Specific age',
    targetEnd: 'End of lifetime (60+ yrs)',
    ageLabel: 'Target birthday age',
    planLabel: 'Autonomous routine',
    customLabel: 'Prioritize which activities?',
    customNeedOne: 'Pick at least one priority',
    stopLabel: 'Pause at major life crossroads',
    autoHint: 'Auto-decisions prioritize education, work, family, and retirement without auto-committing to marriage or children.',
    skipWarn: 'Autonomous rules run from now forward. Absences, bills, and relationships still settle.',
    startSkip: 'Start Fast-Forward',
    newLifeTitle: 'Start a New Life',
    newLifeDesc: 'Choosing a starting age replaces your local save. Birthdays fall on September 14.',
    start6: 'Age 6 · First Day of School',
    start18: 'Age 18 · University Freshman',
    start19: 'Age 19 · Sophomore Year',
    arrivedAt: (t) => `Time for: ${t}`,
    sleepTitle: 'Sleep Until Tomorrow',
    sleepSkip: (s) => `Skipping remaining items today: ${s}.`,
    sleepDone: 'Call it a day.',
    sleepNote: 'Missed appointments and due dates will still settle overnight.',
  },
};
