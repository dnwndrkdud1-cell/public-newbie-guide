// 성적표, 회고, 공유 카드.

import { DISCLAIMER, METRICS } from '../data/glossary.js';
import { ACTION_BY_ID } from '../data/actions.js';
import { APPROACHES, CRITICAL_LIMIT, SLOT_LABELS } from '../data/balance.js';
import { APPROACH_LINES, MEMBER_NOTES } from '../data/endings.js';
import { HABIT_CLUES } from '../data/clues.js';
import { getContext, hiddenCandidate } from './candidates.js';
import { isShortcut } from './choices.js';
import { CRISIS_ENDING } from './crisis.js';
import { requireState } from './engine.js';
import { lookBack } from './hindsight.js';
import { GROWTH_KEYS } from './ledger.js';
import { difficultyOf, eventById, textValues } from './schedule.js';
import { finalTotal, gradeOf, mainApproach, tally } from './score.js';
import { nextTip } from './tips.js';
import { pick, rand } from './rng.js';
import { deepFreeze, fill, josa, mean, particle, round1 } from './util.js';

const signed = (x) => (x > 0 ? '+' : '') + x;

/** 지표 변화를 "절차 성숙도 +7.9, 검수 평균 +1.6"처럼 짧게 적는다. 여러 사람이 함께 달라졌으면 더하지 않고 평균을 적는다. */
function describeChanges(changes, good) {
  const merged = new Map();
  for (const c of changes) if (c.good === good && c.key !== 'load') merged.set(c.label, [...(merged.get(c.label) ?? []), c.delta]);
  const size = ([, deltas]) => Math.abs(deltas.reduce((a, b) => a + b, 0));
  return [...merged].sort((a, b) => size(b) - size(a)).slice(0, 3).map(([label, deltas]) => `${label} ${deltas.length > 1 ? '평균 ' : ''}${signed(round1(mean(deltas)))}`).join(', ');
}

/** 문제를 풀지 않고 넘긴 결정인가. 당장은 이득이어도 잘한 결정으로 꼽지 않는다. */
function passedOver({ eventId, decision: { choiceId, approach } }) {
  if (!eventId) return isShortcut(ACTION_BY_ID[choiceId.split(':')[1]]);
  return isShortcut({ group: APPROACHES[approach].group, safety: eventById(eventId).responses.find((r) => r.id === choiceId).safety });
}

/** 그날 바로 운영을 끝낸 결정인가: 비상 사건을 그냥 넘겼거나, 이 결정이 낸 중대사고 한 건이 아니었다면 한도에 닿지 않았다. */
function endedBy(state, entry) {
  if (entry.turn !== state.ending?.turn) return false;
  if (state.ending.id === 'repeated_incidents') return state.work.criticalOpen <= CRITICAL_LIMIT && entry.ripples.some((r) => r.ruleId === 'R10' && r.originTurn === entry.turn);
  return Boolean(entry.eventId) && passedOver(entry) && CRISIS_ENDING[eventById(entry.eventId).trigger] === state.ending.id;
}

/** 그 결정 때문에 나중에(또는 그날 바로) 돌아온 가장 나쁜 소식. 없으면 null */
function worstEcho(state, turn) {
  const echoes = state.log.flatMap((e) => e.ripples.filter((r) => r.originTurn === turn && r.weight < 0).map((r) => ({ turn: e.turn, week: e.week, text: r.text, weight: r.weight })));
  return echoes.length ? echoes.reduce((a, b) => (b.weight < a.weight ? b : a)) : null;
}

/** 다시 돌려 보니 다른 선택들의 평균보다 나았던 결정 */
function helpedText(entry, gap) {
  const gains = describeChanges(entry.changes, true);
  return `${entry.result}${gains ? ` 남은 것: ${gains}.` : ''} 그날 다른 선택을 했다면 총점이 평균 ${gap}점 낮았습니다.`;
}

/** 다시 돌려 보니 다른 선택이 나았던 결정, 또는 운영을 끝낸 결정 */
function hurtText(state, entry, { gap, better, ended }) {
  const echo = worstEcho(state, entry.turn);
  const costs = describeChanges(entry.changes, false);
  const paid = !echo ? `${entry.result}${costs ? ` 치른 값: ${costs}.` : ''}`
    : echo.turn === entry.turn ? `${entry.result} ${echo.text}` : `${echo.week}주차에 돌아왔습니다. ${echo.text}`;
  const instead = better ? `그날 ‘${better.label}’${particle(better.label, '을/를')} 골랐다면 총점이 ${gap}점 높았습니다.` : '';
  return [paid, instead, ended ? '운영은 이 선택에서 끝났습니다.' : ''].filter(Boolean).join(' ');
}

/** 다시 해 볼 만한 결정: 비쌌던 것 셋까지(운영을 끝낸 결정은 언제나 맨 앞), 잘한 것 둘까지 */
function choosePivots(state) {
  const { best, worst } = lookBack(state) ?? { best: [], worst: [] };
  const last = state.log.at(-1);
  const end = last && endedBy(state, last) ? [{ gap: 0, ...worst.find((x) => x.turn === last.turn), turn: last.turn, ended: true }] : [];
  const pivot = (x, effect) => {
    const entry = state.log[x.turn - 1];
    return {
      turn: x.turn, week: entry.week, slotLabel: SLOT_LABELS[entry.slot], choiceId: entry.decision.choiceId, label: entry.decision.label,
      effect, magnitude: x.gap, text: effect === 'hurt' ? hurtText(state, entry, x) : helpedText(entry, x.gap)
    };
  };
  return [
    ...[...end, ...worst.filter((x) => x.turn !== end[0]?.turn)].slice(0, 3).map((x) => pivot(x, 'hurt')),
    ...best.filter((x) => x.turn !== end[0]?.turn).slice(0, 2).map((x) => pivot(x, 'helped'))
  ];
}

const NOTHING = {
  none: ['아직 내린 결정이 없습니다.', '비교할 결정이 아직 없습니다.'],
  unknown: ['다른 버전에서 저장한 판이라 하루씩 바꿔 견주지 못했습니다.', '다른 버전에서 저장한 판이라 하루씩 바꿔 견주지 못했습니다.'],
  known: ['다른 선택보다 뚜렷하게 나았던 날을 찾지 못했습니다. 다음에는 한 사람에게 한 가지를 끝까지 알려 줘 보세요.', '하루만 바꿔서 총점이 더 올랐을 날을 찾지 못했습니다.']
};

function retrospect(state, pivots, tip) {
  const say = (title, p) => ({ title, text: `${p.week}주차 ${p.slotLabel}, ‘${p.label}’. ${p.text}`, turn: p.turn });
  const [noBest, noWorst] = NOTHING[!state.log.length ? 'none' : lookBack(state) ? 'known' : 'unknown'];
  const best = pivots.find((p) => p.effect === 'helped');
  const worst = pivots.find((p) => p.effect === 'hurt');
  return [
    best ? say('가장 잘한 결정', best) : { title: '가장 잘한 결정', text: noBest, turn: null },
    worst ? say('가장 비쌌던 결정', worst) : { title: '가장 비쌌던 결정', text: noWorst, turn: null },
    { title: '다음 판에 바꿔 볼 것', text: tip, turn: null }
  ];
}

// 한 가지가 자랐다고 말할 만한 변화, 여섯 가지 평균이 줄었다고 말할 만한 변화, 하나만 줄어도 말해야 할 변화
const CLEARLY_GREW = 5;
const CLEARLY_LOST = -3;
const BIG_DROP = -8;

function memberCard(state, m, index) {
  const growth = Object.fromEntries(GROWTH_KEYS.map((k) => [k, round1(m.stats[k] - m.startStats[k])]));
  const habitChange = round1(m.habit - hiddenCandidate(m.candidateId).habit);
  const average = round1(mean(Object.values(growth)));
  const sorted = Object.entries(growth).sort((a, b) => b[1] - a[1]);
  const [[key, value], [lowKey, low]] = [sorted[0], sorted.at(-1)];
  const pattern = hiddenCandidate(m.candidateId).pattern.id;
  const shuffled = (list) => {
    const start = Math.floor(rand(state.seed, 'card') * list.length);
    return [...list.slice(start), ...list.slice(0, start)];
  };
  const line = (list) => shuffled(list)[index % list.length];
  let note;
  if (m.status === 'left') note = fill(MEMBER_NOTES.left, { w: Math.ceil(m.leftTurn / 3) });
  else if (average <= CLEARLY_LOST || (low <= BIG_DROP && -low > value)) {
    // 하나가 자랐어도 더 크게 줄어든 것이 있으면 그것부터 돌아보게 한다.
    const but = value >= CLEARLY_GREW ? `${josa(METRICS[key].label, '은/는')} 자랐지만(${signed(value)}) ` : '';
    note = `${but}${josa(METRICS[lowKey].label, '이/가')} 가장 많이 줄었습니다(${signed(low)}). ${line(MEMBER_NOTES.lost[lowKey] ?? MEMBER_NOTES.lost.other)}`;
  } else if (habitChange <= -22) {
    // 관찰로 아직 안 보여 준 문장을 먼저 쓴다. 습관이 같은 동료와도 겹치지 않는다.
    const { clues } = state.internal;
    const twins = state.team.slice(0, index).filter((x) => hiddenCandidate(x.candidateId).pattern.id === pattern).length;
    const fresh = shuffled(HABIT_CLUES[pattern].better).sort((a, b) => clues.lastIndexOf(a) - clues.lastIndexOf(b));
    note = fill(fresh[twins], { n: m.alias });
  } else if (value >= CLEARLY_GREW) note = `${josa(METRICS[key].label, '이/가')} 가장 많이 자랐습니다(${signed(value)}). ${line(MEMBER_NOTES.grew)}`;
  else note = line(MEMBER_NOTES.same);
  return {
    memberId: m.memberId, alias: m.alias, nickname: m.nickname, contextId: m.contextId, contextLabel: getContext(m.contextId).label, status: m.status,
    growth, average, habitChange, note
  };
}

function leftovers(state) {
  const out = state.issues
    .filter((i) => i.status === 'open' || (i.status === 'exploded' && (state.kinds[i.kind]?.fix ?? 0) < 0.4))
    .sort((a, b) => b.severity - a.severity || a.originTurn - b.originTurn)
    .slice(0, 5)
    .map((i) => ({
      title: i.title,
      reason: i.status === 'open'
        ? `${Math.ceil(i.originTurn / 3)}주차에 ‘${i.cause}’에서 생겼고, 그 뒤로 다시 들여다본 사람이 없습니다.`
        : `${Math.ceil(i.originTurn / 3)}주차에 ‘${i.cause}’에서 생겨 ${Math.ceil(i.closedTurn / 3)}주차에 터졌고, 원인을 없애는 조치가 부족했습니다.`,
      originTurn: i.originTurn
    }));
  if (state.work.criticalOpen > 0) {
    out.unshift({ title: `마무리하지 못한 중대사고 ${state.work.criticalOpen}건`, reason: '비상 사건에서 안전 대응을 끝내지 못했거나, 대응하기 전에 다음 사고가 났습니다.', originTurn: null });
  }
  return out;
}

/** 회고를 뺀 성적표. 판을 다시 돌리지 않으므로 빠르다. */
export function scoreboard(state) {
  const t = tally(state);
  const total = finalTotal(state, t.total);
  const grade = gradeOf(total);
  const D = difficultyOf(state.difficulty);
  const main = mainApproach(state);
  const { work, dept, lead, ending } = state;
  const events = state.log.filter((e) => e.eventId);
  const quoted = events.length ? pick(events, state.seed, 'quote', events.length) : null;
  const quote = quoted ? fill(eventById(quoted.eventId).quote, textValues(state, quoted.memberId)) : '아직 아무 일도 일어나지 않았습니다. 폭풍 전의 커피 한 잔입니다.';
  const weeks = state.weeks.length;

  return {
    final: state.phase === 'ended', seed: state.seed, difficulty: state.difficulty, mode: state.mode, engineVersion: state.engineVersion,
    weeksSurvived: weeks, turnsPlayed: state.log.length, ending,
    score: { total, grade, parts: t.parts },
    lead: { survived: ending?.id !== 'lead_burnout', stamina: round1(lead.stamina), staminaStart: D.stamina },
    work: {
      arrived: work.arrived, processed: work.processed, processedRate: t.processedRate, accuracyRate: t.accuracyRate,
      errors: work.errors, caught: work.caught, escaped: work.escaped, resolvedErrors: work.caught + work.prevented + work.issuesResolved,
      recurred: work.recurred, prevented: work.prevented, recurrenceRate: t.recurrenceRate, reworkHours: round1(dept.reworkHours), backlog: dept.backlog
    },
    events: {
      total: events.length,
      handledWell: events.filter((e) => e.outcome === 'success' && !passedOver(e)).length,
      mishandled: events.filter((e) => e.outcome === 'fail' || e.violation).length,
      ids: events.map((e) => e.eventId)
    },
    members: state.team.map((m, i) => memberCard(state, m, i)),
    unresolved: leftovers(state),
    strategyMix: { ...state.internal.counts }, dominantApproach: main,
    shareCard: {
      headline: ending ? ending.title : `${state.week || 1}주차 진행 중`,
      subline: main ? `${D.label} · ${weeks}주 버팀 · ${APPROACH_LINES[main]}` : `${D.label} · 배정 전`,
      stats: [
        { label: '총점', value: `${total}점 (${grade})` },
        { label: '팀장 체력', value: String(Math.round(lead.stamina)) },
        { label: '업무 정확도', value: `${t.accuracyRate}%` },
        { label: '처리율', value: `${t.processedRate}%` },
        { label: '재발률', value: `${t.recurrenceRate}%` },
        { label: '평균 성장', value: signed(t.growth) }
      ],
      quote, seedText: `시드 ${state.seed} · ${D.label} · 엔진 ${state.engineVersion}`, disclaimer: DISCLAIMER
    },
    disclaimer: DISCLAIMER
  };
}

export function summary(input) {
  const state = requireState(input);
  const pivots = choosePivots(state);
  const { unresolved, strategyMix, dominantApproach, shareCard, disclaimer, ...results } = scoreboard(state);
  return deepFreeze({ ...results, unresolved, retrospective: retrospect(state, pivots, nextTip(state, tally(state).lost)), pivots, strategyMix, dominantApproach, shareCard, disclaimer });
}
