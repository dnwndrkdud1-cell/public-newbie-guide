// 숨은 문제: 생기고, 일찍 발견되거나, 예정된 턴에 터진다. 사고 확대 규칙 R01~R10.

import { ISSUES, RIPPLE_WEIGHT, SEVERITY_SCALE } from '../data/balance.js';
import { ESCALATION_RULES } from '../data/rules.js';
import { DISCOVER_TEXT, EXPLODE_TEXT, ISSUE_TITLES } from '../data/feedback.js';
import { queueCrisis, raiseCritical } from './crisis.js';
import { difficultyOf } from './schedule.js';
import { teamFacts } from './rules.js';
import { nextLine } from './lines.js';
import { pick, rand, randInt } from './rng.js';
import { clamp, fill } from './util.js';

const RULE = Object.fromEntries(ESCALATION_RULES.map((r) => [r.id, r]));
const weekOf = (turn) => Math.ceil(turn / 3);

const ruleNews = (d, id, originTurn, values = {}) => ({
  type: 'escalation', ruleId: id, originTurn, weight: 0, text: fill(nextLine(d, id, RULE[id].lines), values)
});

// 문제 유형 → 번지는 방향과, 중대사고가 됐을 때 찾아오는 비상 사건
const SPREAD = {
  claim: ['R01', 'complaint'], deadline: ['R01', 'complaint'], duplicate: ['R01', 'complaint'],
  omission: ['R01', 'complaint'], blank: ['R01', 'complaint'],
  approval: ['R02', 'leak'], privacy: ['R02', 'leak'],
  version: ['R03', 'complaint'], tool: ['R03', 'leak'], handover: ['R03', 'backlog']
};

export function openIssue(d, { event = null, kind = event.kind, memberId, severity, delay, cause }) {
  if (d.issues.filter((i) => i.status === 'open').length >= ISSUES.max) return null;
  const number = d.issues.length + 1;
  const wait = randInt(delay[0], delay[1], d.seed, 'delay', d.turn, kind) + difficultyOf(d.difficulty).issueDelay;
  const issue = {
    id: 'I' + number, kind, title: event ? event.title : ISSUE_TITLES[kind], eventId: event?.id ?? null, memberId, severity,
    originTurn: d.turn, dueTurn: d.turn + Math.max(1, wait), status: 'open', closedTurn: null, cause
  };
  d.issues.push(issue);
  return issue;
}

export function resolveIssue(d, issue, how, finder = null) {
  issue.status = 'resolved';
  issue.closedTurn = d.turn;
  d.work.issuesResolved += 1;
  const from = how === 'review' ? 'review' : finder && rand(d.seed, 'found', issue.id) < 0.65 ? 'member' : 'anyone';
  const text = fill(nextLine(d, `found:${from}`, DISCOVER_TEXT[from]), { w: weekOf(issue.originTurn), t: issue.title, n: finder });
  return { type: 'discovery', ruleId: null, originTurn: issue.originTurn, weight: RIPPLE_WEIGHT.discover, text };
}

function explode(d, issue, ripples) {
  issue.status = 'exploded';
  issue.closedTurn = d.turn;
  d.work.issuesExploded += 1;
  const D = difficultyOf(d.difficulty);
  const [rule, trigger] = SPREAD[issue.kind];
  const known = d.kinds[issue.kind] ?? { seen: 0, fix: 0 };
  d.kinds[issue.kind] = { seen: known.seen + 1, fix: known.fix };

  let severity = issue.severity;
  const sameKind = d.issues.filter((i) => i.status === 'exploded' && i.kind === issue.kind).length;
  if (sameKind >= 3 && known.fix < 0.4) {
    severity = Math.min(3, severity + 1);
    ripples.push(ruleNews(d, 'R04', issue.originTurn, { t: ISSUE_TITLES[issue.kind] }));
  }
  const size = SEVERITY_SCALE[severity] * D.harm;
  const bump = (key, amount, top = 100) => {
    d.dept[key] = clamp(d.dept[key] + amount, 0, top);
  };
  if (rule === 'R01') {
    bump('complaintRisk', 10 * size);
    bump('accuracy', -3 * size);
  } else if (rule === 'R02') {
    bump('breachRisk', 11 * size);
    bump('trust', -1.5 * size);
  } else {
    bump('reworkHours', 6 * size, 2000);
    bump('backlog', Math.round(3 * size), 200);
    bump('accuracy', -2 * size);
  }
  d.lead.stamina = clamp(d.lead.stamina - 1.6 * size, 0, 100);

  const text = fill(nextLine(d, `explode:${issue.kind}`, EXPLODE_TEXT[issue.kind]), { w: weekOf(issue.originTurn), t: ISSUE_TITLES[issue.kind] });
  ripples.push({ type: 'issue', ruleId: rule, originTurn: issue.originTurn, weight: RIPPLE_WEIGHT.explode[severity], text });

  if (severity === 3) {
    queueCrisis(d, trigger, issue.memberId, { turn: issue.originTurn, text: issue.cause });
    ripples.push(raiseCritical(d, 'grown', issue.originTurn));
  }
}

/** 이번 턴에 발견되거나 터지는 문제를 처리한다. */
export function tickIssues(d, ripples) {
  const f = teamFacts(d);
  const findChance = ISSUES.findBase + f.avgReview * ISSUES.findReview + d.dept.process * ISSUES.findProcess + f.avgHelp * ISSUES.findHelp;
  for (const issue of d.issues) {
    if (issue.status !== 'open' || issue.originTurn === d.turn) continue;
    if (issue.dueTurn <= d.turn) explode(d, issue, ripples);
    else if (rand(d.seed, 'find', d.turn, issue.originTurn, issue.kind) < findChance) {
      const finder = f.size ? pick(f.people, d.seed, 'finder', d.turn, issue.id).m.alias : null;
      ripples.push(resolveIssue(d, issue, 'team', finder));
    }
  }
}

/** 상태가 나빠졌을 때 스스로 번지는 규칙 */
export function tickEscalations(d, ripples) {
  const f = teamFacts(d);
  const ready = (id, gap) => d.turn - (d.internal.ruleAt[id] ?? -99) >= gap;
  const fire = (id) => {
    d.internal.ruleAt = { ...d.internal.ruleAt, [id]: d.turn };
    ripples.push(ruleNews(d, id, null));
  };
  const bump = (key, amount) => {
    d.dept[key] = clamp(d.dept[key] + amount, 0, key === 'backlog' ? 200 : 100);
  };

  d.internal.hot = d.dept.complaintRisk >= 55 ? d.internal.hot + 1 : 0;
  if (d.internal.hot >= 2 && ready('R05', 6)) {
    d.lead.stamina = clamp(d.lead.stamina - 3.5, 0, 100);
    bump('backlog', 2);
    fire('R05');
  }
  if ((d.internal.counts.scold ?? 0) >= 3 && f.avgHelp < 45 && ready('R06', 5) && rand(d.seed, 'silence', d.turn) < 0.5) {
    openIssue(d, { kind: pick(['omission', 'privacy', 'handover'], d.seed, 'silence-kind', d.turn), memberId: f.people[0]?.m.memberId ?? null, severity: 2, delay: ISSUES.quietDelay, cause: '질책 뒤에 보고되지 않은 실수' });
    fire('R06');
  }
  if (f.size && d.dept.backlog >= 9 * f.size && ready('R08', 4)) {
    bump('complaintRisk', 6);
    bump('timeliness', -3);
    fire('R08');
  }
  if (d.lead.stamina <= 25 && ready('R09', 5) && rand(d.seed, 'tired', d.turn) < 0.45) {
    openIssue(d, { kind: 'approval', memberId: null, severity: 2, delay: ISSUES.quietDelay, cause: '지친 상태에서 읽지 않고 한 승인' });
    fire('R09');
  }
}

/** 자리를 비운 사람이 알고 있던 문제는 더 빨리 터진다. */
export function orphanIssues(d, member, ripples) {
  const open = d.issues.filter((i) => i.status === 'open' && i.memberId === member.memberId);
  if (!open.length) return;
  for (const issue of open) issue.dueTurn = Math.min(issue.dueTurn, d.turn + 2);
  ripples.push(ruleNews(d, 'R07', open[0].originTurn));
}
