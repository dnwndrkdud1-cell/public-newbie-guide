// 게임의 뼈대: 만들기, 배정하기, 한 턴 진행하기.
// 모든 함수는 받은 상태를 건드리지 않고 새 상태를 돌려준다.

import { DIFFICULTIES, MODES, START_DEPT, TOTAL_TURNS } from '../data/balance.js';
import { ENGINE_VERSION, SCHEMA_VERSION } from './version.js';
import { actualFit, CONTEXT_CAPACITY, drawDeck, getContext, hiddenCandidate, normalizeSeed } from './candidates.js';
import { listChoices } from './choices.js';
import { countCritical, scanCrises } from './crisis.js';
import { resolveDecision } from './decision.js';
import { tickEscalations, tickIssues } from './issues.js';
import { createLedger } from './ledger.js';
import { evaluateRules } from './rules.js';
import { openTurn } from './schedule.js';
import { findFailure, survivalEnding } from './score.js';
import { checkLeaving, doWork, drainLead, livePeople, noteChange } from './work.js';
import { closeWeek, emptyWeek } from './weekly.js';
import { deepFreeze, round2 } from './util.js';
import { fail } from './errors.js';

const RULE_NEWS_GAP = 12;

export function createGame(seed, difficulty = 'normal', mode = 'basic') {
  const key = normalizeSeed(seed);
  const D = DIFFICULTIES.find((d) => d.id === difficulty) ?? fail('INVALID_DIFFICULTY', { difficulty: String(difficulty) });
  const M = MODES.find((m) => m.id === mode) ?? fail('INVALID_MODE', { mode: String(mode) });
  const { deck, offered } = drawDeck(key);
  return deepFreeze({
    schemaVersion: SCHEMA_VERSION, engineVersion: ENGINE_VERSION,
    seed: key, difficulty: D.id, mode: M.id,
    phase: 'assign', turn: 0, week: 0, slot: 0,
    deck, offered: M.id === 'basic' ? offered : deck,
    assignments: [],
    lead: { stamina: D.stamina, ap: D.ap, apMax: D.ap, hoursThisWeek: 0 },
    dept: { ...START_DEPT },
    team: [],
    work: {
      arrived: 0, processed: 0, onTime: 0, errors: 0, caught: 0, escaped: 0, prevented: 0, recurred: 0,
      issuesResolved: 0, issuesExploded: 0, critical: 0, criticalOpen: 0
    },
    kinds: {}, issues: [], current: null, history: [], log: [], weeks: [], reviews: [], ending: null,
    internal: {
      seen: [], lastEvent: null, recent: [], counts: {}, queue: [], crisisAt: {}, ruleAt: {},
      clues: [], reworkRecent: [], moved: [], shown: {}, told: {}, changed: {}, hot: 0, leaving: null, breach: false, week: emptyWeek()
    }
  });
}

export function requireState(state) {
  const ok = state !== null && typeof state === 'object' && state.schemaVersion === SCHEMA_VERSION
    && ['assign', 'decision', 'ended'].includes(state.phase) && typeof state.seed === 'string'
    && Array.isArray(state.team) && Array.isArray(state.log) && state.internal !== null && typeof state.internal === 'object';
  if (!ok) fail('INVALID_STATE');
  // 엔진이 만든 상태는 얼어 있다. JSON으로 복사한 상태가 들어오면 원본을 건드리지 않게 따로 베낀다.
  return Object.isFrozen(state) ? state : JSON.parse(JSON.stringify(state));
}

/** 바꿀 부분만 베낀 초안. 이미 지난 기록은 얼어 있는 것을 함께 쓴다. */
function draftOf(state) {
  return {
    ...state,
    lead: { ...state.lead }, dept: { ...state.dept }, work: { ...state.work }, kinds: { ...state.kinds },
    team: state.team.map((m) => ({ ...m, stats: { ...m.stats } })),
    issues: state.issues.map((i) => ({ ...i })),
    history: [...state.history], log: [...state.log], weeks: [...state.weeks], reviews: [...state.reviews],
    internal: { ...state.internal, week: { ...state.internal.week, notes: [...state.internal.week.notes] } }
  };
}

/** 긴 소수가 쌓이지 않게 정리하고 얼린다. */
function seal(d) {
  d.lead.stamina = round2(d.lead.stamina);
  d.lead.hoursThisWeek = round2(d.lead.hoursThisWeek);
  for (const key of Object.keys(d.dept)) d.dept[key] = round2(d.dept[key]);
  for (const m of d.team) {
    for (const key of Object.keys(m.stats)) m.stats[key] = round2(m.stats[key]);
    m.habit = round2(m.habit);
    m.insight = round2(m.insight);
  }
  for (const key of Object.keys(d.kinds)) d.kinds[key] = { seen: d.kinds[key].seen, fix: round2(d.kinds[key].fix) };
  d.internal.reworkRecent = d.internal.reworkRecent.map(round2);
  return deepFreeze(d);
}

export function assignTeam(input, assignments) {
  const state = requireState(input);
  if (state.phase !== 'assign') fail('WRONG_PHASE', { phase: state.phase });
  if (!Array.isArray(assignments) || assignments.some((a) => a === null || typeof a !== 'object')) fail('INVALID_ASSIGNMENT');
  const [min, max] = MODES.find((m) => m.id === state.mode).teamSize;
  if (assignments.length < min || assignments.length > max) fail('TEAM_SIZE', { min, max, actual: assignments.length });

  const seats = {};
  const seen = new Set();
  const team = assignments.map(({ candidateId, contextId }, i) => {
    const c = hiddenCandidate(candidateId);
    getContext(contextId);
    if (!state.offered.includes(candidateId)) fail('CANDIDATE_NOT_OFFERED', { candidateId });
    if (seen.has(candidateId)) fail('DUPLICATE_CANDIDATE', { candidateId });
    seen.add(candidateId);
    seats[contextId] = (seats[contextId] ?? 0) + 1;
    if (seats[contextId] > CONTEXT_CAPACITY) fail('CONTEXT_CAPACITY', { contextId, max: CONTEXT_CAPACITY });
    return {
      memberId: 'm' + (i + 1), candidateId, alias: c.alias, nickname: c.nickname, contextId, status: 'active', leftTurn: null,
      stats: { ...c.stats }, startStats: { ...c.stats }, habit: c.habit, insight: 8, fit: actualFit(c, contextId), observations: []
    };
  });

  const d = { ...draftOf(state), phase: 'decision', team, assignments: assignments.map(({ candidateId, contextId }) => ({ candidateId, contextId })) };
  openTurn(d, 1);
  return seal(d);
}

function finishTurn(d) {
  const failure = findFailure(d);
  if (failure) {
    d.ending = failure;
  } else if (d.slot === 3) {
    closeWeek(d);
    // 월말 검수로 체력이 바닥날 수 있으므로 한 번 더 본다.
    d.ending = findFailure(d) ?? (d.turn === TOTAL_TURNS ? survivalEnding(d) : null);
  }
  if (d.ending) {
    d.phase = 'ended';
    d.current = null;
    return;
  }
  if (d.slot === 3) {
    d.lead.ap = d.lead.apMax;
    d.lead.hoursThisWeek = 0;
  }
  openTurn(d, d.turn + 1);
}

/** 결정 하나와 그날의 업무·사람 변화까지 적용한 초안. 기록과 다음 날 준비는 하지 않는다. */
function play(state, chosen) {
  const d = draftOf(state);
  const { mods, synergies, bottlenecks } = evaluateRules(d);
  const ledger = createLedger(d);

  // 1) 결정과 직접 효과
  const decided = resolveDecision(d, ledger, chosen, mods);
  d.internal.week.apUsed += chosen.cost.ap;
  const ripples = [...(decided.ripples ?? [])];

  // 2) 업무 흐름과 사람의 변화
  const flow = doWork(d, mods, decided.once);
  livePeople(d, mods, flow);
  drainLead(d, mods, chosen.cost.ap);

  // 3) 멀리 미치는 영향
  tickIssues(d, ripples);
  tickEscalations(d, ripples);
  checkLeaving(d, ripples);
  noteChange(d, ripples);
  scanCrises(d, ripples);
  if (d.work.critical > state.work.critical) ripples.push(countCritical(d));
  return { d, ledger, decided, ripples, synergies, bottlenecks };
}

/** 고를 수 있는 선택을 골랐을 때 그날 저녁의 모습. 여러 선택을 빠르게 견줄 때 쓴다. */
export const tryOut = (state, chosen) => play(state, chosen).d;

export function step(input, choice) {
  const state = requireState(input);
  if (state.phase === 'ended') fail('GAME_OVER', { endingId: state.ending.id });
  if (state.phase !== 'decision') fail('WRONG_PHASE', { phase: state.phase });
  const id = typeof choice === 'string' ? choice : choice?.id;
  const chosen = listChoices(state).find((c) => c.id === id) ?? fail('UNKNOWN_CHOICE', { choiceId: id === undefined ? null : String(id) });
  if (!chosen.available) fail(chosen.blockedCode, { choiceId: id, reason: chosen.blockedReason });

  const { d, ledger, decided, ripples, synergies, bottlenecks } = play(state, chosen);
  const { current } = d;

  // 4) 기록
  // 작동 중인 팀 조합·병목은 한동안 안 보여 준 것 하나만 알린다. 전체는 activeRules()로 볼 수 있다.
  const active = [...bottlenecks.map((rule) => ({ rule, type: 'bottleneck' })), ...synergies.map(({ rule }) => ({ rule, type: 'synergy' }))];
  const news = active.find(({ rule }) => d.turn - (d.internal.shown[rule.id] ?? -99) >= RULE_NEWS_GAP);
  if (news) {
    d.internal.shown = { ...d.internal.shown, [news.rule.id]: d.turn };
    ripples.push({ type: news.type, ruleId: news.rule.id, originTurn: null, weight: 0, text: `${news.rule.title}: ${news.rule.text}` });
  }
  const { event } = current;
  if (event) {
    d.internal.seen = event.crisis ? d.internal.seen : [...d.internal.seen, event.id];
    d.internal.lastEvent = { category: event.category, memberId: event.memberId };
  }
  d.log.push({
    turn: d.turn, week: d.week, slot: d.slot, type: current.type,
    situation: event ? event.text : `${current.headline} ${current.workload.text}`,
    eventId: event?.id ?? null, memberId: chosen.targetId,
    decision: { choiceId: chosen.id, label: chosen.label, approach: chosen.approach, ap: chosen.cost.ap },
    outcome: decided.outcome, outcomeLabel: decided.outcomeLabel, result: decided.result,
    why: decided.why, factors: decided.factors, next: decided.next,
    changes: ledger.changes(), ripples, impact: ledger.impact,
    safetyPath: decided.safetyPath, violation: decided.violation,
    after: {
      stamina: round2(d.lead.stamina), trust: round2(d.dept.trust), accuracy: round2(d.dept.accuracy), timeliness: round2(d.dept.timeliness),
      backlog: d.dept.backlog, complaintRisk: round2(d.dept.complaintRisk), breachRisk: round2(d.dept.breachRisk)
    }
  });
  d.history.push({ turn: d.turn, choiceId: chosen.id });
  if (event) d.internal.week.notes.push({ size: event.severity + (decided.outcome === 'fail' ? 2 : 0) + (event.crisis ? 3 : 0), text: `${event.title}: ${decided.outcomeLabel}` });
  for (const r of ripples) {
    if (r.type === 'issue' || r.type === 'people' || r.type === 'discovery') d.internal.week.notes.push({ size: 1 + Math.abs(r.weight), text: r.text });
  }

  finishTurn(d);
  return seal(d);
}
