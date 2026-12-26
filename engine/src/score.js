// 점수, 승패, 엔딩 종류.

import { APPROACHES, CRITICAL_LIMIT, GRADES, SCORE_WEIGHTS, TOTAL_TURNS, VICTORY_SCORE } from '../data/balance.js';
import { ENDING_BY_ID, FAILURE_REASONS, SCORE_PARTS } from '../data/endings.js';
import { GROWTH_KEYS } from './ledger.js';
import { difficultyOf } from './schedule.js';
import { clamp, mean, particle, percent, round1, sum } from './util.js';

const scale = (x, lo, hi) => clamp(((x - lo) / (hi - lo)) * 100, 0, 100);

export const memberGrowth = (m) => mean(GROWTH_KEYS.map((k) => m.stats[k] - m.startStats[k]));

// 점수를 이루는 항목: [지표, 부분, 그 부분 안의 비중, 0~100점으로 바꾸는 법]
const PIECES = [
  ['processedRate', 'throughput', 0.6, (v) => scale(v.processedRate, 74, 99)],
  ['timeliness', 'throughput', 0.4, (v) => v.timeliness],
  ['accuracyRate', 'accuracy', 1, (v) => scale(v.accuracyRate, 84, 98)],
  ['growth', 'improvement', 0.5, (v) => scale(v.growth, 0, 11)],
  ['process', 'improvement', 0.2, (v) => scale(v.process, 10, 70)],
  ['recurrenceRate', 'improvement', 0.3, (v) => scale(100 - v.recurrenceRate, 10, 60)],
  ['stamina', 'sustainability', 0.5, (v, D) => scale(v.stamina, 0, D.stamina * 0.85)],
  ['avgBurnout', 'sustainability', 0.35, (v) => scale(100 - v.avgBurnout, 25, 88)],
  ['trust', 'sustainability', 0.15, (v) => v.trust]
];

/** 지금까지의 성적. 끝난 게임이 아니어도 계산할 수 있다. */
export function tally(state) {
  const { work, dept, lead, team } = state;
  const processedRate = percent(work.processed, work.processed + dept.backlog, 100);
  const accuracyRate = percent(work.processed - work.escaped, work.processed, 100);
  const recurrenceRate = percent(work.recurred, work.recurred + work.prevented, 0);
  const growth = mean(team.map(memberGrowth));
  const avgBurnout = mean(team.map((m) => (m.status === 'left' ? 100 : m.stats.burnout)));
  const values = { processedRate, accuracyRate, recurrenceRate, growth, avgBurnout, timeliness: dept.timeliness, process: dept.process, trust: dept.trust, stamina: lead.stamina };
  const parts = { throughput: 0, accuracy: 0, improvement: 0, sustainability: 0 };
  const points = {};   // 항목마다 총점에 보탠 점수
  const lost = {};     // 항목마다 총점에서 놓친 점수
  for (const [key, part, share, grade] of PIECES) {
    const score = share * grade(values, difficultyOf(state.difficulty));
    parts[part] += score;
    points[key] = score * SCORE_WEIGHTS[part];
    lost[key] = (100 * share - score) * SCORE_WEIGHTS[part];
  }
  const total = sum(Object.keys(parts).map((k) => parts[k] * SCORE_WEIGHTS[k]));
  return {
    processedRate, accuracyRate, recurrenceRate, growth: round1(growth), avgBurnout: round1(avgBurnout),
    parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v)])),
    total: round1(total), values, points, lost
  };
}

export const gradeOf = (total) => GRADES.find(([, min]) => total >= min)[0];

// 운영이 끝난 판은 버틴 턴만큼만 인정하고 49점을 넘지 않는다. 그래서 오래 버틴 쪽이 손해를 보지 않는다.
const credit = (state) => (state.ending?.type === 'failure' ? state.log.length / TOTAL_TURNS : 1);
export const finalTotal = (state, total) => (state.ending?.type === 'failure' ? round1(Math.min(49, total * credit(state))) : total);

/** 비교용 요약 */
export function compact(state) {
  const t = tally(state);
  const total = finalTotal(state, t.total);
  return {
    endingId: state.ending?.id ?? null, endingTitle: state.ending?.title ?? null, victory: state.ending?.victory ?? false,
    total, grade: gradeOf(total), weeksSurvived: state.weeks.length, processedRate: t.processedRate, accuracyRate: t.accuracyRate,
    recurrenceRate: t.recurrenceRate, stamina: round1(state.lead.stamina), avgBurnout: t.avgBurnout, growth: t.growth, escaped: state.work.escaped
  };
}

/** 두 판의 총점 차이를 항목별로 나눈다. change는 지표가 달라진 크기, points는 그 때문에 달라진 총점이다. */
export function scoreGap(before, after) {
  const [a, b] = [tally(before), tally(after)];
  const change = (key) => round1(round1(b.values[key]) - round1(a.values[key]));   // 화면에 나오는 값끼리 뺀다
  const rows = PIECES.map(([key]) => ({ key, change: change(key), points: (b.points[key] - a.points[key]) * credit(after) }));
  rows.push({ key: 'weeksSurvived', change: after.weeks.length - before.weeks.length, points: a.total * (credit(after) - credit(before)) });
  return rows;
}

const decisions = (state) => sum(Object.values(state.internal.counts));

export function mainApproach(state) {
  const list = Object.entries(state.internal.counts).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return list.length ? list[0][0] : null;
}

function make(d, id, reason) {
  const { title, line, type } = ENDING_BY_ID[id];
  return { id, title, line, type, victory: type === 'victory', reason, turn: d.turn };
}

/** 운영을 끝내야 하는 상황인지 본다. 아니면 null */
export function findFailure(d) {
  const left = d.team.filter((m) => m.status === 'left').length;
  const id = d.internal.breach ? 'unsafe_breach'
    : d.lead.stamina <= 0 ? 'lead_burnout'
      : left >= Math.ceil(d.team.length / 2) ? 'team_burnout'
        : d.work.criticalOpen >= CRITICAL_LIMIT ? 'repeated_incidents'
          : null;
  if (!id) return null;
  const { label } = APPROACHES[mainApproach(d)];
  return make(d, id, `${FAILURE_REASONS[id]} 가장 많이 쓴 방식은 "${label}"${particle(label, '이었습니다/였습니다')}.`);
}

const SYSTEM = new Set(['process']);
const GROWTH = new Set(['train']);
const TEAM = new Set(['guide', 'delegate', 'talk']);

export function survivalEnding(d) {
  const { total, parts } = tally(d);
  const counts = d.internal.counts;
  const all = decisions(d);
  const share = (set) => sum(Object.entries(counts).filter(([k]) => set.has(k)).map(([, v]) => v)) / all;
  const scolding = share(new Set(['scold']));
  const direct = share(new Set(['direct']));
  const says = (text) => `12주를 마쳤고 총점은 ${total}점입니다. ${text}`;

  // 질책 위주로는 점수가 어떻든 승리가 되지 않는다.
  if (scolding >= 0.2) return make(d, 'quiet_office', says('질책이 결정의 다섯 번 중 한 번을 넘어 승리로 보지 않습니다.'));
  if (total >= VICTORY_SCORE) {
    const mix = [['win_system', share(SYSTEM)], ['win_growth', share(GROWTH)], ['win_team', share(TEAM)]].sort((a, b) => b[1] - a[1]);
    const id = mix[0][1] >= 0.34 && mix[0][1] - mix[1][1] >= 0.06 ? mix[0][0] : 'win_balance';
    return make(d, id, says(`승리 기준 ${VICTORY_SCORE}점을 넘었습니다.`));
  }
  if (direct >= 0.4) return make(d, 'lone_hero', says('일은 끝났지만 대부분 팀장이 했습니다.'));
  const weakest = Object.entries(parts).sort((a, b) => a[1] - b[1])[0][0];
  return make(d, total >= 50 ? 'stable' : 'barely', says(`승리 기준 ${VICTORY_SCORE}점에 ${round1(VICTORY_SCORE - total)}점 모자랐고, 가장 약한 부분은 "${SCORE_PARTS[weakest]}"입니다.`));
}
