// All user-facing text, English (default) and Chinese. Shared by the page and coach.js.
export const LANGS = { en: { name: 'English', voice: 'en-US' }, zh: { name: '中文', voice: 'zh-CN' } };
export let lang = 'en';
export function setLang(l) { lang = Object.keys(LANGS).includes(l) ? l : 'en' }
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
  stage: 'Camera picture',
  ex_squat: 'Squat', ex_lunge: 'Lunge', ex_plank: 'Plank',
  demoAlt: 'Moving figure that shows the exercise, where to put the phone, and what the phone sees',
  phoneView: "Phone's view",
  start: 'Start', stop: 'Stop',
  recordStd: 'Record my good form',
  more: 'More', close: 'Close',
  safe: 'Stop right away if anything hurts. This is not a doctor or a coach.',
  toBack: 'Back camera', toFront: 'Front camera', full: 'Full screen', leaveFull: 'Leave full screen',
  oneCam: 'This device has only one camera.', flipFail: 'The other camera did not open',
  camLost: 'The camera stopped. What you did is saved. Press Start to go on.', fileFail: 'This video cannot be opened here.',
  calAgain: 'Camera changed. Please record your good form again.',
  backNoVoice: 'The voice is off. You can turn it on under More.',
  noFull: 'On an iPhone a website cannot fill the whole screen. For more room, open the page menu next to the address in Safari and choose "Hide Toolbar". It may be under "More" there.',
  up: 'Check a video', voiceOn: 'Voice: on', voiceOff: 'Voice: off',
  recVideo: 'Record video', stopRecVideo: 'Stop recording', reset: 'Count from zero',
  copy: 'Copy records', copied: 'Copied. You can paste it into a spreadsheet.', copyFail: 'Could not copy', dl: 'Save records as a file',
  pause: 'Pause', resume: 'Play', replay: 'Play again', speed: r => `Speed ${r}`, seek: 'Video position',
  loading: 'Getting ready... ', loadingMB: mb => `Getting ready... ${mb} MB `, starting: 'Almost ready... ',
  loadFail: m => `Something went wrong (${m}). Please reload the page.`, dlFail: s => `Download failed (${s})`,
  howTo: 'Where to put the phone, and what it checks',
  thisSet: 'This set', earlier: 'Past days',
  evidenceSum: 'How well does it work?',
  footer: '<b>This only gives reminders. It is not a doctor or a coach.</b> Stop right away if anything hurts, especially knees, back or shoulders. If you have a long-term illness, joint trouble or a recent operation, ask your doctor first.',
  // status messages
  speedCheck: 'Checking how fast this phone is. This only happens the first time...',
  slowPhone: 'This phone is a bit slow. Switching to a quicker setting...', fastModel: 'Switched to the quicker setting.',
  modelWait: 'Still getting ready. Please wait a few seconds.',
  camFail: e => `The camera did not open (${e}). Please allow the camera for this website. If you opened this inside the Claude app, open the web link in your normal browser instead, or use "Check a video" under More.`,
  unknown: 'reason unknown',
  stepBack: 'Step back until your whole body is on the screen',
  stoppedStatus: 'Stopped and saved. Your coach can check each rep under More.',
  videoDoneHold: s => `Video checked: good form for ${s}.`, videoDoneReps: n => `Video checked: ${n} reps.`,
  recReady: 'Video ready: ', recLink: mb => `save the video (${mb} MB)`, recAfter: '. Send it to your coach so they can look at it with the records below.',
  recording: 'Recording...', recUnsupported: 'This browser cannot record video.',
  recFile: 'practice', csvFile: 'practice-records.csv',
  calCancel: 'Recording stopped',
  calStartHold: s => `Recording your good form: hold the right position for ${s} seconds while your coach watches`,
  calStartReps: n => `Recording your good form: do ${n} good reps while your coach watches`,
  // meter
  viewAngled: 'Please turn your side to the phone',
  // guide
  placeTitle: n => `${n}: where to put the phone`, checksTitle: 'What it checks', myStd: 'My good form',
  notYet: 'not recorded yet', del: 'Delete', side: 'Side', front: 'Front',
  stdSaved: n => `saved (${n} reps)`, stdN: n => `${n} reps`,
  calHow: (hold, n, s) => (hold ? `Press "Record my good form" and hold a position your coach says is right for ${s} seconds.` : `Press "Record my good form" and do ${n} reps your coach says are right.`) + ' Until then it only speaks up about big mistakes. This is saved only on this phone.',
  backup: 'Moving to a new phone? Copy your good form here', stdData: 'Saved good form',
  showStd: 'Show saved good form', importStd: 'Use the text above', copyBtn: 'Copy', copiedShort: 'Copied', badFormat: 'This text is not right. Nothing was changed.',
  // log
  goodForm: 'Time in good form', totalHold: 'Total time held', warnedTime: 'Time with a reminder',
  plankLogNote: 'The timer only runs while your body is straight like your good form. It stops when your hips drop or go up.',
  doneReps: 'Reps done', warnedReps: 'Reps with a reminder',
  repsEmpty: 'Each rep shows up here. Your coach can mark each one "Right" or "Problem". Below, it then shows how often the app agreed with the coach.',
  repN: i => `Rep ${i}`, filmedFront: 'from the front', filmedSide: 'from the side',
  noWarn: 'no reminder', coach: 'Coach:', right: 'Right', problem: 'Problem',
  accTitle: (n, c) => `App and coach compared (${n}, ${c} reps, saved on this phone)`,
  accLine: (tp, fp, fn, tn) => `Right reminders ${tp}. Reminders that were wrong ${fp}. Mistakes it missed ${fn}. Both said fine ${tn}.`,
  accRates: (a, b, c) => `Reminders that were right: <b>${a}</b>. Mistakes it noticed: <b>${b}</b>. App and coach agree: <b>${c}</b>`,
  accNote: 'The more reps you check, the more you can trust these numbers. Check at least 30.',
  hist: (d, ex, hold, good, n, w) => `${d}, ${ex}, ${hold ? `held ${good}` : `${n} reps, ${w} with a reminder`}`,
  histEmpty: 'Nothing yet. Every practice is saved on this phone by itself.',
  csvHead: ['Time', 'Exercise', 'Rep', 'Filmed from', 'Lowest knee angle', 'Most lean', 'Shin lean', 'Smallest knee gap', 'Reminders', 'Notes', 'Coach', 'Compared with'],
  csvOk: 'Right', csvBad: 'Problem', csvMine: 'my good form', csvGeneric: 'general rules',
  // coach.js messages
  noPerson: 'Nobody on screen. Please step into the picture.', noPersonSay: 'Please step into the picture',
  far: 'Please step back so your whole body is on the screen',
  turnSide: 'Please turn your side to the phone', turnSideSay: 'Please turn your side to the phone',
  lean_squat: 'Leaning forward too much. Lift your chest.',
  kneefwd: 'Knees too far forward. Push your bottom back.',
  valgus: 'Knees falling inward. Point them over your toes.',
  lean_lunge: 'Keep your back straight. Do not lean forward.',
  sag: 'Hips dropping. Pull your belly in and squeeze your bottom.',
  pike: 'Bottom too high. Make your body a straight line.',
  goBase: 'Go ahead', goGeneric: 'Go ahead',
  calDone: 'Good form saved! Each rep is now compared with it.', calDoneSay: 'Good form saved',
  calProg: (i, n) => `Recording good form: ${i} of ${n}, keep going`,
  calHold: s => `Recording good form: hold for ${s} more seconds`,
  calPlankDone: 'Good position saved!', calPlankDoneSay: 'Good position saved',
  repBad: (n, m) => m, repBadSay: (n, m) => `${n}. ${m}`,
  repOk: (n, info) => info, sayN: n => String(n), say5: n => `${n}, well done`,
  deeper: 'Go a little deeper',
  shallow: 'not as low as your good form', deep: 'lower than your good form',
  plankSteady: 'Hold still and the timer starts', plankDown: 'Get into your plank and the timer starts',
  plankNoBase: 'Timer is running',
  plankGood: 'Good, hold it', secs: n => `${n} seconds`,
};

S.zh = {
  title: '健身动作教练',
  h1: '动作提醒',
  langBtn: 'English',
  pickEx: '选择动作', stage: '画面',
  ex_squat: '深蹲', ex_lunge: '弓步蹲', ex_plank: '平板支撑',
  demoAlt: '小人示范动作、手机放在哪里、手机看到什么',
  phoneView: '手机看到的画面',
  start: '开始', stop: '结束',
  recordStd: '录正确动作',
  more: '更多', close: '关闭',
  safe: '哪里疼就马上停。这不是医生，也不是教练。',
  toBack: '后面的镜头', toFront: '前面的镜头', full: '全屏', leaveFull: '退出全屏',
  oneCam: '这台设备只有一个镜头。', flipFail: '另一个镜头打不开',
  camLost: '摄像头停了，做过的都存好了。按「开始」继续。', fileFail: '这个视频在这里打不开。',
  calAgain: '镜头换了，请重新录正确动作',
  backNoVoice: '声音关着，可以在「更多」里打开',
  noFull: 'iPhone 上的网页不能全屏。想让画面大一点，请在 Safari 里点网址旁边的页面菜单，选「隐藏工具栏」，它可能在「更多」里面。',
  up: '看视频检查', voiceOn: '声音：开', voiceOff: '声音：关',
  recVideo: '录像', stopRecVideo: '停止录像', reset: '从零开始数',
  copy: '复制记录', copied: '复制好了，可以粘贴到表格里', copyFail: '复制没成功', dl: '把记录存成文件',
  pause: '暂停', resume: '播放', replay: '再放一遍', speed: r => `速度 ${r}`, seek: '视频进度',
  loading: '正在准备… ', loadingMB: mb => `正在准备… ${mb} MB `, starting: '马上就好… ',
  loadFail: m => `出了点问题（${m}）。请刷新页面。`, dlFail: s => `下载没成功（${s}）`,
  howTo: '手机怎么放，查什么',
  thisSet: '这一组', earlier: '以前的练习',
  evidenceSum: '它准不准？',
  footer: '<b>这只是提醒，不是医生，也不是教练。</b>做的时候哪里疼就马上停，特别是膝盖、腰和肩膀。有慢性病、关节问题或者刚做过手术的，先问医生。',
  speedCheck: '正在看这台手机快不快，只有第一次会这样…',
  slowPhone: '这台手机有点慢，正在换成快一点的设置…', fastModel: '已经换成快一点的设置了。',
  modelWait: '还在准备，请等几秒。',
  camFail: e => `摄像头打不开（${e}）。请允许这个网站用摄像头。如果是在 Claude 里面打开的，请用手机浏览器打开网址，或者在「更多」里用「看视频检查」。`,
  unknown: '原因不明',
  stepBack: '往后退，让全身都在画面里',
  stoppedStatus: '已结束，记录存好了。教练可以在「更多」里一次一次看。',
  videoDoneHold: s => `视频看完了：姿势正确 ${s}。`, videoDoneReps: n => `视频看完了：一共 ${n} 次。`,
  recReady: '录像好了：', recLink: mb => `保存录像（${mb} MB）`, recAfter: '。发给教练，教练可以对着下面的记录看。',
  recording: '正在录像…', recUnsupported: '这个浏览器不能录像。',
  recFile: '练习录像', csvFile: '练习记录.csv',
  calCancel: '不录了',
  calStartHold: s => `开始录正确动作：教练看着，保持正确姿势 ${s} 秒`,
  calStartReps: n => `开始录正确动作：教练看着，做 ${n} 次正确的`,
  viewAngled: '请把侧身对着手机',
  placeTitle: n => `${n}：手机怎么放`, checksTitle: '查什么', myStd: '我的正确动作',
  notYet: '还没录', del: '删除', side: '侧面', front: '正面',
  stdSaved: n => `已存好（${n} 次）`, stdN: n => `${n} 次`,
  calHow: (hold, n, s) => (hold ? `点「录正确动作」，教练说姿势对了，就保持 ${s} 秒。` : `点「录正确动作」，教练看着做 ${n} 次正确的。`) + '没录之前，只提醒很明显的错误。这些只存在这台手机里。',
  backup: '换新手机？在这里复制你的正确动作', stdData: '存好的正确动作',
  showStd: '显示存好的正确动作', importStd: '用上面这段文字', copyBtn: '复制', copiedShort: '复制好了', badFormat: '这段文字不对，什么都没改。',
  goodForm: '姿势正确的时间', totalHold: '一共撑了', warnedTime: '被提醒的时间',
  plankLogNote: '身体和你的正确姿势一样直的时候才计时。屁股掉下去或者翘起来，就暂停。',
  doneReps: '做了几次', warnedReps: '被提醒几次',
  repsEmpty: '每做一次，这里就记一次。教练可以在每一次后面点「对」或「有问题」，下面会算出这个工具和教练有多一致。',
  repN: i => `第 ${i} 次`, filmedFront: '正面拍', filmedSide: '侧面拍',
  noWarn: '没提醒', coach: '教练：', right: '对', problem: '有问题',
  accTitle: (n, c) => `工具和教练比一比（${n}，一共 ${c} 次，存在这台手机里）`,
  accLine: (tp, fp, fn, tn) => `提醒对了 ${tp} 次，提醒错了 ${fp} 次，没发现的问题 ${fn} 次，都说没问题 ${tn} 次。`,
  accRates: (a, b, c) => `提醒里对的：<b>${a}</b>。问题被发现的：<b>${b}</b>。和教练一致的：<b>${c}</b>`,
  accNote: '看的次数越多，这些数字越可信。至少看 30 次。',
  hist: (d, ex, hold, good, n, w) => `${d}，${ex}，${hold ? `撑了 ${good}` : `${n} 次，被提醒 ${w} 次`}`,
  histEmpty: '还没有记录。每次练完会自己存在这台手机里。',
  csvHead: ['时间', '动作', '第几次', '拍的方向', '膝盖最小角度', '最大前倾', '小腿前倾', '两膝最小距离', '提醒', '备注', '教练', '和什么比'],
  csvOk: '对', csvBad: '有问题', csvMine: '我的正确动作', csvGeneric: '一般标准',
  noPerson: '看不到人，请站到画面里', noPersonSay: '请站到画面里',
  far: '请往后退一点，让全身都在画面里',
  turnSide: '请把侧身对着手机', turnSideSay: '请把侧身对着手机',
  lean_squat: '身子太往前了，胸口抬起来',
  kneefwd: '膝盖太往前了，屁股往后坐',
  valgus: '膝盖往里倒了，对着脚尖',
  lean_lunge: '上身挺直，不要往前趴',
  sag: '腰掉下去了，肚子收紧，屁股夹紧',
  pike: '屁股太高了，身体放成一条直线',
  goBase: '开始吧', goGeneric: '开始吧',
  calDone: '正确动作存好了！以后每次都和它比', calDoneSay: '正确动作存好了',
  calProg: (i, n) => `正在录正确动作：第 ${i} 次，一共 ${n} 次，继续`,
  calHold: s => `正在录正确动作：再保持 ${s} 秒`,
  calPlankDone: '正确姿势存好了！', calPlankDoneSay: '正确姿势存好了',
  repBad: (n, m) => m, repBadSay: (n, m) => `${n}，${m}`,
  repOk: (n, info) => info, sayN: n => String(n), say5: n => `${n}个，很好`,
  deeper: '再蹲深一点',
  shallow: '没有平时蹲得低', deep: '比平时蹲得低',
  plankSteady: '撑稳了就开始计时', plankDown: '趴下撑好，就开始计时',
  plankNoBase: '正在计时',
  plankGood: '很好，保持住', secs: n => `${n}秒`,
};

// Guide text per exercise. Placement: the phone goes to the person's LEFT or RIGHT, filming the side of the body.
S.en.info = {
  squat: {
    place: 'Phone standing up on your <b>left or right side</b>, 2 to 3 meters away, as high as your waist.',
    setup: ['Stand the phone up tall on your <b>left or right side</b>, not in front of you. Put it 2 to 3 meters away, about as high as your waist. It should see the <b>side</b> of your body, like the small "Phone\'s view" picture.',
      'To check if your knees fall inward, do one more set <b>facing</b> the phone. Record your good form for this too.',
      'Your whole body, head to feet, must be on the screen. Wear clothes that are not baggy, and turn on the lights.'],
    checks: ['Counts your reps', 'Not low enough: it says "Go a little deeper" when you do not go as low as your good form, or when you only bend a little', 'Knees falling inward (phone in front): it tells you when your knees move close together',
      'Knees too far forward (phone at your side, after you record your good form)', 'Leaning forward (phone at your side): only when it is very clear. In our tests it noticed very deep leaning, but missed most of the smaller mistakes.'],
    cant: 'It cannot check: a rounded or arched back, heels coming up, or which way your knees point.' },
  lunge: {
    place: 'Phone standing up on your <b>left or right side</b>, 2 to 3 meters away, as high as your waist.',
    setup: ['Stand the phone up tall on your <b>left or right side</b>, not in front of you. Put it 2 to 3 meters away, about as high as your waist. It should see the <b>side</b> of your body.',
      'Lunge in place or step back. You can hold on to a chair.'],
    checks: ['Counts your reps', 'Not low enough (front knee): it says "Go a little deeper", the same as for the squat', 'Leaning forward: it tells you when you lean much more than in your good form'],
    cant: 'It cannot check: knees wobbling side to side, hips tilting, or knees going past the toes.' },
  plank: {
    place: 'Phone lying <b>on its side</b> near the floor, on your <b>left or right side</b>, 2 meters away.',
    setup: ['Lay the phone <b>on its side</b> on the floor or a low stool, on your <b>left or right side</b>, about 2 meters away. It should see the <b>side</b> of your body, like the small "Phone\'s view" picture.',
      'On your elbows or on straight arms, both are fine. Knees on the floor is fine too.'],
    checks: ['The timer starts when you are holding still', 'Hips too low or too high: it tells you when you are clearly off from your good form. <b>Record your good form first.</b> Without it, it only keeps time.'],
    cant: 'It cannot check: shoulders up by your ears, a rounded upper back, hips tilted to one side, or where your head is.' },
};
S.zh.info = {
  squat: {
    place: '手机竖着放在你的<b>左边或右边</b>，离你 2 到 3 米，和腰一样高。',
    setup: ['手机竖着放在你的<b>左边或右边</b>，不要放在前面。离你 2 到 3 米，和腰差不多高。要能拍到你的<b>侧身</b>，就像图里小框「手机看到的画面」那样。',
      '想看膝盖有没有往里倒，就<b>面对</b>手机再做一组。这个方向也要录一次正确动作。',
      '从头到脚都要在画面里。穿不要太宽松的衣服，开灯。'],
    checks: ['数次数', '蹲得不够低：没有平时正确动作蹲得低，或者只弯一点就站起来，会说「再蹲深一点」', '膝盖往里倒（手机放前面）：两个膝盖靠得太近时会提醒', '膝盖太往前（手机放侧面，录了正确动作才查）', '身子往前倾（手机放侧面）：只提醒很明显的。测试时，倾得很厉害的都发现了，不太明显的大多没发现。'],
    cant: '查不了：弓背或塌腰、脚跟抬起来、膝盖朝哪个方向。' },
  lunge: {
    place: '手机竖着放在你的<b>左边或右边</b>，离你 2 到 3 米，和腰一样高。',
    setup: ['手机竖着放在你的<b>左边或右边</b>，不要放在前面。离你 2 到 3 米，和腰差不多高。要能拍到你的<b>侧身</b>。', '原地弓步或往后退一步都可以，可以扶着椅子。'],
    checks: ['数次数', '蹲得不够低（前面那条腿）：会说「再蹲深一点」，和深蹲一样', '身子往前倾：比平时正确动作倾得多很多时会提醒'],
    cant: '查不了：膝盖左右晃、胯歪、膝盖有没有超过脚尖。' },
  plank: {
    place: '手机<b>横着</b>放在地上，在你的<b>左边或右边</b>，离你 2 米。',
    setup: ['手机<b>横着</b>放在地上或矮凳上，在你的<b>左边或右边</b>，离你 2 米左右。要能拍到你的<b>侧身</b>，就像图里小框「手机看到的画面」那样。', '用手肘撑或者手伸直撑都可以，膝盖着地也可以。'],
    checks: ['撑稳了才开始计时', '屁股太低或太高：和你的正确姿势差得明显时会提醒。<b>要先录正确姿势。</b>没录的话只计时。'],
    cant: '查不了：耸肩、含胸、胯往一边歪、头的位置。' },
};

const td = 'style="padding:4px 8px"';
S.en.evidence = `
  <p>The phone camera finds your shoulders, hips, knees and ankles, and counts your reps. First, record a few <b>good reps of your own</b> while your coach watches. After that, each rep is compared with them. It only speaks up when the difference is big. Everything stays on this phone. No video is sent anywhere.</p>
  <ul>
    <li><b>Finding the body</b>: it uses a free tool from Google (MediaPipe). Studies found it can be off by about 9 to 15 degrees at the knee, so it only speaks up when you are off by <b>more than 15 degrees</b>.</li>
    <li><b>Compared with yourself</b>: your coach says what is right for you first. In our tests, the "right" plank of different people was very different, so one rule for everyone would give many wrong reminders.</li>
    <li><b>How we tested</b>: with a public set of exercise videos from a university study (4 people, with an expert marking each rep right or wrong). We set it up using 2 of the people. Then we checked it on the other 2, who were not used for setup. Their results:</li>
  </ul>
  <div class="scroll"><table style="border-collapse:collapse;font-size:14px;min-width:480px">
    <tr><th style="text-align:left;padding:4px 8px">What it checks</th><th ${td}>Good reps it wrongly warned about</th><th ${td}>Mistakes it noticed</th></tr>
    <tr><td ${td}>Counting reps (phone at the side)</td><td colspan="2" ${td}>Squat 69 of 69, lunge 63 of 63</td></tr>
    <tr><td ${td}>Squat: knees falling inward (phone in front)</td><td ${td}>0%</td><td ${td}>about 6 in 10</td></tr>
    <tr><td ${td}>Squat: knees too far forward (after recording good form)</td><td ${td}>0%</td><td ${td}>not tested, the expert did not mark this mistake in the videos. It did speak up in 22 of 26 reps marked as leaning forward</td></tr>
    <tr><td ${td}>Squat: not low enough (after recording good form)</td><td ${td}>2 of 24</td><td ${td}>21 of 22</td></tr>
    <tr><td ${td}>Lunge: not low enough (after recording good form)</td><td ${td}>0%</td><td ${td}>3 in 4</td></tr>
    <tr><td ${td}>Plank: hips too low or too high</td><td ${td}>0%</td><td ${td}>about half</td></tr>
    <tr><td ${td}>Squat: leaning forward</td><td ${td}>0%</td><td ${td}>2 of 26. In a second public set (17 people): 10 of 10 with very deep leaning</td></tr>
    <tr><td ${td}>Lunge: leaning forward</td><td ${td}>almost never</td><td ${td}>not tested, the videos had no such mistakes</td></tr>
  </table></div>
  <p class="muted">In short: it seldom warns by mistake, but it misses some problems. It is a helper, not a coach. The people in the test videos were young. For older people, use the "Coach: Right / Problem" buttons after each rep to see how well it works for you. It cannot see a rounded or arched back.</p>
  <p class="muted">Sources: BlazePose (Bazarevsky 2020); JMIR 2026, BlazePose compared with a hand measuring tool; EC3D (Zhao and others, ACCV 2022); Pose Trainer (Chen and Yang 2018); PoseRAC (2023); FormCoach (2025); squats for older adults, PMC11587132.</p>
  <p class="muted">The person in the example: the squat movement is averaged from recordings of 6 people by Dai Zhiqiang, <a href="https://zenodo.org/records/18859797">Zenodo 18859797</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, with changes. The body is from the Blender Studio Human Base Meshes by Dan Ulrich (CC0).</p>`;
S.zh.evidence = `
  <p>手机摄像头会找到你的肩、胯、膝盖和脚踝，帮你数次数。先请教练看着，录几次<b>你自己的正确动作</b>。以后每一次都和它比，差得多了才出声提醒。所有东西都只在这台手机里，视频不会传出去。</p>
  <ul>
    <li><b>怎么找到身体</b>：用的是 Google 的免费工具（MediaPipe）。研究发现它看膝盖角度可能差 9 到 15 度，所以只有差<b>超过 15 度</b>才提醒。</li>
    <li><b>和自己比</b>：先由教练说什么对你是正确的。我们测试时发现，不同人"正确"的平板支撑差别很大，所有人用一个标准，会经常提醒错。</li>
    <li><b>怎么测试的</b>：用了一所大学公开的练习视频（4 个人，每一次动作都有专家标了对错）。用其中 2 个人来调整，再用另外 2 个没用过的人来检查。下面是这 2 个人的结果：</li>
  </ul>
  <div class="scroll"><table style="border-collapse:collapse;font-size:14px;min-width:480px">
    <tr><th style="text-align:left;padding:4px 8px">查什么</th><th ${td}>做对了却被提醒</th><th ${td}>做错了被发现</th></tr>
    <tr><td ${td}>数次数（手机在侧面）</td><td colspan="2" ${td}>深蹲 69 次全数对，弓步 63 次全数对</td></tr>
    <tr><td ${td}>深蹲：膝盖往里倒（手机在前面）</td><td ${td}>0%</td><td ${td}>大约 10 次发现 6 次</td></tr>
    <tr><td ${td}>深蹲：膝盖太往前（录了正确动作）</td><td ${td}>0%</td><td ${td}>没测试过，专家没有在视频里标这种错误。标成身子往前倾的 26 次里，它提醒了 22 次</td></tr>
    <tr><td ${td}>深蹲：蹲得不够低（录了正确动作）</td><td ${td}>24 次里 2 次</td><td ${td}>22 次里 21 次</td></tr>
    <tr><td ${td}>弓步：蹲得不够低（录了正确动作）</td><td ${td}>0%</td><td ${td}>4 次发现 3 次</td></tr>
    <tr><td ${td}>平板：屁股太低或太高</td><td ${td}>0%</td><td ${td}>大约一半</td></tr>
    <tr><td ${td}>深蹲：身子往前倾</td><td ${td}>0%</td><td ${td}>26 次里 2 次。另一组公开数据（17 个人）里，倾得很厉害的 10 次全发现</td></tr>
    <tr><td ${td}>弓步：身子往前倾</td><td ${td}>几乎没有</td><td ${td}>没测试过，视频里没有这种错误</td></tr>
  </table></div>
  <p class="muted">简单说：它很少提醒错，但有些问题会看不出来。它只是帮手，不能代替教练。测试视频里都是年轻人。年纪大的人，可以在每次动作后面点"教练：对 / 有问题"，看看它对你准不准。它看不到弓背或塌腰。</p>
  <p class="muted">参考：BlazePose（Bazarevsky 2020）；JMIR 2026，BlazePose 和量角器比较；EC3D（Zhao 等，ACCV 2022）；Pose Trainer（Chen 和 Yang 2018）；PoseRAC（2023）；FormCoach（2025）；老年人深蹲，PMC11587132。</p>
  <p class="muted">示范的人：深蹲动作取自 Dai Zhiqiang 公开的录制数据（6 个人的平均，有改动），<a href="https://zenodo.org/records/18859797">Zenodo 18859797</a>，<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>。身体模型来自 Blender Studio Human Base Meshes，作者 Dan Ulrich（CC0）。</p>`;
