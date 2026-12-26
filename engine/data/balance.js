// 게임 수치의 유일한 출처. 값을 바꾸면 `node scripts/compare-strategies.js`로 다시 비교한다.

export const WEEKS = 12;
export const SLOTS = 3;
export const TOTAL_TURNS = WEEKS * SLOTS;
export const REVIEW_WEEKS = [4, 8, 12];
export const SLOT_LABELS = ['', '월요일', '수요일', '금요일'];

// 지표의 상한. 0..100 지표는 여기에 없으면 100이다.
export const LIMITS = { backlog: 200, reworkHours: 2000 };

export const DIFFICULTIES = [
  {
    id: 'first', label: '첫 부서', description: '추천 선택이 표시되고 들어오는 일과 기한 압박이 적습니다.',
    ap: 12, stamina: 86, arrival: 0.88, drain: 0.84, deadline: 0.75, odds: 0.05, error: 0.92,
    secondEvent: 0.26, issueDelay: 3, harm: 0.8, guide: true
  },
  {
    id: 'normal', label: '보통', description: '12주 동안 업무, 사람, 체력을 함께 관리합니다.',
    ap: 12, stamina: 78, arrival: 1.0, drain: 1.0, deadline: 1.0, odds: 0, error: 1.0,
    secondEvent: 0.38, issueDelay: 0, harm: 1.0, guide: false
  },
  {
    id: 'audit', label: '감사 시즌', description: '행동 포인트가 10으로 줄고 기한과 점검 압박이 커집니다.',
    ap: 10, stamina: 74, arrival: 1.03, drain: 1.05, deadline: 1.2, odds: -0.04, error: 1.05,
    secondEvent: 0.5, issueDelay: -1, harm: 1.15, guide: false
  }
];

export const MODES = [
  { id: 'basic', label: '기본', description: '이력서 10장 가운데 시드가 정한 3명을 배정합니다. 팀장에게 선발권은 없습니다.', teamSize: [3, 3] },
  { id: 'sandbox', label: '샌드박스', description: '10명 가운데 1~4명을 직접 골라 배정합니다.', teamSize: [1, 4] }
];

export const START_DEPT = {
  trust: 50, accuracy: 72, timeliness: 74, process: 12, automation: 0,
  complaintRisk: 18, breachRisk: 22, backlog: 4, reworkHours: 0
};

// 접근 방식별 기본값. base는 성공 기준 확률, root는 근본 조치 정도(재발 방지).
export const APPROACHES = {
  guide: { label: '단계별 인수인계', group: 'teach', ap: 3, hours: 2.5, base: 0.6, skillWeight: 0.25, root: 0.6, stamina: 2.0 },
  train: { label: '교육', group: 'teach', ap: 4, hours: 3, base: 0.6, skillWeight: 0.22, root: 0.62, stamina: 1.4 },
  process: { label: '절차·양식 개선', group: 'system', ap: 4, hours: 3, base: 0.6, skillWeight: 0.16, root: 0.74, stamina: 1.4 },
  direct: { label: '팀장 직접 처리', group: 'work', ap: 4, hours: 3.5, base: 0.84, skillWeight: 0, root: 0.08, stamina: 4.2 },
  delegate: { label: '위임', group: 'work', ap: 1, hours: 0.5, base: 0.5, skillWeight: 0.85, root: 0.2, stamina: 0 },
  talk: { label: '대화', group: 'people', ap: 2, hours: 1, base: 0.62, skillWeight: 0.2, root: 0.38, stamina: 1.0 },
  safety: { label: '중단·확인·보고', group: 'system', ap: 2, hours: 1.5, base: 0.82, skillWeight: 0.15, root: 0.36, stamina: 1.8 },
  approve: { label: '조기 승인', group: 'shortcut', ap: 0, hours: 0.2, base: 0.4, skillWeight: 0.35, root: 0, stamina: 0 },
  scold: { label: '질책', group: 'shortcut', ap: 1, hours: 0.5, base: 0.44, skillWeight: 0.1, root: 0.1, stamina: 1.2 },
  recover: { label: '회복', group: 'rest', ap: 2, hours: 1, base: 0.78, skillWeight: 0, root: 0.2, stamina: 0 },
  ask: { label: '도움 요청', group: 'work', ap: 2, hours: 1, base: 0.58, skillWeight: 0.12, root: 0.24, stamina: 0.8 },
  defer: { label: '미룸', group: 'shortcut', ap: 0, hours: 0, base: 0.36, skillWeight: 0.3, root: 0, stamina: 0 }
};

export const GROUP_LABELS = { people: '사람', teach: '가르치기', system: '제도', work: '일 처리', rest: '쉬기', shortcut: '지름길' };

// 행동 유형 × 접근 궁합. 성공 전망에 더하고, 습관이 바뀌는 속도에도 쓴다.
// 어떤 접근도 모든 유형에 최선이 아니도록 가로 합이 비슷하게 맞춰져 있다.
export const AFFINITY = {
  confident: { guide: -0.05, train: 0.12, process: 0.01, talk: 0.05, delegate: -0.08, scold: -0.12, ask: 0, safety: -0.03, recover: 0, direct: 0, approve: -0.05, defer: -0.04 },
  anxious: { guide: 0.13, train: -0.05, process: 0.05, talk: 0.08, delegate: -0.1, scold: -0.2, ask: 0.04, safety: 0.06, recover: 0.03, direct: 0, approve: 0.02, defer: -0.05 },
  minimal: { guide: 0, train: -0.05, process: 0.13, talk: 0.02, delegate: 0, scold: -0.05, ask: 0, safety: 0, recover: 0, direct: 0, approve: -0.04, defer: -0.06 },
  perfection: { guide: 0.04, train: 0.1, process: -0.06, talk: 0.08, delegate: 0.05, scold: -0.14, ask: 0.02, safety: 0.03, recover: 0.05, direct: 0, approve: 0.04, defer: 0 },
  speedy: { guide: -0.04, train: -0.01, process: 0.13, talk: 0, delegate: -0.02, scold: -0.05, ask: 0, safety: -0.04, recover: 0, direct: 0, approve: -0.08, defer: -0.05 },
  earnest: { guide: 0.11, train: 0.1, process: -0.05, talk: 0.03, delegate: -0.08, scold: -0.12, ask: 0.05, safety: 0.02, recover: 0.02, direct: 0, approve: -0.03, defer: -0.03 }
};

// 사건에서 고른 접근이 남기는 효과(성공 1, 절반 0.55, 실패 0.2를 곱한다).
// 위험·소진처럼 줄어야 좋은 값도 그대로 더한다(음수면 줄어듦).
export const EVENT_EFFECTS = {
  guide: { member: { practice: 3.0, review: 2.6, help: 2, efficacy: 2.2, feedback: 1 }, dept: { trust: 1.2 }, habit: -5, insight: 10 },
  train: { member: { skill: 4.4, practice: 1.4 }, team: { skill: 1.5 }, dept: { backlog: 0.8 }, habit: -4, insight: 5 },
  process: { team: { review: 0.5 }, dept: { process: 5.4 }, habit: -3, insight: 3 },
  direct: { member: { efficacy: -2.5 }, dept: { backlog: -1.2 }, habit: 0, insight: 2 },
  delegate: { member: { efficacy: 3, practice: 1.6, load: 6 }, dept: {}, habit: -1, insight: 4 },
  talk: { member: { burnout: -4, feedback: 2.5, help: 3, efficacy: 1.6 }, dept: { trust: 2 }, habit: -3, insight: 14 },
  safety: { member: { security: 2.6 }, dept: { breachRisk: -6, trust: 1, timeliness: -1.4 }, habit: -1, insight: 4 },
  approve: { member: {}, dept: { timeliness: 1.4, backlog: -1 }, habit: 1, insight: 1 },
  scold: { member: { practice: 0.5, efficacy: -5, feedback: -4, help: -6, burnout: 5 }, dept: { trust: -4 }, habit: 1, insight: 2 },
  recover: { member: { burnout: -10, efficacy: 1.4 }, dept: { trust: 1.6, backlog: 1.2 }, habit: -0.5, insight: 5 },
  ask: { member: { help: 1.5 }, dept: { backlog: -2, timeliness: 1 }, habit: -0.5, insight: 2 },
  defer: { member: {}, dept: {}, habit: 0.5, insight: 0 }
};

// 실패했을 때 사건 분류별로 나빠지는 값(중대도 배수를 곱한다).
export const HARM = {
  data: { accuracy: -2.4, reworkHours: 2.5, complaintRisk: 2 },
  doc: { accuracy: -1.6, timeliness: -1.5, reworkHours: 2 },
  approval: { breachRisk: 5, trust: -1, reworkHours: 2 },
  privacy: { breachRisk: 6, complaintRisk: 2 },
  civil: { complaintRisk: 6, trust: -1 },
  people: { trust: -3, memberBurnout: 4 },
  time: { timeliness: -3, backlog: 2 },
  boss: { stamina: -3, trust: -1.5, timeliness: -1 },
  money: { accuracy: -1.4, breachRisk: 2.5, reworkHours: 2.5 },
  tool: { backlog: 2, reworkHours: 2.5, breachRisk: 1.5 },
  crisis: { trust: -4, complaintRisk: 6, breachRisk: 4, stamina: -3 }
};
export const SEVERITY_SCALE = [0, 0.6, 1, 1.5];
export const SEVERITY_LABELS = ['', '가벼움', '주의', '중대'];
export const OUTCOME_SCALE = { success: 1, partial: 0.55, fail: 0.2 };
export const OUTCOME_LABELS = { success: '잘 풀림', partial: '절반의 성공', fail: '꼬임' };

// 주당 업무 흐름
export const WORK = {
  perMember: 2.48, base: 0.7,                 // 턴당 들어오는 일
  slotShare: [0, 1.3, 0.95, 0.75],            // 월·수·금 비중(평균 1)
  throughput: 2.62,                           // 1인 턴당 처리 기준량
  errorBase: 0.3, errorPractice: 0.0017, errorReview: 0.0011, errorProcess: 0.0013, errorFit: 0.0007,
  errorLoad: 0.0014, errorBurnout: 0.0016,
  catchBase: 0.2, catchReview: 0.0046, catchProcess: 0.0024,
  latePerTurn: 0.17,                          // 밀린 일 한 턴치마다 기한 안에 끝내는 비율이 줄어드는 정도
  accuracyPerEscape: 260, complaintPerEscape: 1.5,
  reworkCaught: 0.6, reworkEscaped: 1.6,
  breachBase: 56, breachSecurity: 0.62, breachProcess: 0.18, breachSensitivity: 14
};

export const LEAD = {
  drainBase: 0.9, drainPerAp: 0.5, drainBacklog: 0.022, drainComplaint: 0.012, drainAsk: 0.5,
  weekend: 5.2, perUnusedAp: 0.8
};

export const PEOPLE = {
  growthCeiling: 1.2,                         // 1.2 - 현재값/100 만큼 배운다
  naturalLearning: 0.34, weekendRest: 1.2,
  burnoutBase: 10, burnoutFrom: 40, burnoutPerLoad: 1.5, burnoutUp: 0.09, burnoutDown: 0.05,
  habitDrift: 0.25,
  loadBase: 12, loadPerRatio: 42, loadPull: 0.3  // 일 ÷ 처리량이 1이면 부하 목표는 54
};

// 관리 행동의 성공 기준. check가 없는 행동은 baseSimple을 쓴다.
export const MANAGE = {
  base: 0.72, baseSimple: 0.85, skillWeight: 0.4, partialBand: 0.2,
  scale: { success: 1, partial: 0.6, fail: 0.3 }
};
export const EVENT_PARTIAL_BAND = 0.18;
// 팀장이 직접 처리한 턴에는 그날 나가는 자료도 팀장이 본다.
export const DIRECT_ONCE = { error: 0.6, review: 0.15 };

// 같은 행동을 최근 다섯 턴 안에 되풀이했을 때 효과 배수
export const REPEAT_SCALE = [1, 0.7, 0.5, 0.35];

// 숨은 문제
export const ISSUES = {
  max: 9,
  leakChance: 0.5,                            // 위험한 선택이 크게 꼬였을 때 곧바로 비상 사건이 될 확률
  leaveOnApprove: 0.62,                       // 지름길이 '일단 넘어감'일 때 문제가 남을 확률
  quietDelay: [4, 9], loudDelay: [2, 4], failDelay: [3, 8],
  troubleChance: 0.6, unreadError: 0.16, escapeChance: 0.1,     // 지름길 행동, 밖으로 나간 오류 1건
  findBase: 0.045, findReview: 0.0013, findProcess: 0.0012, findHelp: 0.0008
};

// 지표 한 단위가 마지막 총점에서 몇 점이 되는지 잰 어림값: [끝까지 남는 몫, 남은 기간에 비례하는 몫].
// 판을 도중에 멈춰 그 지표만 조금 바꾸고 끝까지 다시 돌린 차이의 평균이다. 업무 정확도와 재작업 시간은 총점을 움직이지 않아 없다.
// 회고가 "어느 날을 다시 돌려 볼까"를 고를 때 쓴다. 회고에 적는 점수는 어림이 아니라 실제로 다시 돌린 값이다.
export const WORTH = {
  stamina: [0.06, 0.055], trust: [0.03, 0], timeliness: [0.01, 0], process: [0.04, 0.13], automation: [0, 0.18],
  complaintRisk: [-0.01, 0], breachRisk: [-0.002, -0.018], backlog: [-0.08, -0.4],
  practice: [0.03, 0.3], review: [0.045, 0.045], security: [0.05, 0], efficacy: [0.038, 0], feedback: [0.04, 0.03], help: [0.044, 0],
  load: [0, -0.03], burnout: [-0.03, -0.05], habit: [0, -0.03],
  fix: [0.025, 0.6]                           // 원인을 없앤 정도(0~1) × 겪은 횟수(4까지)
};
// 끝나지 않은 숨은 문제(중대도별), 끝내지 못한 중대사고, 그날로 운영이 끝남
export const WORTH_ISSUE = [0, -0.3, -0.6, -6];
export const WORTH_CRITICAL = -1;
export const WORTH_ENDED = -30;

// 멀리 미친 영향(ripples)의 무게. 양수는 좋은 소식, 음수는 나쁜 소식이고, 클수록 주간 보고가 먼저 말한다.
export const RIPPLE_WEIGHT = { explode: [0, -3, -6, -12], discover: 1.5, changed: 2, left: -16 };

// 위기 사건이 준비되는 기준
export const CRISIS = { complaintRisk: 75, breachRisk: 75, memberBurnout: 80, stamina: 18, backlogPerMember: 14, cooldown: 12 };
export const CRITICAL_LIMIT = 3;
// 위기를 안전하게 넘기면 원인이 된 지표가 내려간다.
export const CRISIS_RELIEF = { success: 32, partial: 20, fail: 8 };

// 월말 검수: 등급 기준과 효과
export const REVIEW_RULES = {
  good: { processedRate: 92, accuracy: 92 }, poor: { processedRate: 78, accuracy: 84 },
  effect: {
    good: { trust: 3, complaintRisk: -6, stamina: 3 },
    ok: {},
    poor: { trust: -2, backlog: 3, stamina: -3 }
  }
};

export const SCORE_WEIGHTS = { throughput: 0.25, accuracy: 0.25, improvement: 0.25, sustainability: 0.25 };
export const GRADES = [['S', 85], ['A', 76], ['B', 65], ['C', 50], ['D', 0]];
export const VICTORY_SCORE = 65;
