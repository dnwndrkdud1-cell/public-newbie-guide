import {
  BASE_STATS, CONTEXTS, PROFILES, PATTERNS, NARRATIVES, PATTERN_DESK,
  NICK_COLORS, NICK_ITEMS, SKILL_NOTES, EDUCATION, RESUME_NOTICE, INTERVIEW
} from '../data/candidates.js';
import { randInt, pick, shuffled } from './rng.js';
import { clamp, deepFreeze, fill, josa } from './util.js';
import { fail } from './errors.js';

export const DECK_SIZE = 10;
export const BASIC_TEAM_SIZE = 3;
export const MAX_TEAM_SIZE = 4;
export const CONTEXT_CAPACITY = 2;

const CONTEXT_INDEX = new Map(CONTEXTS.map((c, i) => [c.id, i]));
const GROWTH_KEYS = ['practice', 'review', 'security', 'efficacy', 'feedback', 'help'];

const pad3 = (n) => String(n).padStart(3, '0');

/** 학력을 인자로 받지 않는다. 수치는 직무·행동·서사와 작은 개인차로만 정해진다. */
export function buildStats(profile, pattern, narrative, key) {
  const stats = {};
  for (const k of GROWTH_KEYS) {
    const jitter = randInt(-3, 3, 'stat', key, k);
    stats[k] = clamp(BASE_STATS[k] + profile.stats[k] + pattern.stats[k] + narrative.stats[k] + jitter, 5, 95);
  }
  stats.load = 35;
  stats.burnout = 12 + pattern.burnout + randInt(0, 5, 'stat', key, 'burnout');
  return stats;
}

function buildCandidate(index, number, nickIndex) {
  const profile = PROFILES[Math.floor(index / 30)];
  const pattern = PATTERNS[Math.floor(index / 5) % 6];
  const narrative = NARRATIVES[index % 5];
  const key = `${profile.id}/${pattern.id}/${narrative.id}`;
  const id = 'C' + pad3(number);
  const alias = '뉴비' + pad3(number);
  const nickname = `${NICK_COLORS[Math.floor(nickIndex / NICK_ITEMS.length)]} ${NICK_ITEMS[nickIndex % NICK_ITEMS.length]}`;
  const stats = buildStats(profile, pattern, narrative, key);

  const evidence = [profile.evidence[narrative.id], ...profile.extra].map((item, i) => {
    const b = randInt(8, 24, 'ev', key, i, 'b');
    const values = {
      a: b * 3 + randInt(0, b * 3, 'ev', key, i, 'a'),
      b,
      c: randInt(3, 9, 'ev', key, i, 'c'),
      m: randInt(3, 9, 'ev', key, i, 'm')
    };
    return { type: item.type, title: item.title, detail: fill(item.detail, values) };
  });

  const skills = profile.skills.map(([label, stat]) => {
    const level = clamp(1 + Math.floor((stats[stat] - 12) / 13) + pattern.selfBias, 1, 5);
    return { label, level, note: SKILL_NOTES[level] };
  });

  const intro = [
    pick(profile.intro, 'intro', key, 1),
    pick(narrative.intro, 'intro', key, 2),
    pick(pattern.intro, 'intro', key, 3)
  ].join(' ');
  const strengths = [profile.strength, pick(pattern.strengths, 'st', key)];
  const weaknesses = [pick(pattern.weaknesses, 'wk', key), narrative.gap];
  const habitClues = shuffled(pattern.habitClues, 'clue', key).slice(0, 2);
  const education = { ...pick(EDUCATION, 'edu', key), scored: false };

  const resumeText = [
    `[가상 이력서] ${alias} · ${nickname}`,
    `희망 분야: ${profile.wish}`,
    `경험: ${narrative.label}`,
    `자기소개: ${intro}`,
    `증빙: ${evidence.map((e) => `${e.title} - ${e.detail}`).join(' / ')}`,
    `숙련도(자기평가): ${skills.map((s) => `${s.label} ${s.level}/5`).join(', ')}`,
    `장점: ${strengths.join(' ')}`,
    `보완할 점: ${weaknesses.join(' ')}`,
    `근무 습관 단서: ${habitClues.join(' / ')}`,
    `학력: ${education.text} · 평가에 반영하지 않음`,
    RESUME_NOTICE
  ].join('\n');

  const publicView = {
    id, alias, nickname, offered: false,
    profileId: profile.id, profileLabel: profile.label, experienceLabel: narrative.label, wish: profile.wish,
    intro, evidence, skills, strengths, weaknesses, habitClues, education, resumeText,
    synthetic: true, notice: RESUME_NOTICE
  };

  return deepFreeze({
    id, alias, nickname, key,
    profile, pattern, narrative, stats,
    habit: 60 + randInt(0, 16, 'habit', key),
    publicView
  });
}

// ID 번호에서 행동 유형을 짐작할 수 없도록 번호를 섞는다(게임 시드와 무관한 고정 순서).
let database = null;
function db() {
  if (database) return database;
  const order = shuffled(Array.from({ length: 360 }, (_, i) => i), 'candidate-order-v1');
  const nicks = shuffled(Array.from({ length: 360 }, (_, i) => i), 'nickname-order-v1');
  const list = order.map((index, position) => buildCandidate(index, position + 1, nicks[position]));
  database = { list, byId: new Map(list.map((c) => [c.id, c])) };
  return database;
}

/** 숨은 값까지 포함한 내부용 후보. 공개 API로 내보내지 않는다. */
export function hiddenCandidate(id) {
  return db().byId.get(id) ?? fail('UNKNOWN_CANDIDATE', { candidateId: id });
}

export const allHiddenCandidates = () => db().list;
export const listAllCandidates = () => db().list.map((c) => c.publicView);
export const getCandidate = (id) => hiddenCandidate(id).publicView;

export function getContext(id) {
  const index = CONTEXT_INDEX.get(id);
  return index === undefined ? fail('UNKNOWN_CONTEXT', { contextId: id }) : CONTEXTS[index];
}

// ── 시드와 덱 ───────────────────────────────────────────────

export function normalizeSeed(seed) {
  if (typeof seed === 'number') {
    if (!Number.isSafeInteger(seed)) fail('INVALID_SEED', { seed: String(seed) });
    return String(seed === 0 ? 0 : seed);
  }
  if (typeof seed !== 'string') fail('INVALID_SEED', { type: seed === null ? 'null' : typeof seed });
  const text = seed.normalize('NFC').trim();
  if (text.length < 1 || text.length > 64) fail('INVALID_SEED', { length: text.length });
  return text;
}

/** 정규화된 시드 → 후보 10명과 그중 배정될 3명 */
export function drawDeck(seed) {
  const picked = shuffled(db().list, 'deck', seed).slice(0, DECK_SIZE).map((c) => c.id);
  const offered = shuffled(picked, 'offer', seed).slice(0, BASIC_TEAM_SIZE);
  return { deck: picked, offered: picked.filter((id) => offered.includes(id)) };
}

export function listCandidates(seed) {
  const { deck, offered } = drawDeck(normalizeSeed(seed));
  return deepFreeze(deck.map((id) => ({ ...getCandidate(id), offered: offered.includes(id) })));
}

export function enumerateTeams(ids, sizes = [BASIC_TEAM_SIZE]) {
  if (!Array.isArray(ids) || !Array.isArray(sizes)) fail('INVALID_ASSIGNMENT');
  const out = [];
  const walk = (start, chosen, size) => {
    if (chosen.length === size) {
      out.push(chosen);
      return;
    }
    for (let i = start; i <= ids.length - (size - chosen.length); i++) walk(i + 1, [...chosen, ids[i]], size);
  };
  for (const size of sizes) walk(0, [], size);
  return out;
}

// ── 업무 배치 ───────────────────────────────────────────────

/** 이력서에서 읽을 수 있는 정보(직무·서사)만으로 본 적합도 */
export function estimatedFit(candidate, contextId) {
  const i = CONTEXT_INDEX.get(contextId);
  return clamp(34 + 13 * candidate.profile.affinity[i] + candidate.narrative.desk[i], 0, 100);
}

/** 실제 적합도. 행동 습관과 업무의 궁합이 더해지며 일해 봐야 드러난다. */
export function actualFit(candidate, contextId) {
  const i = CONTEXT_INDEX.get(contextId);
  const luck = randInt(-2, 2, 'fit', candidate.key, contextId);
  return clamp(estimatedFit(candidate, contextId) + PATTERN_DESK[candidate.pattern.id][i] + luck, 0, 100);
}

const BAND_LABEL = { high: '잘 맞을 것으로 보임', mid: '적응이 필요해 보임', low: '처음부터 배워야 함' };

export function previewPlacement(candidateId, contextId) {
  const candidate = hiddenCandidate(candidateId);
  const context = getContext(contextId);
  const fit = estimatedFit(candidate, contextId);
  const band = fit >= 60 ? 'high' : fit >= 46 ? 'mid' : 'low';
  const { profile, narrative, publicView } = candidate;
  const affinity = profile.affinity[CONTEXT_INDEX.get(contextId)];
  const upside = affinity >= 2
    ? `${profile.label} 경험을 ${context.label} 업무에 바로 쓸 수 있습니다. ${profile.strength}`
    : affinity === 1
      ? `"${publicView.evidence[0].title}" 경험의 일부를 ${context.label} 업무에 옮겨 쓸 수 있습니다.`
      : `${context.label} 업무는 새로 배우는 분야라 이전 방식에 매이지 않습니다.`;
  const caution = affinity >= 2 ? narrative.gap : `${profile.gap} ${josa(context.firstTask, '은/는')} 예시부터 보여 주세요.`;
  return deepFreeze({
    id: `${candidateId}@${contextId}`, candidateId, contextId, contextLabel: context.label,
    estimatedFit: fit, band, bandLabel: BAND_LABEL[band], upside, caution,
    text: `${candidate.alias} · ${context.label}(추정 ${fit}): ${upside} 첫 업무는 ${context.firstTask}. ${caution}`
  });
}

export function interview(candidateId) {
  const c = hiddenCandidate(candidateId);
  const main = c.publicView.evidence[0];
  const say = (topic) => ({
    question: INTERVIEW[topic].question,
    answer: pick(INTERVIEW[topic].answers[c.pattern.id], 'iv', c.key, topic),
    memo: INTERVIEW[topic].memo[c.pattern.id]
  });
  return deepFreeze({
    candidateId, alias: c.alias,
    items: [
      { question: INTERVIEW.experience.question, answer: `${main.title.replace('에서 직무 전환', '')} 이야기를 하겠습니다. ${main.detail}했습니다.`, memo: INTERVIEW.experience.memo },
      say('vague'),
      say('mistake')
    ],
    notice: RESUME_NOTICE
  });
}

/** 이력서 추정만 보고 겹치지 않게 배정한다(자동 전략과 '추천 배정' 버튼용). */
export function suggestContexts(candidateIds) {
  let best = null;
  const walk = (i, used, chosen, total) => {
    if (i === candidateIds.length) {
      if (!best || total > best.total) best = { total, chosen };
      return;
    }
    for (const context of CONTEXTS) {
      if (used.has(context.id)) continue;
      const fit = estimatedFit(hiddenCandidate(candidateIds[i]), context.id);
      walk(i + 1, new Set([...used, context.id]), [...chosen, { candidateId: candidateIds[i], contextId: context.id }], total + fit);
    }
  };
  walk(0, new Set(), [], 0);
  return best.chosen;
}

