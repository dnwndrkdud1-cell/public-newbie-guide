// 이번 턴에 고를 수 있는 것과, 팀장이 아는 만큼으로 본 전망.

import { ACTIONS } from '../data/actions.js';
import { AFFINITY, APPROACHES, GROUP_LABELS, MANAGE } from '../data/balance.js';
import { ODDS_LABELS, RESPONSE_NOTES, SHORTCUT_ODDS_LABELS, UNSAFE_RISK } from '../data/feedback.js';
import { CONTEXTS } from '../data/candidates.js';
import { CONTEXT_CAPACITY, estimatedFit, hiddenCandidate } from './candidates.js';
import { difficultyOf, eventById, textValues } from './schedule.js';
import { evaluateRules, teamFacts } from './rules.js';
import { estimate, HABIT_KNOWN_AT } from './view.js';
import { rand } from './rng.js';
import { clamp, deepFreeze, fill, mean } from './util.js';

const HABIT_BASE = 66;

/** 같은 방식을 최근 네 번 가운데 몇 번 썼는가 */
function recentUse(state, approach) {
  const list = state.internal.recent;
  let count = 0;
  for (let i = Math.max(0, list.length - 4); i < list.length; i++) if (list[i].approach === approach) count++;
  return count;
}

/**
 * 성공 전망. view가 'actual'이면 실제값(판정용), 'known'이면 팀장이 아는 만큼(화면용).
 * 결과 화면에서 이유를 설명할 수 있도록 항목별 기여를 함께 돌려준다.
 */
export function outlook(state, spec, view, mods) {
  const { approach, member, skill, severity, manage } = spec;
  const A = APPROACHES[approach];
  const actual = view === 'actual';
  const stat = (m, key) => (actual ? m.stats[key] : estimate(m, key).guess);
  const factors = [];
  const add = (key, effect) => {
    if (Math.abs(effect) >= 0.005) factors.push({ key, effect });
  };

  const people = member ? [member] : state.team.filter((m) => m.status === 'active');
  // 팀장이 직접 하는 일은 팀원 사정에 거의 영향을 받지 않는다.
  const reliance = approach === 'direct' || (manage && !skill) ? 0 : approach === 'safety' ? 0.5 : 1;

  if (skill) add('skill', ((mean(people.map((m) => stat(m, skill))) - 50) / 100) * (manage ? MANAGE.skillWeight : A.skillWeight));
  if (reliance) {
    if (member) {
      const c = hiddenCandidate(member.candidateId);
      const knows = actual || member.insight >= HABIT_KNOWN_AT;
      const fit = knows ? member.fit : estimatedFit(c, member.contextId);
      add('fit', ((fit - 50) / 100) * 0.18 * reliance);
      if (knows) add('habit', AFFINITY[c.pattern.id][approach] * (member.habit / HABIT_BASE) * reliance);
    }
    add('load', (-Math.max(0, mean(people.map((m) => m.stats.load)) - 60) / 100) * 0.3 * reliance);
    add('burnout', (-Math.max(0, mean(people.map((m) => m.stats.burnout)) - 45) / 100) * 0.35 * reliance);
    add('trust', ((state.dept.trust - 50) / 100) * 0.12 * reliance);
  }
  if (!manage) {
    add('process', ((state.dept.process - 30) / 100) * 0.16);
    add('severity', -(severity - 1) * 0.05);
    add('team', mods.odds);
  }
  add('difficulty', difficultyOf(state.difficulty).odds);
  add('stamina', (-Math.max(0, 35 - state.lead.stamina) / 100) * (approach === 'direct' ? 0.8 : 0.5));
  add('repeat', -0.05 * Math.max(0, recentUse(state, approach) - 1));

  const base = manage ? (skill ? MANAGE.base : MANAGE.baseSimple) : A.base;
  return { p: clamp(base + factors.reduce((a, f) => a + f.effect, 0), 0.05, 0.97), factors };
}

const oddsBand = (p) => (p >= 0.66 ? 'high' : p >= 0.45 ? 'mid' : 'low');

/** 문제를 풀지 않고 넘기는 선택인가. 전망도 "잘 풀릴까"가 아니라 "당장 넘어갈까"로 말한다. */
export const isShortcut = ({ group, safety }) => group === 'shortcut' || safety === 'unsafe';

function finish(state, choice, spec, mods, block) {
  const { p } = outlook(state, spec, 'known', mods);
  const odds = oddsBand(p);
  const A = APPROACHES[choice.approach];
  const short = choice.cost.ap > state.lead.ap;
  const blocked = block ?? (short ? { code: 'INSUFFICIENT_AP', reason: `행동 포인트가 ${choice.cost.ap - state.lead.ap} 모자랍니다.` } : null);
  return {
    ...choice,
    approachLabel: A.label, groupLabel: GROUP_LABELS[choice.group],
    odds, oddsLabel: (isShortcut(choice) ? SHORTCUT_ODDS_LABELS : ODDS_LABELS)[odds],
    featured: false, recommended: false,
    available: !blocked, blockedCode: blocked?.code ?? null, blockedReason: blocked?.reason ?? null
  };
}

function eventChoices(state, mods) {
  const { event } = state.current;
  const source = eventById(event.id);
  const member = state.team.find((m) => m.memberId === event.memberId);
  const values = textValues(state, event.memberId, event.otherId);
  return source.responses.map((r) => {
    const note = RESPONSE_NOTES[r.approach];
    const choice = finish(state, {
      id: r.id, kind: 'event', approach: r.approach, group: APPROACHES[r.approach].group,
      label: fill(r.label, values), gain: note.gain, risk: r.safety === 'unsafe' ? UNSAFE_RISK : note.risk,
      targetId: event.memberId, targetAlias: event.alias,
      cost: { ap: r.ap, hours: APPROACHES[r.approach].hours }, safety: r.safety
    }, { approach: r.approach, member, skill: source.skill, severity: source.severity }, mods, null);
    choice.featured = true;
    return choice;
  });
}

// ── 관리 턴 ─────────────────────────────────────────────────

function blockFor(state, action, member) {
  const later = (reason) => ({ code: 'CHOICE_UNAVAILABLE', reason });
  if (action.minWeek && state.week < action.minWeek) return later(`${action.minWeek}주차부터 할 수 있습니다.`);
  if (action.minProcess && state.dept.process < action.minProcess) return later('먼저 절차를 조금 더 정리해야 합니다. 자동화할 순서가 아직 없습니다.');
  if (action.minPractice && member && member.stats.practice < action.minPractice) return later(`${member.alias}에게는 아직 이릅니다. 실무를 조금 더 익혀야 합니다.`);
  return null;
}

function manageChoices(state, mods) {
  const active = state.team.filter((m) => m.status === 'active');
  const out = [];
  const push = (action, member, desk) => {
    const values = { ...textValues(state, (member ?? active[0]).memberId), d: desk?.label };
    const parts = ['M', action.id];
    if (action.scope === 'member') parts.push(member.memberId);
    if (desk) parts.push(desk.id);
    out.push(finish(state, {
      id: parts.join(':'), kind: 'manage', approach: action.approach, group: action.group,
      label: fill(action.label, values), gain: action.gain, risk: action.risk,
      targetId: member?.memberId ?? null, targetAlias: member?.alias ?? null,
      cost: { ap: action.ap, hours: action.hours }, safety: action.safety ?? 'neutral'
    }, { approach: action.approach, member, skill: action.check, severity: 1, manage: true }, mods, blockFor(state, action, member)));
  };

  for (const action of ACTIONS) {
    if (action.minTeam && active.length < action.minTeam) continue;
    if (action.weeks && (state.week < action.weeks[0] || state.week > action.weeks[1])) continue;
    if (action.perDesk) {
      for (const member of active) {
        if (state.internal.moved.includes(member.memberId)) continue;
        for (const desk of CONTEXTS) {
          const seated = active.filter((m) => m.contextId === desk.id).length;
          if (desk.id !== member.contextId && seated < CONTEXT_CAPACITY) push(action, member, desk);
        }
      }
    } else if (action.scope === 'member') {
      for (const member of active) push(action, member, null);
    } else push(action, null, null);
  }
  return markFeatured(state, out);
}

/** 먼저 보여 줄 6~8개. 지금 상황에 필요한 정도를 매겨 묶음마다 고루 뽑는다. */
function markFeatured(state, choices) {
  const f = teamFacts(state);
  const byId = new Map(state.team.map((m) => [m.memberId, m]));
  const need = (choice, action) => {
    const m = byId.get(choice.targetId);
    const guess = (key) => (m ? estimate(m, key).guess : mean(f.people.map((p) => estimate(p.m, key).guess)));
    const { process, backlog, breachRisk, trust } = state.dept;
    switch (action) {
      case 'talk': return 20 + m.stats.burnout * 0.6 + (100 - m.insight) * 0.25 + (50 - trust) * 0.2;
      case 'observe': return 52 - m.insight * 0.7;
      case 'praise': return 24 + (60 - guess('efficacy')) * 0.5;
      case 'handover': return 30 + (70 - guess('practice')) * 0.7 + (60 - guess('review')) * 0.3;
      case 'pair': return 30 + (65 - guess('review')) * 0.6;
      case 'train_work': return 26 + (66 - guess('practice')) * 0.8;
      case 'train_check': return 28 + (66 - guess('review')) * 0.8;
      case 'drill': return 18 + (60 - guess('security')) * 0.5 + breachRisk * 0.35;
      case 'checklist': return 46 - process * 0.35;
      case 'forms': return 32 - process * 0.1;
      case 'rpa': return choice.available ? 40 - state.dept.automation * 0.4 : 8;
      case 'scope_delegate': return choice.available ? 20 + guess('practice') * 0.4 : 4;
      // 끝내지 못한 중대사고를 줄이는 관리 행동은 이것뿐이라, 할 수 있으면 언제나 먼저 보여 준다.
      case 'review': return state.work.criticalOpen && choice.available ? 1000 : 22 + state.dept.complaintRisk * 0.35;
      case 'direct': return 18 + (backlog / Math.max(1, f.size)) * 4;
      case 'ask_help': return 18 + (backlog / Math.max(1, f.size)) * 4.4;
      case 'negotiate': return 16 + (backlog / Math.max(1, f.size)) * 3 + (70 - state.dept.timeliness) * 0.3;
      case 'rebalance': return 8 + spread(f) * 1.4;
      case 'reassign': return choice.available ? 6 + (estimatedFit(hiddenCandidate(m.candidateId), choice.id.split(':')[3]) - estimatedFit(hiddenCandidate(m.candidateId), m.contextId)) * 0.9 : 0;
      case 'rest_team': return 10 + f.avgBurnout * 0.6;
      case 'rest_lead': return 10 + (100 - state.lead.stamina) * 0.55;
      default: return 20;
    }
  };
  const ranked = choices
    .map((choice) => {
      const action = choice.id.split(':')[1];
      return { choice, action, score: need(choice, action) + 9 * rand(state.seed, 'feature', state.turn, choice.id) + (choice.available ? 0 : -40) };
    })
    .sort((a, b) => b.score - a.score || (a.choice.id < b.choice.id ? -1 : 1));

  const picked = [];
  const used = new Set();
  const take = (group, count) => {
    for (const { choice, action } of ranked) {
      if (count === 0) return;
      if (choice.group !== group || used.has(action) || action === 'hold') continue;
      used.add(action);
      picked.push(choice);
      count--;
    }
  };
  take('people', 1);
  take('teach', 2);
  take('system', 1);
  take('work', 1);
  take('rest', 1);
  take('shortcut', 1);
  picked.push(choices.find((c) => c.id === 'M:hold'));
  for (const choice of picked) choice.featured = true;
  return choices;
}

function spread(f) {
  const loads = f.people.map((p) => p.m.stats.load);
  return loads.length ? Math.max(...loads) - Math.min(...loads) : 0;
}

// 상태는 얼어 있어 바뀌지 않으므로, 같은 상태에 대한 목록은 한 번만 만든다.
const cache = new WeakMap();

/** 추천 표시를 붙이기 전의 선택지 전체. 얼려서 돌려준다. */
export function listChoices(state) {
  if (state.phase !== 'decision') return Object.freeze([]);
  const saved = cache.get(state);
  if (saved) return saved;
  const { mods } = evaluateRules(state);
  const list = deepFreeze(state.current.type === 'event' ? eventChoices(state, mods) : manageChoices(state, mods));
  if (Object.isFrozen(state)) cache.set(state, list);
  return list;
}
