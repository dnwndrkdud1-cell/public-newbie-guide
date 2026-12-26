// 고른 결정의 판정과 직접 효과.

import { ACTION_BY_ID, ACTION_WHY } from '../data/actions.js';
import {
  AFFINITY, APPROACHES, EVENT_EFFECTS, EVENT_PARTIAL_BAND, HARM, ISSUES, MANAGE, OUTCOME_LABELS, OUTCOME_SCALE,
  DIRECT_ONCE, REPEAT_SCALE, SEVERITY_SCALE
} from '../data/balance.js';
import { FAIL_TAILS } from '../data/clues.js';
import { FACTOR_TEXT, LUCK_TEXT, SHORTCUT_OUTCOME } from '../data/feedback.js';
import { actualFit, hiddenCandidate } from './candidates.js';
import { isShortcut, outlook } from './choices.js';
import { addInsight, changeHabit } from './ledger.js';
import { openIssue, resolveIssue } from './issues.js';
import { queueCrisis, raiseCritical, settleCrisis } from './crisis.js';
import { walkPipeline } from './pipeline.js';
import { difficultyOf, eventById, textValues } from './schedule.js';
import { nextLine } from './lines.js';
import { pick, rand } from './rng.js';
import { fill, mean } from './util.js';

const activeOf = (d) => d.team.filter((m) => m.status === 'active');

function roll(d, spec, mods, band) {
  const { p, factors } = outlook(d, spec, 'actual', mods);
  const u = rand(d.seed, 'resolve', d.turn);   // 무엇을 고르든 이 턴의 운은 같다
  return { outcome: u < p ? 'success' : u < p + band ? 'partial' : 'fail', p, factors };
}

// 팀장이 바꿀 수 없는 이유
const GIVEN = new Set(['severity', 'difficulty']);

/**
 * 결과를 가른 이유를 문장으로. 잘 풀렸으면 팀장이 바꿀 수 있는 이유만, 꼬였으면 그런 이유를 먼저 말한다.
 * 지름길(shortcut)은 넘어갔어도 잘한 일처럼 말하지 않고, 꼬였을 때 사건이나 운 탓으로 돌리지 않는다.
 */
function explain(d, lead, { p, outcome, factors }, shortcut) {
  const text = (f) => nextLine(d, `why:${f.key}:${f.effect > 0}`, FACTOR_TEXT[f.key][f.effect > 0 ? 1 : 2]);
  const sorted = [...factors].filter((f) => Math.abs(f.effect) >= 0.03).sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));
  const helped = sorted.filter((f) => f.effect > 0 && !shortcut && !GIVEN.has(f.key));
  const hurt = sorted.filter((f) => f.effect < 0 && !(shortcut && GIVEN.has(f.key)));
  const close = helped.filter((f) => f.effect >= helped[0].effect * 0.6);   // 비슷하게 도운 이유는 번갈아 말한다
  const first = hurt.find((f) => !GIVEN.has(f.key)) ?? hurt[0];
  const lines = outcome === 'success' ? [close[d.turn % close.length]] : [first, hurt.find((f) => f !== first)];
  const out = [lead, ...lines.filter(Boolean).map(text)];
  const luck = outcome === 'fail' && p >= 0.6 ? (shortcut ? 'shortcut' : 'bad') : outcome === 'success' && p <= 0.4 ? 'good' : null;
  if (luck) out.push(nextLine(d, `luck:${luck}`, LUCK_TEXT[luck]));
  return out.filter(Boolean).join(' ');
}

const publicFactors = (factors) => factors
  .map((f) => ({ key: f.key, label: FACTOR_TEXT[f.key][0], effect: Math.round(f.effect * 100) }))
  .filter((f) => f.effect !== 0)
  .sort((a, b) => Math.abs(b.effect) - Math.abs(a.effect));

function rootFix(d, kind, root) {
  const k = d.kinds[kind] ?? { seen: 0, fix: 0 };
  d.kinds[kind] = { seen: k.seen, fix: 1 - (1 - k.fix) * (1 - root) };
}

/** 효과 묶음(member·team·dept·habit·insight)을 배수만큼 적용한다. */
function applyFx(d, ledger, fx, { target, skill, scale, learn, approach }) {
  const people = activeOf(d);
  const name = (key) => (key === 'skill' ? skill : key);
  for (const [key, amount] of Object.entries(fx.member ?? {})) {
    if (target) ledger.member(target, name(key), amount * scale, learn);
  }
  for (const [key, amount] of Object.entries(fx.team ?? {})) {
    for (const m of people) ledger.member(m, name(key), amount * scale, learn);
  }
  for (const [key, amount] of Object.entries(fx.dept ?? {})) ledger.dept(key, amount * scale);
  for (const m of target ? [target] : people) {
    const pattern = hiddenCandidate(m.candidateId).pattern.id;
    changeHabit(m, fx.habit * scale * (fx.habit < 0 ? learn : 1), AFFINITY[pattern][approach]);
    addInsight(m, fx.insight * scale);
  }
}

function resolveEvent(d, ledger, choice, mods) {
  const event = eventById(d.current.event.id);
  const response = event.responses.find((r) => r.id === choice.id);
  const { approach } = response;
  const D = difficultyOf(d.difficulty);
  const target = d.team.find((m) => m.memberId === d.current.event.memberId);
  const unsafe = response.safety === 'unsafe';
  const shortcut = isShortcut(choice);
  const judged = roll(d, { approach, member: target, skill: event.skill, severity: event.severity }, mods, EVENT_PARTIAL_BAND);
  const { outcome } = judged;
  const scale = OUTCOME_SCALE[outcome];

  // 직접 효과
  applyFx(d, ledger, EVENT_EFFECTS[approach], { target, skill: event.skill, scale: unsafe ? scale * 0.3 : scale, learn: mods.learn, approach });
  ledger.stamina(-APPROACHES[approach].stamina * D.drain + response.lead);
  if (response.relief) ledger.member(target, 'burnout', -response.relief * scale);
  if (response.clear) clearBacklog(d, ledger, response.clear * scale);

  // 실패의 대가
  const pain = outcome === 'fail' ? 1 : outcome === 'partial' ? 0.3 : 0;
  if (pain) {
    const size = pain * SEVERITY_SCALE[event.severity] * D.harm * (shortcut ? 1 : 0.6);
    for (const [key, amount] of Object.entries(HARM[event.category])) {
      if (key === 'stamina') ledger.stamina(amount * size);
      else if (key === 'memberBurnout') ledger.member(target, 'burnout', amount * size);
      else ledger.dept(key, amount * size);
    }
  }

  // 근본 조치와 남는 문제
  const kind = d.kinds[event.kind] ?? { seen: 0, fix: 0 };
  d.kinds[event.kind] = { seen: kind.seen + 1, fix: kind.fix };
  if (!unsafe) rootFix(d, event.kind, APPROACHES[approach].root * { success: 1, partial: 0.6, fail: 0.15 }[outcome]);

  const ripples = [];
  if (event.crisis) {
    const news = settleCrisis(d, ledger, event, { outcome, unsafe, target });
    if (news) ripples.push(news);
  } else if (shortcut && approach !== 'scold') {
    const leaks = unsafe && outcome === 'fail' && event.severity === 3 && ['approval', 'privacy', 'tool'].includes(event.kind)
      && rand(d.seed, 'leak', d.turn) < ISSUES.leakChance;
    const stays = outcome !== 'success' || unsafe || rand(d.seed, 'stays', d.turn) < ISSUES.leaveOnApprove;
    // 그날 바로 중대사고가 된 일은 숨은 문제로 또 남지 않는다.
    if (leaks && queueCrisis(d, 'leak', target.memberId, { turn: d.turn, text: choice.label })) ripples.push(raiseCritical(d, 'leak', d.turn));
    else if (stays) openIssue(d, { event, memberId: target.memberId, severity: event.severity, delay: outcome === 'fail' ? ISSUES.loudDelay : ISSUES.quietDelay, cause: choice.label });
  } else if (outcome === 'fail' || approach === 'scold') {
    openIssue(d, { event, memberId: target.memberId, severity: Math.max(1, event.severity - 1), delay: ISSUES.failDelay, cause: choice.label });
  }

  const values = textValues(d, target.memberId, d.current.event.otherId);
  const path = event.artifact && !['defer', 'talk', 'scold', 'recover'].includes(approach)
    ? walkPipeline(d.current.event.artifact, unsafe || approach === 'approve')
    : { path: approach === 'safety' ? ['중단', '확인', '보고'] : [], violation: null };
  const result = fill(outcome === 'success' ? response.good : response.bad, values);
  return {
    outcome, factors: publicFactors(judged.factors),
    outcomeLabel: shortcut ? SHORTCUT_OUTCOME[outcome] : OUTCOME_LABELS[outcome],
    result: outcome === 'fail' && !shortcut ? `${result} ${nextLine(d, `tail:${event.category}`, FAIL_TAILS[event.category])}` : result,
    why: explain(d, event.why, judged, shortcut), next: fill(response.next, values),
    safetyPath: path.path, violation: path.violation,
    once: approach === 'direct' ? DIRECT_ONCE : {}, ripples
  };
}

export function clearBacklog(d, ledger, amount) {
  const count = Math.min(d.dept.backlog, Math.round(amount));
  if (count <= 0) return 0;
  ledger.dept('backlog', -count);
  d.internal.week.cleared += count;
  d.work.processed += count;
  d.internal.week.processed += count;
  return count;
}

function resolveManage(d, ledger, choice, mods) {
  const [, actionId, memberId, deskId] = choice.id.split(':');
  const action = ACTION_BY_ID[actionId];
  const { approach } = action;
  const target = memberId ? d.team.find((m) => m.memberId === memberId) : null;
  const D = difficultyOf(d.difficulty);
  const judged = roll(d, { approach, member: target, skill: action.check, severity: 1, manage: true }, mods, MANAGE.partialBand);
  const { outcome } = judged;

  const key = target ? `${actionId}:${memberId}` : actionId;
  const repeats = d.internal.recent.slice(-5).filter((r) => r.key === key).length;
  const tired = REPEAT_SCALE[Math.min(repeats, REPEAT_SCALE.length - 1)];
  const scale = MANAGE.scale[outcome];
  const shortcut = isShortcut(choice);
  const helpful = shortcut ? 1 : scale * tired;

  applyFx(d, ledger, action.fx, { target, skill: null, scale: helpful, learn: mods.learn, approach });
  ledger.stamina(action.fx.lead > 0 ? action.fx.lead * helpful : (action.fx.lead ?? 0) * D.drain);

  if (action.fx.fixKind) {
    const worst = Object.entries(d.kinds).sort((a, b) => b[1].seen * (1 - b[1].fix) - a[1].seen * (1 - a[1].fix) || (a[0] < b[0] ? -1 : 1)).slice(0, 3);
    for (const [kind] of worst) rootFix(d, kind, action.fx.fixKind * helpful);
  }

  const once = { ...(action.once ?? {}) };
  if (once.clear) {
    const count = clearBacklog(d, ledger, once.clear * helpful);
    if (shortcut) once.unread = count;
  }
  if (once.review) once.review *= helpful;
  if (once.level) {
    const people = activeOf(d);
    const middle = mean(people.map((m) => m.stats.load));
    for (const m of people) ledger.member(m, 'load', (middle - m.stats.load) * once.level * helpful);
  }
  const found = [];
  if (once.find) {
    const open = d.issues.filter((i) => i.status === 'open').sort((a, b) => a.dueTurn - b.dueTurn);
    for (const issue of open.slice(0, Math.round(once.find * helpful))) found.push(resolveIssue(d, issue, 'review'));
    if (d.work.criticalOpen > 0 && outcome === 'success') d.work.criticalOpen -= 1;
  }
  if (deskId) {
    target.contextId = deskId;
    target.fit = actualFit(hiddenCandidate(target.candidateId), deskId);
    d.internal.moved = [...d.internal.moved, target.memberId];
  }
  if (action.trouble && rand(d.seed, 'trouble', d.turn) < ISSUES.troubleChance) {
    openIssue(d, {
      event: null, kind: pick(action.trouble.kinds, d.seed, 'trouble-kind', d.turn),
      memberId: target?.memberId ?? null, severity: action.trouble.severity, delay: ISSUES.quietDelay, cause: choice.label
    });
  }

  const values = textValues(d, target?.memberId ?? activeOf(d)[0].memberId);
  const good = outcome === 'success';
  const say = (use, list) => fill(nextLine(d, `${use}:${actionId}`, list), values);
  return {
    outcome, factors: publicFactors(judged.factors),
    outcomeLabel: shortcut ? SHORTCUT_OUTCOME[outcome] : OUTCOME_LABELS[outcome],
    result: good ? say('good', action.good) : say('bad', action.bad),
    why: explain(d, say('why', ACTION_WHY[actionId]), judged, shortcut), next: say('next', action.next),
    safetyPath: [], violation: actionId === 'bulk_approve' ? 'REVIEW_REQUIRED' : null,
    once, ripples: found, repeats
  };
}

/** 초안 d에 결정을 적용하고 기록에 쓸 결과를 돌려준다. */
export function resolveDecision(d, ledger, choice, mods) {
  d.lead.ap -= choice.cost.ap;
  d.lead.hoursThisWeek += choice.cost.hours;
  const result = choice.kind === 'event' ? resolveEvent(d, ledger, choice, mods) : resolveManage(d, ledger, choice, mods);
  const [, id, member] = choice.id.split(':');
  d.internal.recent = [...d.internal.recent, {
    turn: d.turn, approach: choice.approach, key: choice.kind === 'event' ? choice.approach : member ? `${id}:${member}` : id
  }].slice(-8);
  d.internal.counts = { ...d.internal.counts, [choice.approach]: (d.internal.counts[choice.approach] ?? 0) + 1 };
  return result;
}

