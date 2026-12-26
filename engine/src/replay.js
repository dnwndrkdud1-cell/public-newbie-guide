// "같은 업무 하루만 다시": 결정 하나를 바꿔 처음부터 다시 돌린다.
// 난수가 (시드, 턴, 용도)로만 정해지므로 바꾼 결정 말고는 운이 같다.

import { SLOT_LABELS } from '../data/balance.js';
import { assignTeam, createGame, requireState, step } from './engine.js';
import { listChoices } from './choices.js';
import { eventById } from './schedule.js';
import { compact, mainApproach, scoreGap } from './score.js';
import { deepFreeze, particle, round1 } from './util.js';
import { fail } from './errors.js';

function begin(state) {
  return assignTeam(createGame(state.seed, state.difficulty, state.mode), state.assignments);
}

export function needTurn(turn, max) {
  if (!Number.isInteger(turn) || turn < 1 || turn > max) fail('INVALID_TURN', { turn: String(turn), min: 1, max });
}

/** 그 판을 되짚으며 어느 턴이든 결정 직전의 상태를 준다. 한 번 지나간 턴은 다시 계산하지 않는다. */
export function rewind(state) {
  const past = [begin(state)];
  return (turn) => {
    while (past.length < turn) past.push(step(past.at(-1), state.history[past.length - 1].choiceId));
    return past[turn - 1];
  };
}

/** turn번째 결정을 내리기 직전의 상태 */
export function stateAt(input, turn) {
  const state = requireState(input);
  if (state.phase === 'assign') fail('WRONG_PHASE', { phase: state.phase });
  needTurn(turn, state.history.length + (state.phase === 'decision' ? 1 : 0));
  return rewind(state)(turn);
}

/** 처음부터 그대로 다시 돌린 상태. 저장 파일 검사에 쓴다. */
export function resimulate(state) {
  if (state.phase === 'assign') return createGame(state.seed, state.difficulty, state.mode);
  return state.history.reduce((s, h) => step(s, h.choiceId), begin(state));
}

const cheapest = (list) => [...list].sort((a, b) => a.cost.ap - b.cost.ap || (a.id < b.id ? -1 : 1))[0];

/** 원래 결정을 쓸 수 없을 때 가장 비슷한 선택을 찾는다. 지름길은 이어 가지 않는다. */
function substitute(state, choiceId, approach) {
  const all = listChoices(state);
  const open = all.filter((c) => c.available);
  const action = choiceId?.startsWith('M:') ? choiceId.split(':')[1] : null;
  const same = action ? open.filter((c) => c.id.split(':')[1] === action) : [];
  const alike = same.length ? same : open.filter((c) => c.approach === approach && c.group !== 'shortcut');
  const calm = open.filter((c) => c.safety !== 'unsafe' && c.group !== 'shortcut');
  const why = !choiceId ? '원래 판이 먼저 끝나서'
    : all.some((c) => c.id === choiceId) ? '행동 포인트나 조건이 달라져 원래 선택을 쓸 수 없어서'
      : '바뀐 결정 때문에 다른 상황이 와서';
  const how = !alike.length ? '행동 포인트가 가장 적게 드는 선택으로' : choiceId ? '같은 방식의 선택으로' : '가장 많이 쓴 방식으로';
  return { used: cheapest(alike.length ? alike : calm.length ? calm : open), reason: `${why}, ${how} ${choiceId ? '바꿨습니다' : '이어 갔습니다'}.` };
}

// 비교 문장에 쓰는 항목: [이름, 단위, 클수록 좋은가, 눈에 띄는 변화]
const FACTS = {
  processedRate: ['처리율', '%p', true, 4], timeliness: ['납기', '', true, 6], accuracyRate: ['정확도', '%p', true, 1.5],
  growth: ['평균 성장', '', true, 1], process: ['절차 성숙도', '', true, 6], recurrenceRate: ['재발률', '%p', false, 8],
  stamina: ['팀장 체력', '', true, 6], avgBurnout: ['평균 소진', '', false, 6], trust: ['팀 신뢰', '', true, 6],
  weeksSurvived: ['버틴 기간', '주', true, 1]
};

/**
 * 왜 점수가 움직였는지. 총점이 간 방향을 먼저, 영향을 크게 준 것부터 둘까지 말하고 반대쪽도 하나 알려 준다.
 * 버틴 기간이 크게 다르면 나머지 지표는 같은 조건이 아니므로 반대쪽은 말하지 않는다.
 */
function reasons(before, after, up) {
  const rows = scoreGap(before, after).filter((r) => r.change !== 0).map((r) => {
    const [name, unit, high, notable] = FACTS[r.key];
    return { text: `${name} ${r.change > 0 ? '+' : ''}${r.change}${unit}`, good: r.change > 0 === high, points: Math.abs(r.points), size: Math.abs(r.change) / notable };
  });
  const gap = Math.abs(after.weeks.length - before.weeks.length);
  const list = (good) => rows.filter((r) => r.good === good && (r.size >= 0.5 || r.points >= 0.3))
    .sort((x, y) => y.points - x.points || y.size - x.size).slice(0, good === up ? 2 : gap < 3 ? 1 : 0).map((r) => r.text).join(', ');
  const say = (good) => (list(good) ? `${good ? '좋아진 것' : '나빠진 것'}: ${list(good)}.` : '');
  return list(up) ? `${say(up)} ${say(!up)}`.trim() : '';
}

function headline(original, changed, before, after) {
  const label = `‘${original.label}’ 대신 ‘${changed.label}’${particle(changed.label, '을/를')} 골랐다면`;
  const [a, b] = [compact(before), compact(after)];
  const why = reasons(before, after, b.total >= a.total);
  const say = (...parts) => [label, ...parts].filter(Boolean).join(' ');
  if (a.endingId !== b.endingId) {
    const ending = !b.endingId ? '판이 끝나지 않고 이어집니다.'
      : !a.endingId ? `판이 "${b.endingTitle}"${particle(b.endingTitle, '으로/로')} 끝납니다.`
        : `결말이 "${a.endingTitle}"에서 "${b.endingTitle}"${particle(b.endingTitle, '으로/로')} 바뀝니다.`;
    return say(ending, `총점은 ${a.total}점에서 ${b.total}점이 됩니다.`, why);
  }
  if (Math.abs(b.total - a.total) < 1) return say('총점은 거의 같습니다.', why, '이 하루보다 다른 날의 결정이 더 컸습니다.');
  const same = before.ending?.type === 'failure' ? '결말은 그대로입니다. 이 하루만 바꿔서는 모자랐습니다.' : '';
  return say(`총점이 ${a.total}점에서 ${b.total}점으로 ${b.total > a.total ? '오릅니다' : '내려갑니다'}.`, why, same);
}

export function replay(input, turn, choice, options = {}) {
  const state = requireState(input);
  if (state.phase === 'assign') fail('WRONG_PHASE', { phase: state.phase });
  needTurn(turn, state.history.length);
  return rerun(state, turn, choice, options.after ?? 'original', rewind(state)(turn));
}

/** before(그 턴의 결정 직전 상태)에서 choice를 고르고, 나머지는 원래대로 이어 간다. */
export function rerun(state, turn, choice, after, before) {
  const entry = state.log[turn - 1];
  const original = { choiceId: entry.decision.choiceId, label: entry.decision.label };

  let s = step(before, choice);
  const changed = { choiceId: s.log.at(-1).decision.choiceId, label: s.log.at(-1).decision.label };
  const substitutions = [];
  let baselineState = state;

  if (after === 'stop') {
    baselineState = step(before, original.choiceId);
  } else {
    // 진행 중인 판은 같은 턴까지만, 끝난 판은 새 결말이 날 때까지 이어 간다.
    const limit = state.phase === 'ended' ? Infinity : state.history.length;
    const habit = mainApproach(state);
    while (s.phase === 'decision' && s.log.length < limit) {
      const past = state.log[s.log.length];
      const choiceId = past?.decision.choiceId ?? null;
      const found = choiceId && listChoices(s).find((c) => c.id === choiceId && c.available);
      if (found) s = step(s, choiceId);
      else {
        const { used, reason } = substitute(s, choiceId, past?.decision.approach ?? habit);
        substitutions.push({ turn: s.turn, originalChoiceId: choiceId, usedChoiceId: used.id, reason });
        s = step(s, used.id);
      }
    }
  }

  const baseline = compact(baselineState);
  const variant = compact(s);
  const delta = Object.fromEntries(
    ['total', 'weeksSurvived', 'processedRate', 'accuracyRate', 'recurrenceRate', 'stamina', 'avgBurnout', 'growth', 'escaped']
      .map((k) => [k, round1(variant[k] - baseline[k])])
  );
  const ids = (x) => x.log.filter((e) => e.eventId).map((e) => e.eventId);
  const only = (a, b) => {
    const other = new Set(ids(b));
    return [...new Set(ids(a))].filter((id) => !other.has(id)).map((id) => eventById(id).title);
  };
  return deepFreeze({
    turn, week: entry.week, slotLabel: SLOT_LABELS[entry.slot], original, changed,
    state: s, baseline, variant, delta, substitutions,
    eventsOnlyInBaseline: only(baselineState, s), eventsOnlyInVariant: only(s, baselineState),
    verdict: changed.choiceId === original.choiceId ? '같은 결정이라 결과도 같습니다.' : headline(original, changed, baselineState, s)
  });
}
