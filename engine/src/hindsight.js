// 뒤돌아보기: 결정의 값을 "그날 다른 선택을 했다면 어땠을까"로 잰다.
// 모든 날을 끝까지 다시 돌리면 몇 초가 걸린다. 그래서 그날 저녁의 모습만 견준 어림값으로 볼 만한 날을 고르고, 그날들만 실제로 다시 돌린다.

import { LEAD, WORTH_CRITICAL, WORTH_ENDED, WORTH_ISSUE } from '../data/balance.js';
import { isShortcut } from './choices.js';
import { requireState, tryOut } from './engine.js';
import { worthOf } from './ledger.js';
import { getChoices } from './policies.js';
import { needTurn, rerun, rewind } from './replay.js';
import { findFailure } from './score.js';
import { deepFreeze, mean, round1, sum } from './util.js';
import { ENGINE_VERSION } from './version.js';
import { fail } from './errors.js';

/** 그날 저녁의 모습이 마지막 총점에서 몇 점쯤인지. 같은 날의 선택끼리 견줄 때만 뜻이 있다. */
function worth(d) {
  const at = (key, value) => worthOf(key, d.turn) * value;
  const all = (values) => sum(Object.entries(values).map(([key, value]) => at(key, value)));
  const people = d.team.filter((m) => m.status === 'active');
  return at('stamina', d.lead.stamina + d.lead.ap * LEAD.perUnusedAp) + all(d.dept)
    + sum(people.map((m) => all(m.stats) + at('habit', m.habit)))
    + sum(Object.values(d.kinds).map((k) => at('fix', k.fix * Math.min(4, k.seen))))
    + sum(d.issues.filter((i) => i.status === 'open').map((i) => WORTH_ISSUE[i.severity]))
    + d.work.criticalOpen * WORTH_CRITICAL + (findFailure(d) ? WORTH_ENDED : 0);
}

/**
 * 결정한 날마다 고른 것(used), 그날 고를 수 있던 다른 대표 선택(others, 나아 보이는 것부터), 그것들과 견준 어림값.
 * edge는 다른 선택들의 평균보다 나은 정도, missed는 가장 나은 다른 선택에 못 미친 정도다.
 * 지름길과 위험한 선택은 견주지 않는다. 처음부터 똑같이 다시 돌릴 수 없는 판(다른 엔진 버전에서 저장한 판)은 null.
 */
function lookOver(state) {
  if (state.engineVersion !== ENGINE_VERSION) return null;
  if (!state.log.length) return [];   // 배정 전이거나 첫 결정 전이면 돌아볼 날이 없다
  const before = rewind(state);
  const days = [];
  for (const { turn, decision } of state.log) {
    const now = before(turn);
    const open = getChoices(now).filter((c) => c.available);
    const used = open.find((c) => c.id === decision.choiceId);
    if (!used) return null;
    const others = open.filter((c) => c.featured && c !== used && !isShortcut(c))
      .map((choice) => ({ choice, value: worth(tryOut(now, choice)) }))
      .sort((a, b) => b.value - a.value || (a.choice.id < b.choice.id ? -1 : 1));
    if (!others.length) continue;
    const mine = worth(tryOut(now, used));
    days.push({
      turn, now, used, others: others.map((o) => o.choice), results: [],
      edge: mine - mean(others.map((o) => o.value)), missed: others[0].value - mine
    });
  }
  return days;
}

// 상태는 얼어 있어 바뀌지 않으므로 같은 판은 한 번만 돌아본다.
const cache = new WeakMap();

function daysOf(state) {
  if (!cache.has(state)) cache.set(state, lookOver(state));
  return cache.get(state);
}

/** 그날의 다른 선택을 나아 보이는 것부터 count개까지 끝까지 다시 돌린 결과 */
function relive(state, day, count = Infinity) {
  while (day.results.length < Math.min(count, day.others.length)) {
    day.results.push(rerun(state, day.turn, day.others[day.results.length].id, 'original', day.now));
  }
  return day.results.slice(0, count);
}

const by = (key) => (a, b) => b[key] - a[key] || a.turn - b.turn;

/** 앞에서부터 count일을 돌려 보고 꼽을 만한 날(gap이 0보다 큰 날)을 큰 것부터 준다. 하나도 없으면 나올 때까지 더 찾아본다. */
function search(days, count, weigh) {
  const found = [];
  for (const [i, day] of days.entries()) {
    if (i >= count && found.length) break;
    const x = weigh(day);
    if (x.gap > 0) found.push({ turn: day.turn, ...x });
  }
  return found.sort(by('gap'));
}

// 실제로 다시 돌려 보는 날과 선택의 수. 모든 날의 모든 선택을 돌린 것과 거의 같은 날을 찾으면서 몇 배 빠르다.
const BEST_DAYS = 3;
const WORST_DAYS = 5;
const WORST_CHOICES = 2;

/**
 * 가장 잘한 날들과 가장 비쌌던 날들. 점수는 모두 실제로 다시 돌린 값이고, 차이가 큰 것부터 준다.
 * best: 다른 선택들로는 총점이 평균 gap점 낮았던 날. 지름길로 넘어간 날은 꼽지 않는다.
 * worst: 다른 선택(better)을 했다면 총점이 gap점 높았던 날.
 * 다시 돌릴 수 없는 판은 null
 */
export function lookBack(state) {
  const days = daysOf(state);
  if (!days) return null;
  const costly = days.filter((day) => day.edge < 0).sort(by('missed'));
  const good = days.filter((day) => day.edge >= 0 && !isShortcut(day.used)).sort(by('edge'));
  return {
    best: search(good, BEST_DAYS, (day) => ({ gap: round1(-mean(relive(state, day).map((r) => r.delta.total))) })),
    worst: search(costly, WORST_DAYS, (day) => {
      const better = [...relive(state, day, WORST_CHOICES)].sort((a, b) => b.delta.total - a.delta.total)[0];
      return { gap: better.delta.total, better: better.changed };
    })
  };
}

const LEVEL = { failure: 0, survival: 1, victory: 2 };
const levelOf = (state) => LEVEL[state.ending?.type] ?? 1;   // 진행 중이면 아직 버티는 중
const DAYS = { won: 4, other: 7 };   // 반사실 비교가 살펴보는 날의 수

/**
 * 바꿨다면 가장 달라졌을 결정들. 그날 보이던 다른 선택을 실제로 다시 돌려 본다.
 * 이기지 못한 판은 나아지는 비교를 먼저 준다. 나아지는 비교(이긴 판은 1점 이상 달라지는 비교)가 나올 때까지 다른 날을 더 본다.
 * options: { limit 결과 수(3), turns 살펴볼 턴 목록, perTurn 턴마다 시험할 선택 수(모두) }
 */
export function counterfactuals(input, options = {}) {
  const state = requireState(input);
  if (state.phase === 'assign') fail('WRONG_PHASE', { phase: state.phase });
  const { limit = 3, perTurn = Infinity } = options;
  for (const turn of options.turns ?? []) needTurn(turn, state.history.length);
  const won = state.ending?.type === 'victory';
  const rise = (r) => levelOf(r.state) - levelOf(state);
  const helps = (r) => Number(!won && (rise(r) > 0 || (rise(r) === 0 && r.delta.total >= 1)));
  const turned = (r) => Number(rise(r) !== 0);
  const worthIt = (r) => (won ? turned(r) || Math.abs(r.delta.total) >= 1 : helps(r));
  // 이기지 못한 판은 나아지는 것부터. 그다음은 승리·생존·실패가 갈린 것, 점수 차이가 큰 것부터
  const byInterest = (a, b) => helps(b) - helps(a) || turned(b) - turned(a) || Math.abs(b.delta.total) - Math.abs(a.delta.total) || a.turn - b.turn;

  const days = daysOf(state) ?? [];
  const list = options.turns ? days.filter((day) => options.turns.includes(day.turn)) : [...days].sort(by('missed'));
  const enough = options.turns ? Infinity : won ? DAYS.won : DAYS.other;
  const results = [];
  for (const day of list) {
    if (results.length >= enough && results.some(worthIt)) break;
    results.push([...relive(state, day, perTurn)].sort(byInterest)[0]);
  }
  return deepFreeze(results.sort(byInterest).slice(0, limit));
}
