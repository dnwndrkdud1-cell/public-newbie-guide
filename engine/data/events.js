// 사건 묶음. 원본은 events-paper.js, events-people.js에 있고 여기서 엔진이 쓰는 모양으로 펼친다.

import { APPROACHES } from './balance.js';
import { PAPER_EVENTS } from './events-paper.js';
import { PEOPLE_EVENTS, CRISIS_EVENTS } from './events-people.js';

const SAFE_BY_DEFAULT = new Set(['safety']);

function normalize(event, crisis) {
  const responses = Object.entries(event.r).map(([approach, [label, good, bad, extra = {}]]) => ({
    id: `${event.id}:${approach}`,
    approach, label, good, bad,
    next: extra.next ?? event.next,   // 방금 한 일을 또 권하지 않는다. 그 일을 고른 사람에게는 그다음 일을 권한다.
    ap: extra.ap ?? APPROACHES[approach].ap,
    safety: extra.u ? 'unsafe' : extra.s || SAFE_BY_DEFAULT.has(approach) ? 'safe' : 'neutral',
    lead: extra.lead ?? 0,       // 팀장 체력에 바로 더하는 값
    relief: extra.relief ?? 0,   // 당사자 소진을 덜어 주는 값
    clear: extra.clear ?? 0      // 미처리를 덜어 주는 값
  }));
  return Object.freeze({
    id: event.id, title: event.title, category: event.cat, kind: event.kind, severity: event.sev, skill: event.skill,
    desks: event.desks ?? null, when: event.when ?? {}, lean: event.lean ?? {}, boost: event.boost ?? {},
    away: event.away ?? false,   // {m}이 자리에 없는 사건
    artifact: event.art ?? null, text: event.text, quote: event.quote, why: event.why, next: event.next,
    crisis, trigger: event.trigger ?? null, fatal: event.fatal ?? false,
    responses: Object.freeze(responses.map((r) => Object.freeze(r)))
  });
}

export const REGULAR_EVENTS = Object.freeze([...PAPER_EVENTS, ...PEOPLE_EVENTS].map((e) => normalize(e, false)));
export const CRISES = Object.freeze(CRISIS_EVENTS.map((e) => normalize(e, true)));
export const EVENTS = Object.freeze([...REGULAR_EVENTS, ...CRISES]);
