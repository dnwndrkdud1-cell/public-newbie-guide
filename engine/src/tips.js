// 다음 판에 바꿔 볼 것 하나. 운영이 끝났으면 끝난 이유부터, 아니면 점수를 많이 놓친 항목부터 본다.
// 그 판에서 이미 한 일이나 그 판에 맞지 않는 일은 권하지 않는다.

import { TIPS, TIP_ORDER } from '../data/endings.js';
import { eventById } from './schedule.js';
import { mean } from './util.js';

const MONTH = 12;    // 첫 4주의 마지막 턴
const TIRED = 40;    // 조언에 나오는 팀장 체력
const WORTH = 1;     // 총점에서 이만큼도 놓치지 않은 항목은 말하지 않는다

/** 그 판에서 무엇을 몇 번 했는지 */
function recordOf(state) {
  const events = state.log.filter((e) => e.eventId);
  const actions = state.log.filter((e) => !e.eventId).map((e) => ({ turn: e.turn, id: e.decision.choiceId.split(':')[1] }));
  return {
    turns: state.log.length, events: events.length,
    did: (ids, until = Infinity) => actions.filter((a) => ids.includes(a.id) && a.turn <= until).length,
    solved: (...approaches) => events.filter((e) => approaches.includes(e.decision.approach)).length,
    direct: state.internal.counts.direct ?? 0,
    scolded: state.internal.counts.scold ?? 0,
    tiredAt: state.log.find((e) => e.after.stamina < TIRED)?.turn ?? 0,
    spare: mean(state.weeks.map((w) => w.apLeft)),
    ignored: events.some((e) => {
      const event = eventById(e.eventId);
      return event.crisis && event.responses.find((r) => r.id === e.decision.choiceId).safety === 'unsafe';
    })
  };
}

// 조언이 그 판에 맞는가
const FITS = {
  early: (r) => r.did(['train_check', 'checklist', 'pair'], MONTH) < 2,
  write: (r) => r.did(['checklist', 'forms']) < 2,
  cause: (r) => r.solved('guide', 'train', 'process') < r.events / 2,
  solve: (r) => r.events > 0 && r.solved('approve', 'defer') >= r.events / 3,
  repeat: (r) => r.did(['train_check', 'checklist']) < 3,
  teach: (r) => r.solved('guide', 'train') < r.events / 2,
  forms: (r) => r.did(['checklist', 'forms'], MONTH) < 2,
  help: (r) => r.did(['ask_help', 'negotiate']) < 2,
  speed: (r) => r.did(['train_work', 'handover'], MONTH) < 2,
  rest: (r) => r.tiredAt > 0 && !r.did(['rest_lead'], r.tiredAt),
  spare: (r) => r.spare < 2,
  handOff: (r) => r.direct >= r.turns / 4,
  ease: (r) => r.did(['rest_team']) + r.solved('recover') < 2,
  calm: (r) => r.scolded >= r.turns / 5,
  report: (r) => r.ignored,
  honest: () => true
};

/** lost: 항목마다 총점에서 놓친 점수(tally) */
export function nextTip(state, lost) {
  const record = recordOf(state);
  const weak = Object.keys(lost).filter((key) => lost[key] >= WORTH).sort((a, b) => lost[b] - lost[a]);
  const order = [...(TIP_ORDER[state.ending?.id] ?? []), ...weak.flatMap((key) => TIP_ORDER[key])];
  return TIPS[order.find((id) => FITS[id](record)) ?? 'another'];
}
