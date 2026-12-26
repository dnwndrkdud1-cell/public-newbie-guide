// 금요일이 끝난 뒤: 주말 회복, 주간 결과, 4·8·12주 월말 검수.

import { CRITICAL_LIMIT, LEAD, PEOPLE, REVIEW_RULES, REVIEW_WEEKS, SLOTS, WEEKS } from '../data/balance.js';
import { ADVICE, REVIEW_TEXT } from '../data/feedback.js';
import { teamFacts } from './rules.js';
import { nextLine } from './lines.js';
import { memberGrowth } from './score.js';
import { clamp, fill, mean, percent, round1, sum } from './util.js';

export const emptyWeek = () => ({
  arrived: 0, processed: 0, onTime: 0, errors: 0, caught: 0, escaped: 0, recurred: 0, prevented: 0,
  cleared: 0, apUsed: 0, notes: []
});

/**
 * 다음 주에 먼저 할 일 한 문장. 급한 것이 없으면 모자란 것들을 주마다 번갈아 말한다.
 * 오류가 나가거나 되풀이되지 않았고 예전 문제도 돌아오지 않은 주에는 모자란 점을 짚지 않는다. 마지막 주에는 마무리하는 말을 한다.
 */
function advise(d) {
  const f = teamFacts(d);
  const top = (score) => [...f.people].sort((a, b) => score(b.m) - score(a.m))[0]?.m;
  const tired = top((m) => m.stats.burnout);
  const unknown = top((m) => -m.insight);
  const { criticalOpen } = d.work;
  const say = (key, who) => fill(nextLine(d, `advice:${key}`, ADVICE[key]), { n: who?.alias, k: criticalOpen });

  if (d.week === WEEKS) return say('last');
  if (criticalOpen === CRITICAL_LIMIT - 1) return say('critical');   // 하나만 더 쌓이면 운영이 멈춘다
  if (d.lead.stamina < 38) return say('stamina');
  if (tired && tired.stats.burnout >= 58) return say('burnout', tired);
  if (criticalOpen > 0) return say('critical');
  if (d.dept.breachRisk >= 50) return say('breach');
  if (d.dept.backlog >= 4 * Math.max(1, f.size)) return say('backlog');
  if (d.dept.complaintRisk >= 48) return say('complaint');
  if (unknown && unknown.insight < 24 && d.week <= 4) return say('insight', unknown);
  const lacking = [d.dept.process < 30 && 'process', f.avgReview < 52 && 'review'].filter(Boolean);
  if (!lacking.length) return say('delegate');
  const { escaped, recurred } = d.internal.week;
  const quiet = escaped + recurred === 0 && !d.log.slice(-SLOTS).some((e) => e.ripples.some((r) => r.type === 'issue'));
  return say(quiet ? 'quiet' : lacking[d.week % lacking.length]);
}

/** 주말과 주간 결과. 끝난 주에는 남긴 행동 포인트만큼 더 회복한다. */
export function closeWeek(d) {
  const apLeft = d.lead.ap;
  d.lead.stamina = clamp(d.lead.stamina + LEAD.weekend + apLeft * LEAD.perUnusedAp, 0, 100);
  for (const m of d.team) {
    if (m.status === 'active') m.stats.burnout = clamp(m.stats.burnout - PEOPLE.weekendRest, 0, 100);
  }
  const w = d.internal.week;
  const active = d.team.filter((m) => m.status === 'active');
  d.weeks.push({
    week: d.week, arrived: w.arrived, processed: w.processed, onTime: w.onTime, errors: w.errors, caught: w.caught,
    escaped: w.escaped, recurred: w.recurred, prevented: w.prevented, backlogEnd: d.dept.backlog,
    apUsed: w.apUsed, apLeft, staminaEnd: round1(d.lead.stamina), trustEnd: round1(d.dept.trust),
    accuracyEnd: round1(d.dept.accuracy), avgBurnout: round1(mean(active.map((m) => m.stats.burnout))),
    highlights: [...w.notes].sort((a, b) => b.size - a.size).slice(0, 3).map((n) => n.text), nextAction: advise(d)
  });
  if (REVIEW_WEEKS.includes(d.week)) monthlyReview(d);
  d.internal.week = emptyWeek();
}

function monthlyReview(d) {
  const month = d.weeks.slice(-4);
  const total = (key) => sum(month.map((w) => w[key]));
  const processedRate = percent(total('processed'), total('processed') + d.dept.backlog, 100);
  const accuracy = percent(total('processed') - total('escaped'), total('processed'), 100);
  const growth = round1(mean(d.team.map(memberGrowth)));
  const { good, poor, effect } = REVIEW_RULES;
  const grade = processedRate >= good.processedRate && accuracy >= good.accuracy ? 'good'
    : processedRate < poor.processedRate || accuracy < poor.accuracy ? 'poor' : 'ok';

  const findings = [
    `${total('processed')}건을 처리했고 ${d.dept.backlog}건이 남았습니다(처리율 ${processedRate}%).`,
    `밖으로 나간 오류는 ${total('escaped')}건, 팀이 먼저 잡은 오류는 ${total('caught')}건입니다.`,
    total('recurred') > total('prevented')
      ? `같은 유형의 오류가 ${total('recurred')}번 되풀이됐습니다. 원인을 없애는 결정이 필요합니다.`
      : `같은 유형의 오류를 ${total('prevented')}번 미리 막았습니다.`
  ];
  const fx = effect[grade];
  d.lead.stamina = clamp(d.lead.stamina + (fx.stamina ?? 0), 0, 100);
  d.dept.trust = clamp(d.dept.trust + (fx.trust ?? 0), 0, 100);
  d.dept.complaintRisk = clamp(d.dept.complaintRisk + (fx.complaintRisk ?? 0), 0, 100);
  d.dept.backlog = clamp(d.dept.backlog + (fx.backlog ?? 0), 0, 200);
  d.reviews.push({
    week: d.week, grade, gradeLabel: REVIEW_TEXT[grade].label, processedRate, accuracy, growth,
    process: Math.round(d.dept.process), findings, effectText: REVIEW_TEXT[grade].effect
  });
}
