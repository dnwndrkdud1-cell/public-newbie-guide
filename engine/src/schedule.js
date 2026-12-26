// 다음 턴의 상황 만들기: 업무량, 관찰 한 줄, 사건 추첨.

import { REGULAR_EVENTS, CRISES } from '../data/events.js';
import { DIFFICULTIES, SEVERITY_LABELS, SLOT_LABELS, WORK } from '../data/balance.js';
import { CATEGORY_LABELS } from '../data/glossary.js';
import { DESK_CLUES, FATIGUE_CLUES, HABIT_CLUES, HEADLINES } from '../data/clues.js';
import { getContext } from './candidates.js';
import { makeArtifact } from './artifacts.js';
import { evaluateRules, teamFacts } from './rules.js';
import { habitStage } from './ledger.js';
import { nextLine } from './lines.js';
import { pick, rand, stochasticRound } from './rng.js';
import { clamp, fill, josa } from './util.js';

const EVENT_BY_ID = new Map([...REGULAR_EVENTS, ...CRISES].map((e) => [e.id, e]));
export const eventById = (id) => EVENT_BY_ID.get(id);
export const difficultyOf = (id) => DIFFICULTIES.find((d) => d.id === id);

/** 1 월요일, 2 수요일, 3 금요일 */
const slotOf = (turn) => ((turn - 1) % 3) + 1;

/** 이 사건이 지금 이 사람에게 일어날 수 있는가 */
export function isEligible(event, state, member, activeSize, turn) {
  const w = event.when;
  const week = Math.ceil(turn / 3);
  const s = member.stats;
  if (event.desks && !event.desks.includes(member.contextId)) return false;
  if (w.weeks && (week < w.weeks[0] || week > w.weeks[1])) return false;
  if (w.slot && slotOf(turn) !== w.slot) return false;
  if (w.team && activeSize < w.team) return false;
  if (w.diff && !w.diff.includes(state.difficulty)) return false;
  if (w.minHelp !== undefined && s.help < w.minHelp) return false;
  if (w.maxHelp !== undefined && s.help > w.maxHelp) return false;
  if (w.minLoad !== undefined && s.load < w.minLoad) return false;
  if (w.minBurnout !== undefined && s.burnout < w.minBurnout) return false;
  if (w.minPractice !== undefined && s.practice < w.minPractice) return false;
  if (w.minEfficacy !== undefined && s.efficacy < w.minEfficacy) return false;
  if (w.minBacklog !== undefined && state.dept.backlog < w.minBacklog) return false;
  if (w.maxStamina !== undefined && state.lead.stamina > w.maxStamina) return false;
  return true;
}

/** 약한 곳에서 사건이 더 자주 생기게 하는 배수 */
function pressureOn(event, state, member) {
  const s = member.stats;
  switch (event.category) {
    case 'privacy':
    case 'approval': return (1.35 - s.security / 140) * (1.12 - state.dept.process / 350);
    case 'data':
    case 'doc':
    case 'money': return 1.35 - s.review / 140;
    case 'people': return 0.8 + s.burnout / 120;
    case 'time': return 0.8 + s.load / 150;
    case 'civil': return 0.85 + state.dept.complaintRisk / 150;
    case 'tool': return 0.75 + state.dept.automation / 60;
    default: return 1;
  }
}

/**
 * 평소 사건 추첨. 사건마다 (시드, 턴)으로 정해진 고유한 운이 있고 거기에 상황 배수를 곱해 가장 큰 것을 뽑는다.
 * 그래서 결정을 하나 바꿔도 상황이 비슷하면 같은 사건이 나온다.
 */
export function drawEvent(state, turn, f = teamFacts(state)) {
  const seen = new Set(state.internal.seen);
  const last = state.internal.lastEvent;
  let best = null;
  for (const event of REGULAR_EVENTS) {
    if (seen.has(event.id)) continue;
    const luck = 0.16 + rand(state.seed, 'event', turn, event.id);
    for (const { m, c } of f.people) {
      if (!isEligible(event, state, m, f.size, turn)) continue;
      const lean = event.lean[c.pattern.id] ?? 0.9;
      let score = luck * (1 + (lean - 1) * (m.habit / 66)) * pressureOn(event, state, m) * (event.boost[state.difficulty] ?? 1);
      score *= 0.7 + 0.3 * rand(state.seed, 'who', turn, event.id, m.candidateId);
      if (last && last.category === event.category) score *= 0.5;
      if (last && last.memberId === m.memberId && f.size > 1) score *= 0.75;
      if (!best || score > best.score) best = { score, event, memberId: m.memberId };
    }
  }
  return best;
}

export function textValues(state, memberId, otherId = null) {
  const alias = (id) => state.team.find((m) => m.memberId === id)?.alias ?? '팀원';
  return {
    n: alias(memberId),
    m: otherId ? alias(otherId) : '동료',
    t: state.team.filter((m) => m.status === 'active').length > 1 ? '팀원들이' : josa(alias(memberId), '이/가')
  };
}

function otherMember(f, memberId, seed, turn) {
  const others = f.people.map((p) => p.m.memberId).filter((id) => id !== memberId);
  return others.length ? pick(others, seed, 'other', turn) : null;
}

function buildEvent(state, turn, event, memberId, otherId, origin) {
  const member = state.team.find((m) => m.memberId === memberId);
  const values = textValues(state, memberId, otherId);
  return {
    id: event.id, title: event.title, category: event.category, categoryLabel: CATEGORY_LABELS[event.category],
    kind: event.kind, severity: event.severity, severityLabel: SEVERITY_LABELS[event.severity],
    memberId, alias: member.alias, otherId, contextId: member.contextId,
    text: fill(event.text, values), quote: fill(event.quote, values),
    crisis: event.crisis, origin,
    artifact: event.artifact ? makeArtifact(event.artifact, `${state.seed}/${turn}/${event.id}`) : null
  };
}

function workload(state, turn, slot, f) {
  const D = difficultyOf(state.difficulty);
  const week = Math.ceil(turn / 3);
  const wave = 0.9 + 0.2 * rand(state.seed, 'wave', week);
  const volume = f.people.reduce((a, p) => a + getContext(p.m.contextId).volume, 0) / Math.max(1, f.size);
  const expected = (WORK.perMember * f.fullSize * volume + WORK.base) * D.arrival * wave * WORK.slotShare[slot];
  const arriving = stochasticRound(expected, state.seed, 'arrive', turn);
  const { speed } = evaluateRules(state, f).mods;
  const capacity = Math.round(f.people.reduce((a, p) => a + memberCapacity(p, state) * speed, 0));
  const ratio = (arriving + state.dept.backlog * 0.5) / Math.max(1, capacity);
  const pressure = ratio < 0.95 ? 'easy' : ratio < 1.35 ? 'normal' : ratio < 2.1 ? 'tight' : 'flood';
  return {
    arriving, backlog: state.dept.backlog, capacity, pressure,
    text: `새로 들어올 일 ${arriving}건, 밀린 일 ${state.dept.backlog}건. 팀이 끝낼 수 있는 양은 약 ${capacity}건입니다.`
  };
}

/** 한 사람이 한 턴에 처리할 수 있는 건수(소수) */
export function memberCapacity({ m, c }, state) {
  const s = m.stats;
  // 느린 습관은 알맞은 피드백이 쌓이면 함께 풀린다.
  const pace = c.pattern.speed < 1 ? 1 + (c.pattern.speed - 1) * (m.habit / 66) : c.pattern.speed;
  return WORK.throughput * (0.55 + 0.0092 * s.practice) * (0.78 + 0.0042 * m.fit) * pace
    * (1 - 0.0034 * s.burnout) * (1 + state.dept.automation * 0.0032)
    * (1 + Math.max(0, s.load - 60) * 0.003);   // 밀리면 무리해서 더 한다. 대신 소진이 오른다.
}

/** 관찰 한 줄. away는 이번 사건에서 쉬는 날인 사람이라 관찰하지 않는다. */
function clueFor(state, turn, f, away) {
  const here = f.people.filter((p) => p.m.memberId !== away);
  if (!here.length) return null;
  const { m, c } = pick(here, state.seed, 'clue-who', turn);
  const roll = rand(state.seed, 'clue-kind', turn);
  const habit = HABIT_CLUES[c.pattern.id][['strong', 'mild', 'better'][habitStage(m.habit)]];
  const desk = DESK_CLUES[m.contextId];
  const pools = m.stats.burnout >= 55 && roll < 0.4 ? [FATIGUE_CLUES, habit, desk] : roll > 0.68 ? [desk, habit] : [habit, desk];
  // 이번 판에서 아직 안 쓴 문장을 먼저 찾고, 다 썼으면 가장 오래전에 쓴 것을 다시 쓴다.
  const used = state.internal.clues;
  let template = null;
  for (const pool of pools) {
    const start = Math.floor(rand(state.seed, 'clue-text', turn) * pool.length);
    template = [...pool.slice(start), ...pool.slice(0, start)].find((x) => !used.includes(x)) ?? null;
    if (template) break;
  }
  template ??= [...pools[0]].sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))[0];
  return { memberId: m.memberId, alias: m.alias, template, text: fill(template, { n: m.alias }) };
}

/** 이번 주 금요일에 두 번째 사건이 오는가 */
function hasSecondEvent(state, week, f) {
  const D = difficultyOf(state.difficulty);
  const open = state.issues.filter((i) => i.status === 'open').length;
  const stress = clamp((state.dept.complaintRisk - 30) / 200 + state.dept.backlog / (Math.max(1, f.size) * 40) + open * 0.03, 0, 0.35);
  return rand(state.seed, 'second', week) < D.secondEvent + stress;
}

/** 초안 상태 d에 다음 턴의 상황을 채운다. 비상 사건 대기열이 있으면 먼저 꺼낸다. */
export function openTurn(d, turn) {
  const week = Math.ceil(turn / 3);
  const slot = slotOf(turn);
  d.turn = turn;
  d.week = week;
  d.slot = slot;
  const f = teamFacts(d);
  const load = workload(d, turn, slot, f);

  let event = null;
  if (slot !== 1 && f.size) {
    const [crisis, ...waiting] = d.internal.queue;
    if (crisis) {
      d.internal.queue = waiting;
      const known = f.people.some((p) => p.m.memberId === crisis.memberId);
      const memberId = known ? crisis.memberId : pick(f.people, d.seed, 'crisis-who', turn).m.memberId;
      event = buildEvent(d, turn, eventById(crisis.eventId), memberId, otherMember(f, memberId, d.seed, turn), crisis.origin);
    } else if (slot === 2 || hasSecondEvent(d, week, f)) {
      const drawn = drawEvent(d, turn, f);
      if (drawn) event = buildEvent(d, turn, drawn.event, drawn.memberId, otherMember(f, drawn.memberId, d.seed, turn), null);
    }
  }

  const clue = clueFor(d, turn, f, event && eventById(event.id).away ? event.otherId : null);
  if (clue) {
    const m = d.team.find((x) => x.memberId === clue.memberId);
    m.observations = [...m.observations, { turn, source: 'clue', text: clue.text }];
    m.insight = clamp(m.insight + 3, 0, 100);
    d.internal.clues = [...d.internal.clues, clue.template];
  }

  const day = `${week}주차 ${SLOT_LABELS[slot]}`;
  const mood = () => (slot === 1 ? nextLine(d, `monday:${load.pressure}`, HEADLINES.monday[load.pressure]) : nextLine(d, 'friday', HEADLINES.friday));
  d.current = {
    turn, week, slot, slotLabel: SLOT_LABELS[slot],
    type: event ? 'event' : 'manage',
    headline: event ? `${day}: ${event.title}` : `${day}. ${mood()}`,
    workload: load,
    clue: clue && { memberId: clue.memberId, alias: clue.alias, text: clue.text },
    event
  };
}
