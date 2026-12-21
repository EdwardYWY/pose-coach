// All user-facing text, English (default) and Chinese. Shared by the page and coach.js.
export const LANGS = { en: { name: 'English', voice: 'en-US' }, zh: { name: '中文', voice: 'zh-CN' } };
export let lang = 'en';
export function setLang(l) { lang = LANGS[l] ? l : 'en' }
export function t(key, ...a) {
  const v = (S[lang] && S[lang][key]) ?? S.en[key];
  if (v == null) return key;
  return typeof v === 'function' ? v(...a) : v;
}

const S = {};
S.en = {
  title: 'Exercise Form Coach',
  h1: 'Form Check',
  langBtn: '中文',
  pickEx: 'Choose an exercise',
  stage: 'Camera view',
  ex_squat: 'Squat', ex_lunge: 'Lunge', ex_plank: 'Plank',
  demoAlt: 'Animated figure showing the exercise, where to put the phone, and what the phone sees',
  phoneView: "Phone's view",
  pressStart: 'Pick an exercise, then press Start',
  start: 'Start', stop: 'Stop',
  ready: 'Press Start when you are ready',
  noBaseHint: 'Your own standard is not recorded yet, so only obvious problems are pointed out.',
  recordStd: 'Record my standard',
  more: 'More',
  flip: 'Switch camera', up: 'Check a video', voiceOn: 'Voice: on', voiceOff: 'Voice: off',
  recVideo: 'Record video', stopRecVideo: 'Stop recording', recal: 'Re-record standard', reset: 'Reset count',
  copy: 'Copy records', copied: 'Copied — paste into a spreadsheet', copyFail: 'Copy failed', dl: 'Download records',
  pause: 'Pause', resume: 'Play', replay: 'Play again', speed: r => `Speed ${r}`, seek: 'Video position',
  loading: 'Loading the AI model… ', loadingMB: mb => `Loading the AI model… ${mb} MB `, starting: 'Starting the detector… ',
  loadFail: m => `Could not load the model: ${m}. Please reload the page.`, dlFail: s => `Model download failed (${s})`,
  howTo: 'Where to put the phone · what it checks',
  thisSet: 'This set', earlier: 'Earlier sessions',
  evidenceSum: 'Is it accurate? Sources and test results',
  footer: '<b>This is a reminder tool, not a doctor or a coach.</b> Stop at once if any movement hurts, especially knees, back or shoulders. If you have a chronic condition, joint problems or recent surgery, ask your doctor or physiotherapist first.',
  // status messages
  speedCheck: 'Checking how fast this phone is (only the first time)…',
  slowPhone: 'This phone is a bit slow — loading a faster model…', fastModel: 'Switched to the faster model.',
  modelWait: 'The model is still loading, please wait a few seconds.',
  camFail: e => `Could not open the camera (${e}). Check the browser's camera permission. Inside the Claude preview the camera is blocked: open the page's own link instead, or use "Check a video" under More.`,
  unknown: 'unknown reason',
  stepBack: 'Place the phone, then step back until your whole body is on screen.',
  stopped: 'Stopped', stoppedStatus: 'Stopped and saved. A coach can check each rep below.',
  videoDoneHold: s => `Video checked: good form for ${s}.`, videoDoneReps: n => `Video checked: ${n} reps.`,
  videoBusy: 'Checking the video… set the speed to 0.5× to see more detail.',
  recReady: 'Video ready: ', recLink: mb => `download the recording (${mb} MB)`, recAfter: '. Send it to the coach to compare with the records below.',
  recording: 'Recording (with skeleton lines)…', recUnsupported: 'This browser cannot record video.',
  recFile: 'practice', csvFile: 'practice-records.csv',
  calCancel: 'Recording cancelled',
  calStartHold: s => `Recording your standard: hold the correct position for ${s} seconds, with the coach watching`,
  calStartReps: n => `Recording your standard: do ${n} correct reps, with the coach watching`,
  // meter
  viewFront: 'front / back view', viewSide: 'side view', viewAngled: 'at an angle — turn to face the side',
  bodyLine: (sag, d) => `Body line ${sag ? 'sagging' : 'raised'} ${d}°`, leanM: d => `Lean ${d}°`, kneeRatio: v => `Knee gap ${v}`, kneeAngle: d => `Knee ${d}°`,
  cmpMine: 'Compared with: my standard', cmpGeneric: 'Compared with: cautious general limits',
  // guide
  placeTitle: n => `${n}: where to put the phone`, checksTitle: 'What it checks', myStd: 'My standard',
  notYet: 'not recorded', del: 'Delete', side: 'Side', front: 'Front',
  stdBody: (sag, d, s) => `body line ${sag ? 'sagging' : 'raised'} ${d}° (±${s})`,
  stdK: (m, s) => `lowest knee angle ${m}° (±${s})`, stdT: (m, s) => `most lean ${m}° (±${s})`, stdV: (m, s) => `knee gap ${m} (±${s})`, stdN: n => `${n} reps`,
  calHow: (hold, n, s) => (hold ? `Press "Record my standard" and hold a position the coach approves for ${s} seconds.` : `Press "Record my standard" and do ${n} reps the coach approves.`) + ' Until then only cautious general limits are used, so only obvious problems are pointed out. The standard is kept in this phone\'s browser.',
  backup: 'Back up / move to a new phone: export or import the standard', stdData: 'Standard data',
  showStd: 'Show current standard', importStd: 'Import the standard above', copyBtn: 'Copy', copiedShort: 'Copied', badFormat: 'Wrong format, nothing imported.',
  // log
  goodForm: 'Good form', totalHold: 'Total time holding', warnedTime: 'Time with a warning',
  plankLogNote: 'The timer only runs while your body line is close to your standard. It pauses when hips sag or rise.',
  doneReps: 'Reps done', warnedReps: 'Reps with a warning',
  repsEmpty: 'Each rep is listed here. The coach can mark each one "Right" or "Problem", and the accuracy is worked out below.',
  repN: i => `Rep ${i}`, lowKnee: d => `lowest knee ${d}°`, maxLean: d => `most lean ${d}°`, minGap: v => `smallest knee gap ${v}`,
  noWarn: 'no warning', coach: 'Coach:', right: 'Right', problem: 'Problem',
  accTitle: (n, c) => `Compared with the coach (${n}, ${c} reps, kept on this phone)`,
  accLine: (tp, fp, fn, tn) => `Correct warnings ${tp}, false alarms ${fp}, missed problems ${fn}, both fine ${tn}.`,
  accRates: (a, b, c) => `Warnings that were right <b>${a}</b> · Problems caught <b>${b}</b> · Overall agreement <b>${c}</b>`,
  accNote: 'More reps make this more reliable; check at least 30 before drawing conclusions.',
  hist: (d, ex, hold, good, n, w) => `${d} · ${ex} · ${hold ? `held ${good}` : `${n} reps, ${w} warned`}`,
  histEmpty: 'No records yet. Each session is saved on this phone automatically.',
  csvHead: ['Time', 'Exercise', 'Rep', 'View', 'Lowest knee angle', 'Most lean', 'Shin lean', 'Smallest knee gap', 'Warnings', 'Notes', 'Coach', 'Compared with'],
  csvOk: 'Right', csvBad: 'Problem', csvMine: 'my standard', csvGeneric: 'general limits',
  // coach.js messages
  noPerson: 'No one in view — please step into the picture', noPersonSay: 'Please step into the picture',
  far: 'Please step back so your whole body is in the picture',
  turnSide: 'Please turn sideways to the camera', turnSideSay: 'Please turn sideways',
  lean_squat: 'Leaning too far forward — lift your chest',
  kneefwd: 'Knees further forward than your standard — sit your hips back',
  valgus: 'Knees caving in — keep them in line with your toes',
  lean_lunge: 'Keep your upper body upright, don\'t lean forward',
  sag: 'Hips sagging — tighten your belly and squeeze your glutes',
  pike: 'Back rounded or hips too high — make a straight line',
  goBase: 'Go ahead (compared with your standard)', goGeneric: 'Go ahead. Recording your own standard first is recommended',
  calDone: 'Standard recorded! Every rep is now compared with it', calDoneSay: 'Standard recorded',
  calProg: (i, n) => `Recording standard ${i}/${n}, keep going`,
  calHold: s => `Recording standard: hold for ${s} more seconds`,
  calPlankDone: 'Standard position recorded!', calPlankDoneSay: 'Standard position recorded',
  repBad: (n, m) => `Rep ${n}: ${m}`, repBadSay: (n, m) => `${n}. ${m}`,
  repOk: (n, info) => `Rep ${n}` + (info ? ` (${info})` : ''), sayN: n => String(n), say5: n => `${n}, well done`,
  deeper: 'Go a little deeper',
  shallow: 'shallower than your standard', deep: 'deeper than your standard',
  plankSteady: 'Hold steady and the timer starts', plankDown: 'Get into your plank and the timer starts',
  plankNoBase: 'Timing. Sagging or raised hips are only flagged after you record your standard',
  plankGood: 'Good, hold it', secs: n => `${n} seconds`,
};

S.zh = {
  title: '健身动作教练',
  h1: '动作提醒',
  langBtn: 'English',
  pickEx: '选择动作', stage: '画面',
  ex_squat: '深蹲', ex_lunge: '弓步蹲', ex_plank: '平板支撑',
  demoAlt: '立体小人示范动作、手机摆放位置和手机看到的画面',
  phoneView: '手机看到的画面',
  pressStart: '选好动作，按「开始」',
  start: '开始', stop: '结束',
  ready: '准备好了就开始',
  noBaseHint: '还没录你的标准动作，现在只提醒很明显的问题。',
  recordStd: '录制标准',
  more: '更多',
  flip: '换镜头', up: '分析视频', voiceOn: '语音：开', voiceOff: '语音：关',
  recVideo: '录像', stopRecVideo: '停止录像', recal: '重录标准', reset: '清零',
  copy: '复制记录', copied: '已复制，可粘贴到表格', copyFail: '复制失败', dl: '下载记录',
  pause: '暂停', resume: '继续', replay: '重新播放', speed: r => `速度 ${r}`, seek: '视频进度',
  loading: '正在加载 AI 模型… ', loadingMB: mb => `正在加载 AI 模型… ${mb} MB `, starting: '正在启动识别引擎… ',
  loadFail: m => `模型加载失败：${m}。请刷新重试。`, dlFail: s => `模型下载失败 ${s}`,
  howTo: '手机怎么放 · 查什么',
  thisSet: '本组记录', earlier: '以前的练习',
  evidenceSum: '它准吗？依据和测试结果',
  footer: '<b>这是辅助提醒，不是医生或教练。</b>任何动作出现疼痛，特别是膝盖、腰、肩，请立刻停下。有慢性病、关节问题或术后的，请先问医生或康复治疗师。',
  speedCheck: '正在测试这台手机的速度（只在第一次）…',
  slowPhone: '这台手机有点慢，正在换成更快的模型…', fastModel: '已换成更快的模型。',
  modelWait: '模型还在加载，请稍等几秒再点。',
  camFail: e => `打不开摄像头（${e}）。请检查浏览器的摄像头权限。如果是在 Claude 的预览里打开的，这里不允许用摄像头，请用独立网址打开，或在「更多」里分析视频。`,
  unknown: '未知原因',
  stepBack: '放好手机，退后到全身都在画面里。',
  stopped: '已结束', stoppedStatus: '已结束，记录已保存。教练可以在下面逐次核对。',
  videoDoneHold: s => `视频分析完：姿势正确 ${s}。`, videoDoneReps: n => `视频分析完：共 ${n} 次。`,
  videoBusy: '正在分析视频…想看得更细可以把速度调到 0.5×。',
  recReady: '录像好了：', recLink: mb => `下载刚才的录像（${mb} MB）`, recAfter: '。发给教练看，可以对照下面的记录逐次核对。',
  recording: '正在录像（带骨架线）…', recUnsupported: '这个浏览器不支持录像。',
  recFile: '练习录像', csvFile: '练习记录.csv',
  calCancel: '已取消录制',
  calStartHold: s => `开始录制标准：在教练确认下保持 ${s} 秒`,
  calStartReps: n => `开始录制标准：在教练确认下做 ${n} 次标准动作`,
  viewFront: '正面/背面', viewSide: '侧面', viewAngled: '斜角，建议转成侧身',
  bodyLine: (sag, d) => `身体线 ${sag ? '塌' : '翘'} ${d}°`, leanM: d => `前倾 ${d}°`, kneeRatio: v => `膝距比 ${v}`, kneeAngle: d => `膝角 ${d}°`,
  cmpMine: '对比：我的标准', cmpGeneric: '对比：保守通用值',
  placeTitle: n => `${n}：手机怎么放`, checksTitle: '会检查什么', myStd: '我的标准动作',
  notYet: '还没录', del: '删除', side: '侧面', front: '正面',
  stdBody: (sag, d, s) => `身体线 ${sag ? '塌' : '翘'} ${d}°（±${s}）`,
  stdK: (m, s) => `最低膝角 ${m}°（±${s}）`, stdT: (m, s) => `最大前倾 ${m}°（±${s}）`, stdV: (m, s) => `膝距比 ${m}（±${s}）`, stdN: n => `${n} 次`,
  calHow: (hold, n, s) => (hold ? `点「录制标准」，在教练确认姿势正确后保持 ${s} 秒。` : `点「录制标准」，在教练确认下做 ${n} 次标准动作。`) + '没录之前只用保守的通用值，只提醒很明显的问题。标准存在这台手机的浏览器里。',
  backup: '备份 / 换手机：导出或导入标准', stdData: '标准数据',
  showStd: '显示当前标准', importStd: '导入上面的标准', copyBtn: '复制', copiedShort: '已复制', badFormat: '格式不对，没有导入。',
  goodForm: '姿势正确', totalHold: '总支撑时间', warnedTime: '被提醒的时间',
  plankLogNote: '只在身体线接近你的标准时计时，塌腰或撅臀时暂停。',
  doneReps: '完成次数', warnedReps: '被提醒的次数',
  repsEmpty: '每做完一次，这里会记下数据。教练可以在每一次后面点「对」或「有问题」，下面会算出提醒准不准。',
  repN: i => `第 ${i} 次`, lowKnee: d => `最低膝角 ${d}°`, maxLean: d => `最大前倾 ${d}°`, minGap: v => `最小膝距比 ${v}`,
  noWarn: '未提醒', coach: '教练：', right: '对', problem: '有问题',
  accTitle: (n, c) => `累计和教练判断对比（${n}，共 ${c} 次，存在这台手机里）`,
  accLine: (tp, fp, fn, tn) => `提醒对了 ${tp} 次，误报 ${fp} 次，漏报 ${fn} 次，都对 ${tn} 次。`,
  accRates: (a, b, c) => `提醒的准确率 <b>${a}</b> · 问题检出率 <b>${b}</b> · 总体一致 <b>${c}</b>`,
  accNote: '次数越多越可信，建议至少核对 30 次再下结论。',
  hist: (d, ex, hold, good, n, w) => `${d} · ${ex} · ${hold ? `撑住 ${good}` : `${n} 次，被提醒 ${w} 次`}`,
  histEmpty: '还没有记录。每次练完会自动存在这台手机里。',
  csvHead: ['时间', '动作', '次数', '视角', '最低膝角', '最大前倾', '小腿前倾', '最小膝距比', '提醒', '备注', '教练判断', '对比基准'],
  csvOk: '对', csvBad: '有问题', csvMine: '个人标准', csvGeneric: '通用值',
  noPerson: '看不到人，请站进画面里', noPersonSay: '请站进画面里',
  far: '请离远一点，让全身都在画面里',
  turnSide: '请侧身对着镜头（从侧面拍）', turnSideSay: '请侧身对着镜头',
  lean_squat: '上身往前倾太多，胸口抬起来',
  kneefwd: '膝盖比你的标准更往前了，臀部往后坐',
  valgus: '膝盖往里扣了，对准脚尖方向',
  lean_lunge: '上身挺直，不要往前趴',
  sag: '塌腰了，肚子收紧，屁股夹紧',
  pike: '背拱起来或屁股太高了，放平成一条直线',
  goBase: '开始做动作吧（对比你的标准）', goGeneric: '开始做动作吧。建议先录制你的标准动作',
  calDone: '标准动作录好了！之后每次都和它比', calDoneSay: '标准动作录好了',
  calProg: (i, n) => `标准录制中 ${i}/${n}，继续`,
  calHold: s => `标准录制中：保持 ${s} 秒`,
  calPlankDone: '标准姿势录好了！', calPlankDoneSay: '标准姿势录好了',
  repBad: (n, m) => `第 ${n} 次：${m}`, repBadSay: (n, m) => `${n}，${m}`,
  repOk: (n, info) => `第 ${n} 次` + (info ? `（${info}）` : ''), sayN: n => String(n), say5: n => `${n}个，很好`,
  deeper: '再蹲深一点',
  shallow: '比标准浅', deep: '比标准深',
  plankSteady: '撑稳了就开始计时', plankDown: '趴下撑好后开始计时',
  plankNoBase: '计时中。录制标准姿势后才会提醒塌腰/拱背',
  plankGood: '很好，保持住', secs: n => `${n}秒`,
};

// Guide text per exercise. Placement: the phone goes to the person's LEFT or RIGHT, filming the side of the body.
S.en.info = {
  squat: {
    setup: ['Stand the phone upright on your <b>left or right side</b> (not in front of you), 2–3 m away, at about waist height. It should film the <b>side</b> of your body — see "Phone\'s view" in the picture.',
      'To check knees caving in, do one more set <b>facing</b> the phone (the front view needs its own standard).',
      'Your whole body, head to feet, must be in the picture. Wear fitted clothes and use good light.'],
    checks: ['Counts reps', 'Not deep enough: spoken "Go a little deeper" when you squat more than 12° shallower than your standard, or (without a standard) bend only a little and stand up', 'Knees caving in (filmed from the front): spoken warning when the knee gap narrows a lot',
      'Knees further forward than your standard (side view, only after recording a standard)', 'Leaning forward (side view): only very obvious cases; not yet validated with data'],
    cant: 'Not checked: arched or rounded back (the spine is not visible), heels lifting, detailed knee direction.' },
  lunge: {
    setup: ['Stand the phone upright on your <b>left or right side</b> (not in front of you), 2–3 m away, at about waist height. It should film the <b>side</b> of your body.',
      'Lunge forward/back in place or step back; holding a chair back is fine.'],
    checks: ['Counts reps', 'Not deep enough (front knee angle): spoken "Go a little deeper", same rule as the squat', 'Leaning forward: spoken warning when you lean more than 15° beyond your standard'],
    cant: 'Not checked: knee wobbling sideways or a tilted pelvis (needs a front view), knees past the toes.' },
  plank: {
    setup: ['Lay the phone <b>sideways</b> on the floor or a low stool on your <b>left or right side</b>, about 2 m away. It should film the <b>side</b> of your body — see "Phone\'s view" in the picture.',
      'On elbows or straight arms are both fine, knees down too.'],
    checks: ['The timer starts once you are steady', 'Sagging or raised hips: spoken warning when you are more than 15° off your standard. <b>A standard must be recorded first</b>; without it only the timer runs'],
    cant: 'Not checked: shrugged shoulders, rounded upper back, pelvis tilted sideways, head position.' },
};
S.zh.info = {
  squat: {
    setup: ['手机竖着放在你的<b>左边或右边</b>（不是前面），离 2–3 米，和腰差不多高。要拍到你的<b>侧身</b>，看图里的「手机看到的画面」。',
      '想查膝盖内扣，再<b>面对</b>手机做一组（正面要单独录一次标准动作）。',
      '从头到脚都在画面里，穿贴身的衣服，光线充足。'],
    checks: ['次数', '蹲不够深：比你的标准浅 12° 以上，或（没录标准时）只弯一点就站起来，语音提醒「再蹲深一点」', '膝盖内扣（正面拍）：两膝间距明显变窄时语音提醒', '膝盖比标准更往前顶（侧面拍，录了标准才查）', '上身前倾（侧面拍）：只报非常明显的；这一项还没找到数据验证'],
    cant: '不检查：腰部反弓或弓背（看不到脊柱）、脚跟离地、膝盖朝向细节。' },
  lunge: {
    setup: ['手机竖着放在你的<b>左边或右边</b>（不是前面），离 2–3 米，和腰差不多高。要拍到你的<b>侧身</b>。', '原地前后弓步或后撤步都可以，可以扶着椅背。'],
    checks: ['次数', '蹲不够深（前腿膝角）：语音提醒「再蹲深一点」，规则同深蹲', '上身前倾：比标准多前倾超过 15° 时语音提醒'],
    cant: '不检查：膝盖左右晃、骨盆歪（要正面看）、膝盖是否超过脚尖。' },
  plank: {
    setup: ['手机<b>横过来</b>，放在你<b>左边或右边</b>的地上或矮凳上，离 2 米左右。要拍到你的<b>侧身</b>，看图里的「手机看到的画面」。', '手肘撑或直臂撑都可以，跪姿也可以。'],
    checks: ['撑稳后才开始计时', '塌腰 / 拱背或撅臀：和你的标准比偏差超过 15° 时语音提醒。<b>必须先录标准</b>，没录只计时'],
    cant: '不检查：耸肩、含胸弓背、骨盆左右歪、头的位置。' },
};

const td = 'style="padding:4px 8px"';
S.en.evidence = `
  <p>The camera finds your body joints and counts reps. First record a few <b>correct reps of your own</b> with a coach watching; after that each rep is compared with them, and a spoken warning is given only when the difference is large. Everything runs on the phone: video is not uploaded and records stay on this phone.</p>
  <ul>
    <li><b>Joint detection</b> uses Google MediaPipe BlazePose. Studies measured knee angle errors of about 9–15°, so it only warns when the difference is <b>over 15°</b>.</li>
    <li><b>Compared with yourself</b>: a coach confirms your correct form first. In the test data, different people's "correct" plank differed by 30°, so one fixed rule for everyone would give false alarms.</li>
    <li><b>Testing</b>: the public EC3D dataset (ACCV 2022; 4 people; expert right/wrong labels; joints from a real detector). Only 2 people were used for tuning; the other 2 were kept aside for checking. Results for those 2:</li>
  </ul>
  <div class="scroll"><table style="border-collapse:collapse;font-size:14px;min-width:480px">
    <tr><th style="text-align:left;padding:4px 8px">Check</th><th ${td}>Correct reps wrongly warned</th><th ${td}>Problems caught</th></tr>
    <tr><td ${td}>Rep counting (side view)</td><td colspan="2" ${td}>Squat 69 of 69, lunge 63 of 63</td></tr>
    <tr><td ${td}>Squat: knees caving in (front view)</td><td ${td}>0%</td><td ${td}>about 60%</td></tr>
    <tr><td ${td}>Squat: knees further forward than standard</td><td ${td}>0%</td><td ${td}>about 70%</td></tr>
    <tr><td ${td}>Squat: not deep enough (with your standard)</td><td ${td}>8% (2 of 24)</td><td ${td}>95% (21 of 22)</td></tr>
    <tr><td ${td}>Lunge: not deep enough (with your standard)</td><td ${td}>0%</td><td ${td}>75%</td></tr>
    <tr><td ${td}>Plank: sagging / raised hips</td><td ${td}>0%</td><td ${td}>about 50–60%</td></tr>
    <tr><td ${td}>Squat/lunge: leaning forward</td><td ${td}>0–2%</td><td ${td}>no such examples in the data, <b>not validated</b></td></tr>
  </table></div>
  <p class="muted">In short: it rarely warns wrongly, but it misses about half of the problems. It is a reminder, not a replacement for a coach. The test subjects were young adults; for older people it should be re-checked using the "Coach: Right / Problem" buttons after each rep. It does not check an arched lower back (the spine is not visible).</p>
  <p class="muted">References: BlazePose (Bazarevsky 2020); JMIR 2026 BlazePose vs goniometer; EC3D (Zhao et al., ACCV 2022); Pose Trainer (Chen &amp; Yang 2018); PoseRAC (2023); FormCoach (2025); squat technique for older adults, PMC11587132.</p>`;
S.zh.evidence = `
  <p>摄像头识别全身关节，数次数。先在教练确认下录几次<b>你自己的标准动作</b>，之后每一次都和它比，偏差明显时才用语音提醒。全部在手机里计算，视频不上传，记录只存在这台手机里。</p>
  <ul>
    <li><b>关节识别</b>用 Google MediaPipe BlazePose。研究测得膝关节角度误差约 9–15°，所以只在偏差<b>超过 15°</b>时才提醒。</li>
    <li><b>和自己比</b>：先由教练确认你的标准动作，再比偏离多少。测试数据里，不同人"正确"的平板支撑角度能差 30°，用统一标准必然误报。</li>
    <li><b>测试</b>：用 EC3D 公开数据集（ACCV 2022，4 人，专家标注对错，真实检测器识别的关节点）测试。只用其中 2 人调参数，另 2 人留作检验。下面是留作检验的 2 人的结果：</li>
  </ul>
  <div class="scroll"><table style="border-collapse:collapse;font-size:14px;min-width:480px">
    <tr><th style="text-align:left;padding:4px 8px">检查项</th><th ${td}>正确动作被误报</th><th ${td}>有问题被报出</th></tr>
    <tr><td ${td}>数次数（侧面拍）</td><td colspan="2" ${td}>深蹲 69 次数出 69 次，弓步 63 次数出 63 次</td></tr>
    <tr><td ${td}>深蹲 膝盖内扣（正面拍）</td><td ${td}>0%</td><td ${td}>约 6 成</td></tr>
    <tr><td ${td}>深蹲 膝盖比标准更往前</td><td ${td}>0%</td><td ${td}>约 7 成</td></tr>
    <tr><td ${td}>深蹲 蹲不够深（录了标准）</td><td ${td}>8%（24 次里 2 次）</td><td ${td}>95%（22 次里 21 次）</td></tr>
    <tr><td ${td}>弓步 蹲不够深（录了标准）</td><td ${td}>0%</td><td ${td}>75%</td></tr>
    <tr><td ${td}>平板 塌腰 / 拱背</td><td ${td}>0%</td><td ${td}>约 5–6 成</td></tr>
    <tr><td ${td}>深蹲/弓步 上身前倾</td><td ${td}>0–2%</td><td ${td}>数据里没有这一类，<b>未验证</b></td></tr>
  </table></div>
  <p class="muted">意思是：它很少乱报，但大约一半的问题会漏掉。所以它只能当提醒，不能代替教练。测试对象是年轻人，换成中老年人要重新核对，可以用每次动作后面的"教练：对 / 有问题"按钮累积自己的数据。不检查腰部反弓（看不到脊柱）。</p>
  <p class="muted">参考：BlazePose（Bazarevsky 2020）；JMIR 2026 BlazePose 与量角器对比；EC3D（Zhao 等 ACCV 2022）；Pose Trainer（Chen &amp; Yang 2018）；PoseRAC（2023）；FormCoach（2025）；老年人深蹲技术观点 PMC11587132。</p>`;
