// 팀장이 "아는 만큼만" 보여 주는 화면용 정보.

import { METRICS } from '../data/glossary.js';
import { getContext, hiddenCandidate } from './candidates.js';
import { rand } from './rng.js';
import { clamp, deepFreeze } from './util.js';

const HIDDEN_STATS = ['practice', 'review', 'security', 'efficacy', 'feedback', 'help'];
const VISIBLE_STATS = ['load', 'burnout'];
const KNOWN_AT = 85;
export const HABIT_KNOWN_AT = 55;

/**
 * 파악도(insight)가 낮으면 넓은 범위로 보인다. 실제값은 항상 범위 안에 있지만
 * 가운데가 정답이 되지 않도록 사람·항목마다 정해진 만큼 치우쳐 있다.
 */
export function estimate(member, key) {
  const actual = member.stats[key];
  if (VISIBLE_STATS.includes(key) || member.insight >= KNOWN_AT) {
    const value = Math.round(actual);
    return { known: true, min: value, max: value, value, guess: actual };
  }
  const half = 4 + 22 * (1 - member.insight / 100);
  const skew = (rand('estimate', member.candidateId, key) - 0.5) * 1.3;
  const center = actual + skew * half;
  const min = clamp(Math.floor(center - half), 0, 100);
  const max = clamp(Math.ceil(center + half), 0, 100);
  return { known: false, min, max, value: null, guess: (min + max) / 2 };
}

function insightLabel(value) {
  if (value >= KNOWN_AT) return '잘 앎';
  if (value >= HABIT_KNOWN_AT) return '대체로 파악';
  if (value >= 28) return '조금 파악';
  return '아직 잘 모름';
}

function warningFor(member) {
  const { burnout, load } = member.stats;
  if (member.status !== 'active') return { level: 'danger', text: '지쳐서 자리를 비웠습니다.' };
  if (burnout >= METRICS.burnout.danger) return { level: 'danger', text: '많이 지쳤습니다. 지금 일을 덜어 주세요.' };
  if (load >= METRICS.load.danger) return { level: 'danger', text: '맡은 일이 처리할 수 있는 양을 크게 넘었습니다.' };
  if (burnout >= METRICS.burnout.watch) return { level: 'watch', text: '지친 기색이 보입니다. 면담이나 휴식을 고려하세요.' };
  if (load >= METRICS.load.watch) return { level: 'watch', text: '업무량이 많은 편입니다.' };
  return null;
}

export function describeTeam(state) {
  return deepFreeze(state.team.map((member) => {
    const stats = {};
    for (const key of [...HIDDEN_STATS, ...VISIBLE_STATS]) {
      const { known, min, max, value } = estimate(member, key);
      stats[key] = { label: METRICS[key].label, known, min, max, value, text: known ? String(value) : `${min}~${max} 추정` };
    }
    return {
      memberId: member.memberId, candidateId: member.candidateId, alias: member.alias, nickname: member.nickname,
      contextId: member.contextId, contextLabel: getContext(member.contextId).label, status: member.status,
      insight: Math.round(member.insight), insightLabel: insightLabel(member.insight), stats,
      habitNote: member.insight >= HABIT_KNOWN_AT ? hiddenCandidate(member.candidateId).pattern.habitNote : null,
      observations: member.observations.slice(-5).map((o) => ({ turn: o.turn, week: Math.ceil(o.turn / 3), text: o.text })),
      warning: warningFor(member)
    };
  }));
}
