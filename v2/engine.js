// 공공 팀장으로 산다는것.... Standalone ES module. All mutable run data lives in state.
const SHIFT = 120000;
const RULES = {
  normal:    { first: 10, opening: 2, window: 36000, stress:  5, trust: 90, budget: 100, rest: 36 },
  hard:      { first: 12, opening: 3, window: 30000, stress: 10, trust: 80, budget:  82, rest: 27 },
  nightmare: { first: 14, opening: 3, window: 26000, stress: 16, trust: 72, budget:  76, rest: 22 }
};

// Each line is one situation, its three concrete interventions and its review payoff.
// A follow-up has no next key, so even an emergency fix can only branch once.
function item(team, level, next, title, detail, quick, check, share, payoff) {
  return { team, level, next, title, detail, quick, check, share, payoff };
}
const OFFICE = {
  file: item('문서', 2, 'reply', '붙임은 식단표',
    '“붙임 1을 열면 오늘의 국이 나옵니다.” 회의 자료가 급식표로 바뀌었다.',
    '발송 보류', '붙임 대조', '정본 찾기', '안건에서 미역국을 건져 냈다.'),
  privacy: item('자료', 3, 'copies', '가림막이 투명해',
    '“검은 칸을 옮기니까 밑에 글자가요!” 공개 전 미리보기에서 가림막이 밀린다.',
    '게시 차단', '가림 검증', '사본 점검', '빈칸을 아무리 끌어도 빈칸이다.'),
  cost: item('자료', 3, 'sum', '영 하나의 야망',
    '“연필 한 자루에 예산이 다 들어가요.” 단가 끝에 영이 무임승차했다.',
    '집행 보류', '단가 재계산', '견적 대조', '연필이 건물 가격에서 내려왔다.'),
  deputy: item('문서', 2, 'route', '대결의 결투',
    '“둘 다 대신 결재하신대요.” 대결자 변경 전후 명단이 한 줄에 섰다.',
    '상신 중지', '대결표 확인', '변경표 정리', '결투 없이 결재선이 한 줄로 섰다.'),
  print: item('운영', 1, 'queue', '복합기 국수집',
    '“한 부만 눌렀는데 종이가 면처럼 나와요.” 인쇄 대기열에 111부가 걸렸다.',
    '출력 정지', '대기열 정리', '급지함 점검', '주방 마감. 오늘의 종이 면은 품절!'),
  meeting: item('일정', 1, 'room', '회의실 쟁탈전',
    '“같은 방에 두 회의가 와요.” 예약표 양쪽 모두 선착순 1등이다.',
    '입장 안내', '예약 재배치', '빈방 찾기', '회의실은 그대로인데 회의가 쏙 들어갔다.'),
  rows: item('자료', 2, 'sum', '열만 혼자 정렬',
    '“물품명만 가나다순으로 했어요.” 의자가 2그램이고 클립은 80킬로다.',
    '편집 잠금', '행 묶음 복원', '원장 대조', '클립은 다시 종이를 들 수 있게 됐다.'),
  deadline: item('일정', 3, 'room', '어제가 마감일',
    '“내일까지라던 메모가 그제 거였어요.” 제출함에 모래시계만 돈다.',
    '지연 알림', '재접수 협의', '누락분 수합', '접수증을 받았다. 달력도 한숨 돌린다.'),
  ai: item('문서', 3, 'reply', 'AI의 상상 근거',
    '“제0조에 따르면…” AI 초안이 존재하지 않는 「우산맑음법」을 인용했다.',
    '인용 제외', '원문 대조', '출처 찾기', '상상 속 법은 동화 코너로 옮겼다.'),
  approval: item('문서', 2, 'route', '결재선 회전문',
    '“올렸더니 제게 돌아왔어요.” 기안자와 최종 결재 칸이 자리를 바꿨다.',
    '문서 회수', '권한 재확인', '경로 점검', '문서가 마침내 회전문을 탈출했다.'),
  mic: item('운영', 1, 'queue', '마이크 네쌍둥이',
    '“들리세요, 세요, 세요, 세요?” 노트북 네 대가 서로를 중계한다.',
    '일괄 음소거', '입력 분리', '장비 교체', '한 사람이 딱 한 번 말한다. 기립 박수!'),
  date: item('일정', 2, 'room', '달력 밖 초대장',
    '“2월 30일에 뵙겠습니다!” 초대장이 달력에 없는 날을 선점했다.',
    '초대 취소', '일정 재확정', '참석일 조사', '드디어 달력에 동그라미를 칠 수 있다.'),
  link: item('자료', 3, 'copies', '링크가 활짝',
    '“문 하나만 열려다가 벽이 사라졌어요.” 공유 범위가 폴더 전체로 잡혔다.',
    '공유 중지', '권한 재설정', '범위 점검', '필요한 문 하나에만 손잡이를 달았다.'),
  stamp: item('운영', 2, 'queue', '거꾸로 찍힌 쾅',
    '“도장만 물구나무를 섰어요.” 자동 날인기의 시험지가 앞뒤로 뒤집혔다.',
    '기계 정지', '방향 교정', '시험지 분류', '종이도 도장도 똑바로 출근했다.'),
  notice: item('문서', 1, 'reply', '안내문 속 혼잣말',
    '“제목이 ‘여기 뭐 쓰지?’로 나가요!” 미리보기 첫 줄에 초안 메모가 남았다.',
    '게시 보류', '메모 전수검토', '제목 교정', '안내문이 드디어 자신 있게 안내한다.'),
  bus: item('일정', 2, 'room', '버스가 둘 다 출발',
    '“돌아오는 차도 출발지에서 기다린대요.” 왕복 배차표가 복사 붙여넣기다.',
    '출발 보류', '노선 재조정', '차량 확인', '돌아오기 버튼이 생겼다.'),
  scan: item('운영', 1, 'queue', '백지의 대작',
    '“마흔 쪽 전부 여백의 미예요.” 스캐너가 종이 뒷면만 성실하게 읽었다.',
    '전송 취소', '양면 재스캔', '원본 정리', '한 장 넘길 때마다 글자가 나온다!'),
  percent: item('자료', 2, 'sum', '달성률 만 퍼센트',
    '“목표를 백 번 넘겼네요?” 백분율 칸에 또 곱하기 백을 걸었다.',
    '배포 보류', '산식 검산', '표본 대조', '그래프가 천장을 뚫고 돌아왔다.')
};

// Ten new incidents are distributed across the existing slots, not layered on top.
const UPSTREAM = {
  returned: item('문서', 2, 'route', '반려 사유도 반려',
    '“조금 더 구체적으로요.” 반려 사유를 구체적으로 부탁드리니 같은 답이 왔다.',
    '보완 순서 협의', '쟁점 확인·기록', '전후표 작성', '“조금”이 드디어 수정 항목 두 개가 됐다.'),
  instant: item('일정', 3, 'room', '지금 보고의 시차',
    '“회의 시작 전에 한 장만요.” 달력을 보니 회의는 이미 시작했다.',
    '요점 먼저 보고', '범위·시한 확인', '수치 취합', '자료를 기다려 주는 5분도 회의록에 넣었다.'),
  rule: item('자료', 2, 'sum', '분모가 바뀐 아침',
    '“어제까지는 건수, 오늘부터는 인원으로.” 방금 뽑은 그래프가 낯을 가린다.',
    '잠정치 표시', '변경 근거 기록', '환산표 대조', '서로 다른 두 기준에 날짜표를 붙였다.'),
  priority: item('일정', 1, 'room', '최우선이 세 개',
    '“가장 먼저 해 주세요.” 같은 말이 세 부서에서 동시에 도착했다.',
    '중간 일정 공유', '우선순위 확정', '일정표 정리', '1등 세 명에게 드디어 출발 순서가 생겼다.')
};
const SUPPORT = {
  vacancy: item('운영', 2, 'queue', '지원 인력은 빈칸',
    '“증원은 다음 회의에서 검토합니다.” 오늘 당직표의 빈칸이 의자를 지킨다.',
    '필수 업무 선별', '공백 시간 기록', '교대 지원 요청', '빈칸을 숫자로 바꾸자 한 시간씩 손을 보탰다.'),
  legacy: item('운영', 2, 'queue', '저장 중인 채로 봄',
    '“저장 중 99%입니다.” 기다리다 달력 한 장을 넘길 기세다.',
    '작업 보류 공지', '복구본 확인', '전산 지원 요청', '마지막 1%가 돌아왔다. 저장 한 번에 박수 세 번.'),
  freeze: item('자료', 3, 'sum', '예산의 겨울잠',
    '“이번 달 추가 집행은 동결입니다.” 교체할 장비만 뜨겁게 돌아간다.',
    '구매 일정 조정', '필수 소요 기록', '공용 장비 요청', '집행은 멈추고 공용 장비 대여표를 열었다.'),
  license: item('운영', 1, 'queue', '쓸 수 있는 자리 한 칸',
    '“동시 사용은 한 자리만 됩니다.” 네 명의 작업이 차례로 번호표를 뽑았다.',
    '순번 공유', '사용 구간 조정', '추가 좌석 요청', '자리 하나에도 시간표가 생겼다.')
};
const DRAFTS = {
  memo: item('문서', 2, 'reply', '본문은 다음 장에',
    '“양식 따라 썼는데요.” 보고서가 표지와 목차를 지나 곧장 끝인사를 한다.',
    '초안 표시', '근거 함께 검토', '본문 보완', '목차의 약속을 본문이 지켰다.'),
  blank: item('자료', 1, 'sum', '빈칸과 영의 차이',
    '“미회신 칸은 0으로 채웠어요.” 안 온 답장이 실적이 되어 버렸다.',
    '집계 보류', '누락 기준 교육', '회신 재확인', '모르는 값은 모른다고 쓸 칸을 만들었다.')
};
const CASES = { ...OFFICE, ...UPSTREAM, ...SUPPORT, ...DRAFTS };
function sourceOf(key) {
  if (UPSTREAM[key] || key === 'route') return 'upstream';
  if (SUPPORT[key] || key === 'queue') return 'infrastructure';
  return 'team';
}

// A single result line per choice. No recurring reminder timers.
const OUTCOMES = {
  returned: ['보완 순서만 합의했다. 빨간 펜이 잠시 멎었다.', '전후표 완성. 마지막 한 줄은 팀장 몫이다.'],
  instant: ['핵심만 먼저 전달했다. 한 장은 아직 백지다.', '수치 도착! 설명할 사람은 역시 팀장이다.'],
  rule: ['잠정치 꼬리표를 달았다. 분모는 회의 중이다.', '두 기준을 나란히 적자 표가 두 배로 넓어졌다.'],
  priority: ['세 곳에 예상 시각을 보냈다. 시계가 셋이다.', '일정표를 받았다. 겹친 칸이 진하게 빛난다.'],
  vacancy: ['필수 업무부터 남겼다. 나머지는 내일과 면담.', '증원은 보류. 이웃 팀과 한 시간씩 교대한다.'],
  legacy: ['작업은 잠시 정지. 99%는 계속 근무 중이다.', '전산 담당이 예비 단말을 연결했다. 100%!'],
  freeze: ['교체일을 미뤘다. 장비 옆에 부채를 놓았다.', '구매는 동결. 공용 장비를 빌려 한숨 돌렸다.'],
  license: ['순번표를 돌렸다. 첫 번째는 5분만 쓰기로.', '빈 이용 시간을 나눠 받았다. 좌석은 여전히 하나.'],
  memo: ['초안 도장을 찍었다. 목차의 꿈은 다음 판에.', '본문 초안 도착! 이제 표지보다 길다.'],
  blank: ['합계를 잠시 가렸다. 빈칸이 오해를 벗었다.', '회신 확인 완료. 숫자 0과 빈칸이 각자 자리를 찾았다.']
};

const DAYS = [
  { pressure: 38, support: 74, briefing: '보고 시한부터 확인하고 초안을 함께 살펴보세요.' },
  { pressure: 54, support: 50, briefing: '지원 인력이 미승인됐어요. 교대 지원과 우선순위를 정하세요.' },
  { pressure: 68, support: 34, briefing: '보고는 당겨지고 장비는 부족해요. 결재 근거와 지원 요청이 먼저예요.' }
];

const FOLLOW = {
  reply: item('문서', 2, null, '답장에 답장에 답장',
    '“그래서 어떤 게 최종이죠?” 정정 안내를 기다리는 답장이 줄을 섰다.',
    '수신 확인', '정본 재안내', '문의 취합', '진짜 최종본에 드디어 마침표를 찍었다.'),
  copies: item('자료', 3, null, '사본의 숨바꼭질',
    '“원본은 닫았는데 복사본이 손들어요.” 미리보기용 사본도 점검해야 한다.',
    '접근 차단', '사본 전수확인', '목록 수합', '숨은 사본까지 모두 찾아 문을 잠갔다.'),
  sum: item('자료', 2, null, '합계의 반란',
    '“고친 숫자를 합계가 몰라요.” 옛 자료를 읽는 요약표가 한 장 더 있다.',
    '집계 중단', '참조 재연결', '잔액 검산', '가로로 더해도 세로로 더해도 같다.'),
  route: item('문서', 2, null, '반송 도장 열전',
    '“옛 결재선이 서식에 살아요.” 저장된 양식이 변경 전 경로를 불러왔다.',
    '서식 잠금', '경로 일괄수정', '양식 수합', '다음 문서에는 지름길을 달아 줬다.'),
  queue: item('운영', 2, null, '대기표 뽑으세요',
    '“멈춘 동안 줄이 복도까지 왔어요.” 장비를 기다리는 일감이 쌓였다.',
    '순번 배부', '처리 순서 조정', '예비기 배치', '복도가 다시 걸어 다닐 만하다.'),
  room: item('일정', 2, null, '달력의 도미노',
    '“그럼 다음 순서는요?” 바뀐 일정이 뒤의 일정까지 밀어냈다.',
    '변경 예고', '시간표 재편', '참석자 안내', '마지막 도미노를 손가락으로 멈췄다.')
};

const STAFF = [
  { id: 'clip', name: '클립', x: 5, y: 5, style: 'mint', team: '문서' },
  { id: 'dot', name: '도트', x: 18, y: 5, style: 'blue', team: '자료' },
  { id: 'bean', name: '콩알', x: 5, y: 10, style: 'amber', team: '운영' },
  { id: 'bell', name: '방울', x: 18, y: 10, style: 'pink', team: '일정' }
];
const SPOTS = [
  [8, 8], [14, 8], [11, 5], [3, 5], [20, 5], [11, 10],
  [3, 10], [20, 10], [7, 2], [16, 2], [7, 13], [16, 13],
  [2, 7], [21, 8], [8, 6], [15, 9]
];

function office() {
  const blocked = [];
  for (const top of [3, 11]) {
    for (const left of [3, 10, 17]) {
      for (let x = left; x < left + 4; x++) blocked.push([x, top], [x, top + 1]);
    }
  }
  for (const x of [6, 7, 16, 17]) blocked.push([x, 7], [x, 8]);
  return { width: 24, height: 16, blocked };
}

// A day's deck is drawn before play. Fixing a problem never rerolls the next one.
function plan(seed, day, rules) {
  let word = seed ^ Math.imul(day, 0x9e3779b9);
  function draw(n) {
    word = (word + 0x6d2b79f5) | 0;
    let t = Math.imul(word ^ (word >>> 15), word | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n);
  }
  const count = rules.first + 2 * (day - 1);
  const drawFrom = deck => deck.splice(draw(deck.length), 1)[0];
  const above = Object.keys(UPSTREAM);
  const support = Object.keys(SUPPORT);
  const drafts = Object.keys(DRAFTS);
  const tasks = Object.keys(OFFICE);
  // Every shift opens with three perspectives. Normal's third call is delayed.
  const intro = [drawFrom(above), drawFrom(drafts), drawFrom(support)];
  const deck = [];
  for (let j = 0; j < day; j++) deck.push(drawFrom(above), drawFrom(support));
  while (deck.length + intro.length < count) deck.push(drawFrom(tasks));
  const events = [];
  const opening = rules.opening;
  // Paired arrivals create a mid-shift rush without crowding the final seconds.
  const waves = count - opening - 2;
  const pairs = [opening + Math.ceil(waves / 3), opening + 1 + Math.ceil(waves * 2 / 3)];
  let wave = 0;
  for (let i = 0; i < count; i++) {
    if (i >= opening && !pairs.includes(i)) wave++;
    const key = intro[i] ?? drawFrom(deck);
    const spot = i < opening ? i : draw(SPOTS.length);
    const severity = Math.min(3, CASES[key].level + (i >= count - day ? 1 : 0));
    events.push({ key, spot, severity, at: Math.round(102 * wave / waves) * 1000 });
  }
  return events;
}

const FOLLOW_DELAY = 7000;
const LAST_QUICK = SHIFT - 12000 - FOLLOW_DELAY;

// Deltas are clipped to today's structural limits before the UI quotes a price.
// Left to right: immediate priority, documented review, assisted action.
const EFFECTS = {
  upstream:       [[-5, 0], [-20, 0], [ 3, -3]],
  infrastructure: [[ 0,-8], [  0, 8], [ 0, 18]],
  team:           [[ 6, 0], [ -3, 0], [ 0, -3]]
};
const METER_NAMES = {
  stress: '스트레스', trust: '신뢰', budget: '예산', backlog: '밀린 일',
  upstreamPressure: '압박', infrastructure: '여력'
};
function describe(s, key, severity) {
  const e = CASES[key] || FOLLOW[key];
  const source = sourceOf(key);
  const trained = s.trained.includes(e.team);
  const constrained = s.meters.infrastructure <= 35;
  const follow = e.next && severity === 3;
  const late = follow && s.elapsed > LAST_QUICK;
  const cost = (trained ? 5 : 9) + severity + (constrained ? 2 : 0);
  const trustCost = severity === 3 ? 12 : 2 * severity;
  const quickDebt = 3 + 3 * severity + (late ? 8 : 0);
  function option(id, label, seconds, stress, trust, budget, backlog, note, [pressure, help]) {
    const changes = { stress, trust, budget, backlog };
    const { upstreamPressure, infrastructure } = s.meters;
    changes.upstreamPressure = Math.min(100 - upstreamPressure,
      Math.max(s.limits.pressureFloor - upstreamPressure, pressure));
    changes.infrastructure = Math.min(s.limits.infrastructureCap - infrastructure,
      Math.max(-infrastructure, help)) || 0;
    const parts = [seconds + '초'];
    for (const [k, value] of Object.entries(changes)) {
      if (value) parts.push(METER_NAMES[k] + (value > 0 ? '+' : '') + value);
    }
    if (note) parts.push(note);
    return { id, label, description: parts.join(' · '), costMs: seconds * 1000, changes };
  }
  const [urgent, record, assist] = EFFECTS[source];
  return [
    option('triage', (source === 'upstream' ? '조율' : '응급') + ' · ' + e.quick, 1,
      severity, -trustCost, 0, quickDebt, late ? '마감 정리 포함' : follow ? '7초 뒤 후속' : '', urgent),
    option('review', '검토 · ' + e.check, 4 + severity + Number(constrained),
      1 + 3 * severity, 4, 0, -8, trained ? '' : e.team + ' 교육', record),
    option('delegate', (source === 'infrastructure' ? '지원' : '분담') + ' · ' + e.share,
      trained ? 2 : 3, -4, 0, -cost, trained ? -2 : 4, trained ? '숙련' : '', assist)
  ];
}

function refresh(s) {
  s.incidents = s.incidents.map(i => ({ ...i, choices: describe(s, i.key, i.severity) }));
}

function log(s, text) {
  s.log = [...s.log.slice(-23), { text, time: s.elapsed }];
}

function change(s, deltas) {
  const m = { ...s.meters };
  for (const [key, value] of Object.entries(deltas)) {
    m[key] = Math.max(0, Math.min(100, m[key] + value));
  }
  s.meters = m;
}

function checkLoss(s) {
  const m = s.meters;
  const reason = m.stress >= 100 ? '스트레스 한계! 오늘은 팀장도 충전이 필요해요.'
    : m.trust <= 0 ? '신뢰 소진! 정정 안내부터 다시 맞춰 봐요.'
    : m.budget <= 0 ? '예산 소진! 분담 전에 함께 검토해 봐요.'
    : m.backlog >= 100 ? '일감이 천장까지! 검토로 밀린 일을 줄여 봐요.' : '';
  if (reason) {
    s.phase = 'lost';
    log(s, reason);
  }
}

function arrive(s, { key, severity, spot }) {
  const e = CASES[key] || FOLLOW[key];
  const source = sourceOf(key);
  const rushed = s.meters.upstreamPressure >= 65;
  const windowMs = RULES[s.difficulty].window - (severity - 1) * 4000
    - (s.day - 1) * 1500 - (rushed ? 3000 : 0);
  const remainingMs = Math.min(windowMs, SHIFT - s.elapsed);
  // Cyclic fallback also prevents follow-ups from hiding another marker.
  const [x, y] = [...SPOTS.slice(spot), ...SPOTS.slice(0, spot)].find(
    ([x, y]) => !s.incidents.some(i => i.x === x && i.y === y)
  );
  const person = STAFF.find(p => p.team === e.team);
  const speaker = source === 'upstream' ? '결재선' : source === 'infrastructure' ? '지원 창구' : person.name;
  const problem = {
    id: s.day + '-' + (++s.serial), x, y, title: e.title,
    detail: speaker + ' · ' + e.detail, severity, remainingMs, source, team: e.team,
    choices: describe(s, key, severity), key
  };
  s.incidents = [...s.incidents, problem];
  log(s, (e.next ? speaker + ' · ' : '후속 · ') + e.title);
}

function dispatch(s) {
  while (s.queue.length && s.queue[0].at <= s.elapsed) {
    const first = s.queue[0];
    s.queue = s.queue.slice(1);
    arrive(s, first);
  }
}

function start(s) {
  s.player = { x: 11, y: 8 };
  s.phase = 'playing';
  s.elapsed = 0;
  s.serial = 0;
  const shift = DAYS[s.day - 1];
  s.limits = { pressureFloor: 15 * s.day, infrastructureCap: 100 - 15 * s.day };
  s.briefing = shift.briefing;
  // Limited overnight recovery protects a rough run without erasing yesterday's debt.
  s.meters = { ...s.meters,
    upstreamPressure: Math.max(shift.pressure, s.meters.upstreamPressure - 20),
    infrastructure: Math.min(shift.support, s.meters.infrastructure + 14) };
  s.queue = plan(s.seed, s.day, RULES[s.difficulty]);
  log(s, s.day + '일차 · ' + s.briefing);
  dispatch(s);
  return s;
}

export function createGame(seed = 1, difficulty = 'hard') {
  if (typeof difficulty !== 'string' || !Object.hasOwn(RULES, difficulty)) difficulty = 'hard';
  const rules = RULES[difficulty];
  return start({
    seed: Number.isFinite(seed) ? seed >>> 0 : 1, difficulty, day: 1,
    meters: { stress: rules.stress, trust: rules.trust, budget: rules.budget, backlog: 0,
      upstreamPressure: 0, infrastructure: 100 },
    incidents: [], staff: STAFF.map(p => ({ ...p })), log: [],
    stats: { resolved: 0, failed: 0, delegated: 0 }, map: office(), trained: []
  });
}

export function move(state, dx, dy) {
  if (state.phase !== 'playing' || !Number.isInteger(dx) || !Number.isInteger(dy)
      || Math.abs(dx) + Math.abs(dy) !== 1) return state;
  const x = state.player.x + dx, y = state.player.y + dy;
  const { width, height, blocked } = state.map;
  if (x < 0 || y < 0 || x >= width || y >= height ||
      blocked.some(([a, b]) => a === x && b === y)) return state;
  return { ...state, player: { x, y } };
}

// Advance to each deadline or arrival in order, even during a long review.
// Only a fresh top-level copy may be passed to these internal mutating helpers.
function elapse(s, dt) {
  const end = Math.min(SHIFT, s.elapsed + dt);
  while (s.elapsed < end && s.phase === 'playing') {
    let next = Math.min(end, s.queue[0]?.at ?? SHIFT);
    for (const i of s.incidents) next = Math.min(next, s.elapsed + i.remainingMs);
    const step = next - s.elapsed;
    const crossedCutoff = s.elapsed <= LAST_QUICK && next > LAST_QUICK;
    s.elapsed = next;
    const active = [];
    let missed = 0;
    for (const i of s.incidents) {
      const left = i.remainingMs - step;
      if (left > 1e-7 && next < SHIFT) {
        active.push({ ...i, remainingMs: left });
      } else {
        missed++;
        const n = i.severity;
        change(s, { stress: 7 + 2 * n, trust: -6 - 4 * n, backlog: 12 + 4 * n, upstreamPressure: 7 });
        log(s, '마감 초과 · ' + i.title + ' → 밀린 일 +' + (12 + 4 * n));
      }
    }
    s.incidents = active;
    if (missed) s.stats = { ...s.stats, failed: s.stats.failed + missed };
    if (missed || crossedCutoff) refresh(s);
    checkLoss(s);
    if (s.phase === 'lost') break;
    dispatch(s);
    if (next === SHIFT) {
      s.phase = s.day === 3 ? 'won' : 'dayEnd';
      log(s, s.phase === 'won' ? '세 번의 퇴근 성공! 오늘은 팀장이 먼저 가요!'
        : s.day + '일차 퇴근! 수첩은 챙기고 긴장은 두고 가요.');
    }
  }
  return s;
}

export function tick(state, dtMs) {
  if (state.phase !== 'playing' || !Number.isFinite(dtMs) || dtMs <= 0) return state;
  return elapse({ ...state }, Math.min(250, dtMs));
}

export function resolve(state, incidentId, choiceId) {
  if (state.phase !== 'playing') return state;
  const event = state.incidents.find(i => i.id === incidentId);
  if (!event || Math.abs(event.x - state.player.x) + Math.abs(event.y - state.player.y) > 1) return state;
  const choice = event.choices.find(c => c.id === choiceId);
  if (!choice) return state;

  const s = { ...state, stats: { ...state.stats }, incidents: state.incidents.filter(i => i !== event) };
  const e = CASES[event.key] || FOLLOW[event.key];
  const result = OUTCOMES[event.key];
  const report = text => log(s, event.title + ' · ' + text);
  s.stats.resolved++;
  change(s, choice.changes);
  if (choiceId === 'review') {
    const first = !s.trained.includes(e.team);
    if (first) s.trained = [...s.trained, e.team];
    report(e.payoff + (first ? ' [' + e.team + ' 숙련]' : ''));
  } else if (choiceId === 'delegate') {
    s.stats.delegated++;
    if (result) report(result[1]);
    else if (event.source === 'infrastructure') report('“일단 같이 쓸 몫은 확보했어요!”');
    else if (event.source === 'upstream') report('“근거표부터 챙겼어요. 최종 확인 부탁해요.”');
    else report(s.trained.includes(e.team) ? '“수첩 보고 끝냈어요!”' : '“둘이 같이 확인했어요!”');
  } else if (e.next && event.severity === 3) {
    const due = s.elapsed + FOLLOW_DELAY;
    if (s.elapsed <= LAST_QUICK) {
      const spot = SPOTS.findIndex(([x, y]) => x === event.x && y === event.y);
      s.queue = [...s.queue, { at: due, key: e.next, severity: FOLLOW[e.next].level,
        spot: (spot + 5) % SPOTS.length }].sort((a, b) => a.at - b.at);
      report('7초 뒤 ' + FOLLOW[e.next].title);
    } else {
      // Don't issue a follow-up too late to reach. Book its work instead.
      report('퇴근 전 정리로 밀린 일 +8 포함');
    }
  } else {
    report(result?.[0] ?? '“급한 불은 껐어요. 뒷정리가 남았지만!”');
  }
  refresh(s);
  checkLoss(s);
  return elapse(s, choice.costMs);
}

export function advanceDay(state) {
  if (state.phase !== 'dayEnd' || state.day >= 3) return state;
  const s = { ...state, day: state.day + 1 };
  const rest = RULES[s.difficulty].rest;
  change(s, { stress: -rest, budget: rest, backlog: -12, trust: 4 });
  return start(s);
}
