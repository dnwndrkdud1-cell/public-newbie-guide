// 한 턴의 업무 흐름과 사람의 변화.

import { ISSUES, LEAD, PEOPLE, RIPPLE_WEIGHT, WORK } from '../data/balance.js';
import { PEOPLE_TEXT } from '../data/feedback.js';
import { getContext } from './candidates.js';
import { orphanIssues, openIssue } from './issues.js';
import { growthRate, habitStage } from './ledger.js';
import { nextLine } from './lines.js';
import { teamFacts } from './rules.js';
import { difficultyOf, memberCapacity } from './schedule.js';
import { pick, rand, stochasticRound } from './rng.js';
import { clamp, fill, mean, sum } from './util.js';

const HABIT_BASE = 66;
const pull = (value, target, rate) => value + (target - value) * rate;

function errorRate({ m, c }, d, mods, once, D) {
  const s = m.stats;
  const habit = m.habit / HABIT_BASE;
  const raw = WORK.errorBase - s.practice * WORK.errorPractice - s.review * WORK.errorReview - d.dept.process * WORK.errorProcess
    - m.fit * WORK.errorFit + Math.max(0, s.load - 45) * WORK.errorLoad + s.burnout * WORK.errorBurnout
    + c.pattern.err * habit;
  return clamp(raw * mods.error * (once.error ?? 1) * D.error, 0.012, 0.5);
}

function catchRate({ m, c }, d, f, mods, once) {
  const team = (m.stats.review + f.avgReview) / 2;
  return clamp(WORK.catchBase + team * WORK.catchReview + d.dept.process * WORK.catchProcess
    - c.pattern.hide * (m.habit / HABIT_BASE) + mods.catch + (once.review ?? 0), 0.08, 0.95);
}

/** 들어온 일을 처리하고 오류를 만들고 잡아낸다. */
export function doWork(d, mods, once) {
  const D = difficultyOf(d.difficulty);
  const f = teamFacts(d);
  const w = d.internal.week;
  const arriving = d.current.workload.arriving;
  const caps = f.people.map((p) => memberCapacity(p, d) * mods.speed);
  const capacity = Math.max(0.5, sum(caps));
  const pool = d.dept.backlog + arriving;
  const done = Math.min(pool, stochasticRound(capacity, d.seed, 'work', d.turn));
  d.dept.backlog = clamp(pool - done, 0, 200);

  const wait = d.dept.backlog / capacity;   // 밀린 일을 끝내는 데 필요한 턴 수
  const onTimeRate = clamp(1.04 - WORK.latePerTurn * wait * D.deadline, 0.05, 1);
  const onTime = Math.min(done, stochasticRound(done * onTimeRate, d.seed, 'ontime', d.turn));

  let errors = 0;
  let caught = 0;
  let recurred = 0;
  let prevented = 0;
  let exposed = 0;
  f.people.forEach((p, i) => {
    const who = p.m.candidateId;
    const context = getContext(p.m.contextId);
    const made = stochasticRound(((done * caps[i]) / capacity) * errorRate(p, d, mods, once, D), d.seed, 'err', d.turn, who);
    const chance = catchRate(p, d, f, mods, once);
    for (let j = 0; j < made; j++) {
      const kind = pick(context.kinds, d.seed, 'kind', d.turn, who, j);
      const k = d.kinds[kind] ?? { seen: 0, fix: 0 };
      if (k.seen > 0 && rand(d.seed, 'fixed', d.turn, who, j) < k.fix * 0.9) {
        prevented += 1;
        continue;
      }
      errors += 1;
      if (k.seen > 0) recurred += 1;
      d.kinds[kind] = { seen: k.seen + 1, fix: k.fix };
      if (rand(d.seed, 'catch', d.turn, who, j) < chance) caught += 1;
      else {
        exposed += context.exposure;
        if (rand(d.seed, 'escape', d.turn, who, j) < ISSUES.escapeChance) {
          openIssue(d, { kind, memberId: p.m.memberId, severity: 1, delay: ISSUES.failDelay, cause: '검수에서 놓친 오류' });
        }
      }
    }
  });
  // 읽지 않고 넘긴 일은 검수를 거치지 않고 그대로 나간다.
  if (once.unread) {
    const rate = mean(f.people.map((p) => errorRate(p, d, mods, once, D))) + ISSUES.unreadError;
    const missed = stochasticRound(once.unread * rate, d.seed, 'unread', d.turn);
    const kind = pick(['approval', 'version', 'omission'], d.seed, 'unread-kind', d.turn);
    const k = d.kinds[kind] ?? { seen: 0, fix: 0 };
    if (missed) d.kinds[kind] = { seen: k.seen + missed, fix: k.fix };
    recurred += k.seen > 0 ? missed : 0;
    errors += missed;
    exposed += missed;
  }
  const escaped = errors - caught;
  const rework = caught * WORK.reworkCaught + escaped * WORK.reworkEscaped;

  for (const [key, value] of Object.entries({ arrived: arriving, processed: done, onTime, errors, caught, escaped, recurred, prevented })) {
    d.work[key] += value;
    w[key] += value;
  }
  d.internal.reworkRecent = [...d.internal.reworkRecent, rework].slice(-4);
  d.dept.reworkHours = clamp(d.dept.reworkHours + rework, 0, 2000);
  d.dept.accuracy = clamp(pull(d.dept.accuracy, 100 - (escaped / Math.max(1, done)) * WORK.accuracyPerEscape, 0.16), 0, 100);
  d.dept.timeliness = clamp(pull(d.dept.timeliness, onTimeRate * 100, 0.2) + mods.timeliness, 0, 100);
  d.dept.complaintRisk = clamp(pull(d.dept.complaintRisk, 12, 0.07) + exposed * WORK.complaintPerEscape + Math.max(0, wait - 1.5) * 0.5 + mods.complaint, 0, 100);
  const sensitivity = mean(f.people.map((p) => getContext(p.m.contextId).sensitivity));
  const calm = WORK.breachBase - WORK.breachSecurity * f.avgSecurity - WORK.breachProcess * d.dept.process + WORK.breachSensitivity * sensitivity;
  d.dept.breachRisk = clamp(pull(d.dept.breachRisk, clamp(calm, 5, 70), 0.08) + mods.breach, 0, 100);
  d.dept.trust = clamp(d.dept.trust + mods.trust, 0, 100);
  d.dept.automation = clamp(d.dept.automation + mods.automation, 0, 100);
  return { arriving, done, capacity, caps, people: f.people, errors, caught, escaped, recurred, prevented };
}

/** 부하, 소진, 스스로 배우는 양, 습관의 되돌아감 */
export function livePeople(d, mods, flow) {
  const size = Math.max(1, flow.people.length);
  const items = (flow.arriving + Math.min(d.dept.backlog, flow.capacity) * 0.5) / size;
  flow.people.forEach((p, i) => {
    const { m, c } = p;
    const s = m.stats;
    const target = clamp(PEOPLE.loadBase + PEOPLE.loadPerRatio * (items / Math.max(0.4, flow.caps[i])), 0, 100);
    s.load = clamp(pull(s.load, target, PEOPLE.loadPull), 0, 100);
    if (s.burnout >= 100) return;   // 이미 한계에 닿았다. checkLeaving에서 자리를 비운다.
    // 소진은 부하에 맞는 수준을 천천히 따라간다. 오를 때가 내릴 때보다 빠르다.
    const level = clamp(PEOPLE.burnoutBase + Math.max(0, s.load - PEOPLE.burnoutFrom) * PEOPLE.burnoutPerLoad, 0, 100);
    const rate = level > s.burnout ? PEOPLE.burnoutUp * (1 + c.pattern.burn) : PEOPLE.burnoutDown;
    s.burnout = clamp(pull(s.burnout, level, rate) + mods.burn, 0, 100);
    const pace = s.load > 80 ? 0.5 : 1;
    s.practice = clamp(s.practice + PEOPLE.naturalLearning * growthRate(m, 'practice') * mods.learn * pace, 0, 100);
    s.efficacy = clamp(pull(s.efficacy, 50, 0.008), 0, 100);
    m.habit = clamp(m.habit + (m.habit < 76 ? PEOPLE.habitDrift : 0), 0, 100);
    m.insight = clamp(m.insight + 0.5, 0, 100);
  });
}

/** 팀장 체력: 기본 소모 + 이번에 쓴 행동 포인트 + 밀린 일과 민원의 무게 */
export function drainLead(d, mods, ap) {
  const D = difficultyOf(d.difficulty);
  const f = teamFacts(d);
  const asking = sum(f.people.map((p) => Math.max(0, p.m.stats.help - 62) / 30)) * (1 - d.dept.process / 120);
  const overtime = Math.max(0, d.lead.hoursThisWeek - 9) > 0 && d.slot === 3 ? (d.lead.hoursThisWeek - 9) * 0.35 : 0;
  const drain = LEAD.drainBase + LEAD.drainPerAp * ap + LEAD.drainBacklog * d.dept.backlog
    + LEAD.drainComplaint * Math.max(0, d.dept.complaintRisk - 30) + LEAD.drainAsk * asking + overtime;
  d.lead.stamina = clamp(d.lead.stamina - drain * D.drain + mods.stamina, 0, 100);
}

function leave(d, member, ripples, reason) {
  member.status = 'left';
  member.leftTurn = d.turn;
  d.dept.trust = clamp(d.dept.trust - 6, 0, 100);
  for (const other of d.team) if (other.status === 'active') other.stats.load = clamp(other.stats.load + 8, 0, 100);
  const originTurn = reason === 'leftCrisis' ? d.turn : null;   // 비상 사건을 그냥 넘긴 결정이 떠나게 했다
  ripples.push({ type: 'people', ruleId: null, originTurn, weight: RIPPLE_WEIGHT.left, text: fill(nextLine(d, reason, PEOPLE_TEXT[reason]), { n: member.alias }) });
  orphanIssues(d, member, ripples);
}

export function checkLeaving(d, ripples) {
  for (const m of d.team) {
    if (m.status !== 'active') continue;
    if (d.internal.leaving === m.memberId) leave(d, m, ripples, 'leftCrisis');
    else if (m.stats.burnout >= 100) leave(d, m, ripples, 'left');
  }
  d.internal.leaving = null;
}

/** 습관이 처음으로 한 단계 옅어진 순간을 알린다. 되돌아갔다가 다시 와도 한 번만 알린다. */
export function noteChange(d, ripples) {
  for (const m of d.team) {
    const stage = habitStage(m.habit);
    if (m.status !== 'active' || stage <= (d.internal.changed[m.memberId] ?? 0)) continue;
    d.internal.changed = { ...d.internal.changed, [m.memberId]: stage };
    const news = stage === 2 ? 'changed' : 'changing';
    ripples.push({ type: 'people', ruleId: null, originTurn: null, weight: RIPPLE_WEIGHT.changed, text: fill(nextLine(d, news, PEOPLE_TEXT[news]), { n: m.alias }) });
  }
}
