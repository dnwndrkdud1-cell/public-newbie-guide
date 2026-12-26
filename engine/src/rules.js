import { SYNERGY_RULES, BOTTLENECK_RULES } from '../data/rules.js';
import { hiddenCandidate } from './candidates.js';
import { clamp, deepFreeze, mean } from './util.js';

/** 규칙과 사건 추첨이 함께 쓰는 팀 현황. 자리를 비운 사람은 빠진다. */
export function teamFacts(state) {
  const people = state.team.filter((m) => m.status === 'active').map((m) => ({ m, c: hiddenCandidate(m.candidateId) }));
  const avg = (key) => mean(people.map((p) => p.m.stats[key]));
  return {
    people, size: people.length, fullSize: state.team.length,
    avgReview: avg('review'), avgSecurity: avg('security'), avgHelp: avg('help'), avgBurnout: avg('burnout'), avgLoad: avg('load')
  };
}

const withPattern = (f, id) => f.people.filter((p) => p.c.pattern.id === id);
const withProfile = (f, ...ids) => f.people.filter((p) => ids.includes(p.c.profile.id));

/** 두 사람이 필요한 조합. 같은 사람이 양쪽 조건을 채우는 경우는 뺀다. */
function pairOf(left, right) {
  for (const a of left) for (const b of right) if (a !== b) return [a, b];
  return null;
}
const twoOf = (list) => (list.length >= 2 ? list : null);

// 성립하면 관련된 사람 목록을, 아니면 null을 돌려준다.
const SYNERGY_TESTS = {
  S01: (f) => {
    const pair = pairOf(withPattern(f, 'speedy'), withPattern(f, 'perfection'));
    return pair && pair[0].m.contextId !== pair[1].m.contextId ? pair : null;
  },
  S02: (f) => pairOf(withPattern(f, 'confident'), withPattern(f, 'anxious')),
  S03: (f) => pairOf(withPattern(f, 'earnest'), withProfile(f, 'verify')),
  S04: (f, s) => (s.dept.process >= 35 && withPattern(f, 'minimal').length ? withPattern(f, 'minimal') : null),
  S05: (f) => {
    const list = withProfile(f, 'digital').filter((p) => p.m.contextId === 'tools' || p.m.contextId === 'data');
    return list.length ? list : null;
  },
  S06: (f) => (f.size >= 2 && withProfile(f, 'coord').length ? withProfile(f, 'coord') : null),
  S07: (f) => (withProfile(f, 'security').length ? withProfile(f, 'security') : null),
  S08: (f) => (f.size >= 3 && new Set(f.people.map((p) => p.m.contextId)).size === f.size && mean(f.people.map((p) => p.m.fit)) >= 60 ? f.people : null),
  S09: (f) => pairOf(withPattern(f, 'anxious'), withPattern(f, 'earnest')),
  S10: (f) => pairOf(withProfile(f, 'civil'), withProfile(f, 'pr', 'edu')),
  S11: (f) => twoOf(withPattern(f, 'confident')),
  S12: (f) => twoOf(withPattern(f, 'speedy')),
  S13: (f) => twoOf(withPattern(f, 'perfection')),
  S14: (f) => twoOf(withPattern(f, 'minimal')),
  S15: (f) => twoOf(withPattern(f, 'anxious')),
  S16: (f) => pairOf(withPattern(f, 'confident'), withPattern(f, 'minimal')),
  S17: (f) => {
    const pair = pairOf(withPattern(f, 'speedy'), withPattern(f, 'perfection'));
    return pair && pair[0].m.contextId === pair[1].m.contextId ? pair : null;
  },
  S18: (f) => {
    for (const p of f.people) {
      const same = f.people.filter((q) => q.c.profile.id === p.c.profile.id);
      if (same.length >= 2) return same;
    }
    return null;
  }
};

const SENSITIVE = new Set(['docs', 'grant', 'tools', 'data', 'counter']);

const BOTTLENECK_TESTS = {
  B01: (f) => {
    if (f.size < 2) return false;
    const loads = f.people.map((p) => p.m.stats.load);
    return Math.max(...loads) - Math.min(...loads) >= 20;
  },
  B02: (f) => f.people.every((p) => p.m.stats.review < 42),
  B03: (f, s) => s.lead.ap <= s.lead.apMax / 3 && s.dept.backlog >= 4 * f.size,   // 비싼 결정을 두 번 한 금요일
  B04: (f, s) => {
    const recent = s.internal.recent.slice(-6);
    return recent.length >= 4 && recent.filter((r) => r.approach === 'direct').length * 2 >= recent.length;
  },
  B05: (f, s) => f.avgHelp >= 64 && s.dept.process < 32,
  B06: (f) => f.people.some((p) => p.m.stats.help <= 30),
  B07: (f) => f.size < f.fullSize,
  B08: (f, s) => s.week >= 5 && s.dept.process < 24,
  B09: (f) => f.avgSecurity < 41 && f.people.some((p) => SENSITIVE.has(p.m.contextId)),
  B10: (f) => f.avgBurnout >= 55,
  B11: (f, s) => s.internal.reworkRecent.reduce((a, b) => a + b, 0) >= 12,
  B12: (f, s) => s.dept.automation >= 30 && f.avgReview < 50
};

const NEUTRAL = {
  speed: 1, error: 1, catch: 0, learn: 1, trust: 0, burn: 0, stamina: 0,
  breach: 0, complaint: 0, timeliness: 0, automation: 0, odds: 0
};

/**
 * 지금 성립한 규칙과 합쳐진 보정값.
 * 상쇄 규칙은 관련된 사람의 습관 강도에 비례하므로 습관이 바뀌면 함께 옅어진다.
 */
export function evaluateRules(state, f = teamFacts(state)) {
  const mods = { ...NEUTRAL };
  const add = (fx, scale) => {
    for (const key of Object.keys(fx)) mods[key] += fx[key] * scale;
  };
  const synergies = [];
  if (f.size > 0) {
    for (const rule of SYNERGY_RULES) {
      const involved = SYNERGY_TESTS[rule.id](f, state);
      if (!involved) continue;
      const scale = rule.tone === 'minus' ? clamp(mean(involved.map((p) => p.m.habit)) / 66, 0.25, 1.3) : 1;
      synergies.push({ rule, scale, memberIds: involved.map((p) => p.m.memberId) });
      add(rule.fx, scale);
    }
  }
  const bottlenecks = f.size > 0 ? BOTTLENECK_RULES.filter((rule) => BOTTLENECK_TESTS[rule.id](f, state)) : [];
  for (const rule of bottlenecks) add(rule.fx, 1);
  mods.speed = clamp(mods.speed, 0.6, 1.3);
  mods.error = clamp(mods.error, 0.5, 1.7);
  mods.learn = clamp(mods.learn, 0.4, 1.5);
  return { synergies, bottlenecks, mods };
}

/** 화면용: 지금 작동 중인 팀 조합과 병목 */
export function activeRules(state) {
  if (state.phase === 'assign') return deepFreeze({ synergies: [], bottlenecks: [] });
  const { synergies, bottlenecks } = evaluateRules(state);
  return deepFreeze({
    synergies: synergies.map(({ rule, scale, memberIds }) => ({ id: rule.id, tone: rule.tone, title: rule.title, text: rule.text, memberIds, strength: Math.round(scale * 100) })),
    bottlenecks: bottlenecks.map((rule) => ({ id: rule.id, title: rule.title, text: rule.text }))
  });
}
