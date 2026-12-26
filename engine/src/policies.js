// 자동 전략: 화면 없이 게임을 끝까지 돌려 전략을 비교하거나, '첫 부서'에서 추천 표시를 붙인다.
// 전략도 팀장이 아는 만큼(추정치)만 보고 고른다.

import { POLICIES, POLICY_BY_ID } from '../data/policies.js';
import { listChoices } from './choices.js';
import { suggestContexts } from './candidates.js';
import { assignTeam, createGame, requireState, step } from './engine.js';
import { teamFacts } from './rules.js';
import { difficultyOf } from './schedule.js';
import { estimate } from './view.js';
import { pick, rand } from './rng.js';
import { deepFreeze, mean } from './util.js';
import { fail } from './errors.js';

const ODDS_VALUE = { high: 0.7, mid: 0, low: -0.9 };

const policyOf = (id) => POLICY_BY_ID[id] ?? fail('UNKNOWN_POLICY', { policyId: String(id) });
export const listPolicies = () => deepFreeze(POLICIES.map(({ id, label, description, type }) => ({ id, label, description, type })));

/** 관리 행동의 대상이 얼마나 알맞은지. 약한 곳을 먼저 돕는다. */
function targetValue(state, choice, f) {
  const m = state.team.find((x) => x.memberId === choice.targetId);
  const guess = (key) => (m ? estimate(m, key).guess : mean(f.people.map((p) => estimate(p.m, key).guess)));
  switch (choice.id.split(':')[1]) {
    case 'handover': return (52 - guess('practice')) / 22 + (48 - guess('review')) / 40;
    case 'pair': case 'train_check': return (52 - guess('review')) / 22;
    case 'train_work': return (54 - guess('practice')) / 22;
    case 'drill': return (48 - guess('security')) / 26 + (state.dept.breachRisk - 30) / 22;
    case 'checklist': return (42 - state.dept.process) / 26;
    case 'forms': return (30 - state.dept.process) / 60;
    case 'rpa': return (guess('practice') - 45) / 40 - state.dept.automation / 60;
    case 'scope_delegate': return (guess('practice') - 48) / 16;
    case 'talk': return (m.stats.burnout - 32) / 18 + (34 - m.insight) / 40;
    case 'observe': return (30 - m.insight) / 14;
    case 'praise': return (48 - guess('efficacy')) / 24;
    case 'ask_help': case 'negotiate': return (state.dept.backlog - 3 * f.size) / (1.6 * f.size);
    case 'rebalance': {
      const loads = f.people.map((p) => p.m.stats.load);
      return (Math.max(...loads) - Math.min(...loads) - 18) / 10;
    }
    case 'review': return (state.dept.complaintRisk - 34) / 20 + state.work.criticalOpen;
    default: return 0;
  }
}

function scoreChoice(state, choice, policy, f) {
  const action = choice.kind === 'manage' ? choice.id.split(':')[1] : null;
  const stamina = state.lead.stamina;
  const hottest = Math.max(0, ...f.people.map((p) => p.m.stats.burnout));
  const target = f.people.find((p) => p.m.memberId === choice.targetId)?.m;
  let score = action ? policy.manage[action] ?? 0 : policy.event[choice.approach] ?? 0;
  score += ODDS_VALUE[choice.odds];
  if (action) score += targetValue(state, choice, f);

  // 위험한 선택을 얼마나 피하는가
  if (choice.safety === 'unsafe') score -= policy.careful * 1.4;
  if (choice.safety === 'safe') score += policy.careful * (state.current.event?.crisis || state.current.event?.severity === 3 ? 0.35 : 0.08);

  // 쉬어야 할 때
  const tired = Math.max(0, policy.restAt - stamina) / 7;
  if (action === 'rest_lead') score += tired * 1.7;
  if (action === 'hold') score += tired * 0.8;
  if (choice.approach === 'direct') score -= policy.restAt >= 40 ? tired * 0.7 : 0;
  score -= choice.cost.ap * tired * 0.18;
  if (action === 'rest_team') score += Math.max(0, hottest - policy.easeAt) / 5;
  if ((action === 'talk' || choice.approach === 'recover') && target) score += Math.max(0, target.stats.burnout - policy.easeAt) / 7;

  // 월요일에는 이번 주 사건에 쓸 행동 포인트를 남긴다.
  if (state.slot === 1) score -= Math.max(0, policy.reserve - (state.lead.ap - choice.cost.ap)) * 0.5;

  // 같은 행동만 되풀이하지 않는다.
  const key = action ? (choice.targetId ? `${action}:${choice.targetId}` : action) : choice.approach;
  const repeats = state.internal.recent.slice(-5).filter((r) => r.key === key).length;
  score -= repeats * (action ? 1.3 : 0.25) * (policy.type === 'contrast' ? 0.15 : 1);
  return score + 0.5 * rand(state.seed, 'policy', policy.id, state.turn, choice.id);
}

function best(state, choices, policy) {
  const open = choices.filter((c) => c.available);
  if (policy.id === 'random') return pick(open, state.seed, 'policy-random', state.turn);
  const f = teamFacts(state);
  return open
    .map((choice) => ({ choice, score: scoreChoice(state, choice, policy, f) }))
    .sort((a, b) => b.score - a.score || (a.choice.id < b.choice.id ? -1 : 1))[0].choice;
}

export function chooseByPolicy(input, policyId) {
  const policy = policyOf(policyId);
  const state = requireState(input);
  if (state.phase !== 'decision') fail(state.phase === 'ended' ? 'GAME_OVER' : 'WRONG_PHASE', { phase: state.phase });
  return best(state, listChoices(state), policy).id;
}

/** 지금 가장 부족한 것에 맞는 전략의 선택을 추천으로 표시한다('첫 부서'만). */
function recommendedId(state, choices) {
  const f = teamFacts(state);
  const review = mean(f.people.map((p) => estimate(p.m, 'review').guess));
  const policy = state.dept.process < 26 ? 'process' : review < 50 ? 'training' : 'guided';
  return best(state, choices, POLICY_BY_ID[policy]).id;
}

export function getChoices(input) {
  const state = requireState(input);
  if (state.phase !== 'decision') return Object.freeze([]);
  const choices = listChoices(state);
  if (!difficultyOf(state.difficulty).guide) return choices;
  const id = recommendedId(state, choices);
  return deepFreeze(choices.map((c) => (c.id === id ? { ...c, recommended: true, featured: true } : c)));
}

export function suggestAssignments(input) {
  const state = requireState(input);
  if (state.phase !== 'assign') fail('WRONG_PHASE', { phase: state.phase });
  return deepFreeze(suggestContexts(state.offered.slice(0, 3)));
}

export function playOut(input, policyId) {
  policyOf(policyId);
  let state = requireState(input);
  if (state.phase === 'assign') state = assignTeam(state, suggestAssignments(state));
  while (state.phase === 'decision') state = step(state, chooseByPolicy(state, policyId));
  return state;
}

export function runPolicy({ seed, difficulty = 'normal', mode = 'basic', policyId, assignments = null }) {
  const game = createGame(seed, difficulty, mode);
  return playOut(assignTeam(game, assignments ?? suggestAssignments(game)), policyId);
}
