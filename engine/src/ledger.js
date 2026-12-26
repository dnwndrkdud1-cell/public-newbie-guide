// 지표를 바꾸면서 "무엇이 얼마나 바뀌었는지"를 함께 적는 장부.

import { LIMITS, PEOPLE, TOTAL_TURNS, WORTH } from '../data/balance.js';
import { METRICS } from '../data/glossary.js';
import { hiddenCandidate } from './candidates.js';
import { clamp, round1, round2 } from './util.js';

export const GROWTH_KEYS = ['practice', 'review', 'security', 'efficacy', 'feedback', 'help'];
const GROWTH = new Set(GROWTH_KEYS);
const SMALL = 0.05;

const bounded = (key, value) => clamp(value, 0, LIMITS[key] ?? 100);

/** turn번째 날에 그 지표 한 단위가 마지막 총점에서 몇 점쯤인가 */
export function worthOf(key, turn) {
  const [stays, grows] = WORTH[key] ?? [0, 0];
  return stays + grows * (1 - turn / TOTAL_TURNS);
}

/** 배울수록 천천히 늘고, 지쳐 있거나 의견을 듣기 어려운 상태면 덜 늘어난다. */
export function growthRate(member, key) {
  const { pattern } = hiddenCandidate(member.candidateId);
  const s = member.stats;
  return pattern.growth * Math.max(0.15, PEOPLE.growthCeiling - s[key] / 100) * (0.6 + s.feedback / 125) * (1 - s.burnout / 250);
}

export function createLedger(d) {
  const rows = new Map();
  let impact = 0;
  const record = (scope, key, delta) => {
    const id = `${scope}/${key}`;
    const row = rows.get(id) ?? { scope, key, delta: 0 };
    row.delta += delta;
    rows.set(id, row);
    impact += delta * worthOf(key, d.turn);
  };
  const change = (target, scope, key, amount) => {
    if (!amount) return 0;
    const before = target[key];
    target[key] = bounded(key, before + amount);
    record(scope, key, target[key] - before);
    return target[key] - before;
  };

  return {
    stamina: (amount) => change(d.lead, 'lead', 'stamina', amount),

    /** 좋은 방향의 변화는 이미 좋을수록 작아진다. */
    dept(key, amount) {
      let value = amount;
      if (key === 'process' && amount > 0) value *= 1.15 - d.dept.process / 100;
      if (key === 'automation' && amount > 0) value *= 1.1 - d.dept.automation / 100;
      if (key === 'trust' && amount > 0) value *= 1.3 - d.dept.trust / 100;
      if (key === 'backlog') value = Math.round(amount);
      return change(d.dept, 'dept', key, value);
    },

    /** learn: 팀 조합·반복 사용에 따른 학습 배수. 나빠지는 변화에는 곱하지 않는다. */
    member(member, key, amount, learn = 1) {
      let value = amount;
      if (GROWTH.has(key) && amount > 0) value *= growthRate(member, key) * learn;
      if (key === 'burnout' && amount > 0) value *= 1 + hiddenCandidate(member.candidateId).pattern.burn * 0.5;
      return change(member.stats, member.memberId, key, value);
    },

    get impact() {
      return round2(impact);
    },

    changes: () => [...rows.values()]
      .filter((r) => Math.abs(r.delta) >= SMALL)
      .map(({ scope, key, delta }) => {
        const metric = METRICS[key];
        return { scope, key, label: metric.label, delta: round1(delta), good: metric.better === 'high' ? delta > 0 : delta < 0 };
      })
      .filter((r) => r.delta !== 0)
  };
}

/** 습관의 세 단계: 0 뚜렷함, 1 옅어지는 중, 2 눈에 띄게 달라짐 */
export const habitStage = (habit) => (habit >= 50 ? 0 : habit >= 32 ? 1 : 2);

/** 습관은 알맞은 피드백이 쌓일 때 옅어진다. 사람에게 맞는 방식일수록 빠르다. */
export function changeHabit(member, amount, match = 0) {
  const { pattern } = hiddenCandidate(member.candidateId);
  const value = amount < 0 ? amount * Math.max(0.4, 1 + match * 4) * pattern.growth * (0.7 + member.stats.feedback / 170) : amount;
  member.habit = clamp(member.habit + value, 0, 100);
}

export function addInsight(member, amount) {
  member.insight = clamp(member.insight + amount * (1 - member.insight / 150), 0, 100);
}
