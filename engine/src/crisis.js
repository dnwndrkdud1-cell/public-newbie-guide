// 비상 사건과 중대사고: 언제 생기고, 어떻게 알리고, 어떻게 마무리되는가.

import { CRISES } from '../data/events.js';
import { CRISIS, CRISIS_RELIEF, CRITICAL_LIMIT, RIPPLE_WEIGHT } from '../data/balance.js';
import { CRITICAL_COUNT, CRITICAL_TEXT } from '../data/feedback.js';
import { nextLine } from './lines.js';
import { teamFacts } from './rules.js';
import { fill } from './util.js';

const BY_TRIGGER = new Map(CRISES.map((e) => [e.trigger, e]));
// 팀 밖에 영향을 주는 비상 사건만 '중대사고'로 센다.
const CRITICAL = new Set(['leak', 'breach', 'complaint', 'backlog']);
// 비상 사건을 그냥 넘겼을 때 그날 바로 이어질 수 있는 결말. 나머지 둘은 중대사고로 센다.
export const CRISIS_ENDING = { leak: 'unsafe_breach', breach: 'unsafe_breach', burnout: 'team_burnout', stamina: 'lead_burnout' };

const news = (originTurn, weight, text) => ({ type: 'escalation', ruleId: 'R10', originTurn, weight, text });

/**
 * 중대사고를 하나 세고 그 까닭을 알리는 소식을 돌려준다. 받은 쪽은 그날 기록에 남긴다.
 * how는 CRITICAL_TEXT의 이름. originTurn이 오늘이면 이번 결정이 바로 낸 것이다.
 */
export function raiseCritical(d, how, originTurn = null) {
  d.work.critical += 1;
  d.work.criticalOpen += 1;
  return news(originTurn, originTurn === d.turn ? RIPPLE_WEIGHT.explode[3] : 0, nextLine(d, `critical:${how}`, CRITICAL_TEXT[how]));
}

/** 끝내지 못한 중대사고가 모두 몇 건인지 알리는 소식. 중대사고가 생긴 날 맨 뒤에 한 번만 붙인다. */
export function countCritical(d) {
  const { criticalOpen } = d.work;
  const level = Math.min(criticalOpen, CRITICAL_LIMIT);
  return news(null, 0, fill(nextLine(d, `critical:${level}`, CRITICAL_COUNT[level]), { k: criticalOpen }));
}

/** 같은 비상 사건은 일정 기간 다시 오지 않는다. 준비됐으면 true */
export function queueCrisis(d, trigger, memberId, origin = null) {
  const event = BY_TRIGGER.get(trigger);
  const last = d.internal.crisisAt[trigger];
  if (last !== undefined && d.turn - last < CRISIS.cooldown) return false;
  d.internal.crisisAt = { ...d.internal.crisisAt, [trigger]: d.turn };
  d.internal.queue = [...d.internal.queue, { eventId: event.id, memberId, origin }];
  return true;
}

/** 지표가 위험선을 넘었는지 살펴 비상 사건을 준비한다. 팀 밖에 영향을 주는 것이면 중대사고로 세고 알린다. */
export function scanCrises(d, ripples) {
  const f = teamFacts(d);
  if (!f.size) return;
  const by = (key, dir) => [...f.people].sort((a, b) => dir * (a.m.stats[key] - b.m.stats[key]) || (a.m.memberId < b.m.memberId ? -1 : 1))[0].m;
  const start = (trigger, member) => {
    if (queueCrisis(d, trigger, member.memberId) && CRITICAL.has(trigger)) ripples.push(raiseCritical(d, trigger));
  };
  if (d.dept.breachRisk >= CRISIS.breachRisk) start('breach', by('security', 1));
  if (d.dept.complaintRisk >= CRISIS.complaintRisk) start('complaint', by('load', -1));
  if (d.dept.backlog >= CRISIS.backlogPerMember * f.size) start('backlog', by('load', -1));
  if (d.lead.stamina <= CRISIS.stamina && d.lead.stamina > 0) start('stamina', by('help', -1));
  const tired = by('burnout', -1);
  if (tired.stats.burnout >= CRISIS.memberBurnout) start('burnout', tired);
}

/** 비상 사건에 대한 대응 결과를 상태에 반영한다. 그냥 넘겨서 중대사고가 늘었으면 그 소식, 아니면 null */
export function settleCrisis(d, ledger, event, { outcome, unsafe, target }) {
  const { trigger } = event;
  if (unsafe) {
    if (event.fatal) d.internal.breach = true;
    else if (trigger === 'burnout') d.internal.leaving = target.memberId;
    else if (CRITICAL.has(trigger)) return raiseCritical(d, 'ignored', d.turn);
    return null;
  }
  const relief = CRISIS_RELIEF[outcome];
  if (trigger === 'leak' || trigger === 'breach') ledger.dept('breachRisk', -relief);
  if (trigger === 'complaint') ledger.dept('complaintRisk', -relief);
  if (CRITICAL.has(trigger) && outcome !== 'fail') d.work.criticalOpen = Math.max(0, d.work.criticalOpen - 1);
  return null;
}
