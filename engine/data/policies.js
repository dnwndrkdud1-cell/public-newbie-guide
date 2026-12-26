// 자동 전략. 선택지마다 점수를 매겨 가장 높은 것을 고른다(src/policies.js).
//
// event   사건에서 접근별 선호
// manage  관리 행동별 선호
// careful 위험한 선택을 피하는 정도(0이면 신경 쓰지 않음)
// restAt  팀장 체력이 이 값 아래로 가면 쉬기를 고려
// easeAt  팀원 소진이 이 값을 넘으면 쉬게 하거나 면담
// reserve 월요일에 남겨 두려는 행동 포인트

export const POLICIES = [
  {
    id: 'guided', type: 'core', label: '단계적 위임', description: '옆에서 같이 해 본 뒤 범위를 정해 맡깁니다.',
    event: { guide: 5, talk: 3.2, safety: 3.4, train: 2.6, process: 2.4, ask: 2.2, recover: 2.4, delegate: 2.4, direct: 0.6, defer: -1, approve: -2, scold: -4 },
    manage: { handover: 5, scope_delegate: 4.4, pair: 4.2, talk: 2.8, praise: 2.2, review: 2, rebalance: 1.6, reassign: 1.4, ask_help: 1.8, negotiate: 1.6, checklist: 2, forms: 1.4, train_work: 1.8, train_check: 1.8, drill: 1.9, rpa: 1.4, observe: 1.2, rest_team: 1, rest_lead: 1, hold: 0.4, direct: -1, bulk_approve: -4, dump: -4, scold: -6 },
    careful: 5, restAt: 46, easeAt: 50, reserve: 6
  },
  {
    id: 'training', type: 'core', label: '교육 투자', description: '초반에 시간을 들여 가르치고 후반에 그 힘을 씁니다.',
    event: { train: 5, guide: 3, safety: 3.4, talk: 2.8, process: 2.3, ask: 2.2, recover: 2.4, delegate: 1.8, direct: 0.6, defer: -1, approve: -2, scold: -4 },
    manage: { train_check: 4.8, train_work: 4.8, drill: 4, pair: 2.6, handover: 2.4, scope_delegate: 2.4, talk: 2.5, praise: 2, review: 1.8, rebalance: 1.6, reassign: 1.4, ask_help: 2, negotiate: 2, checklist: 1.9, forms: 1.4, rpa: 1.6, observe: 0.8, rest_team: 1, rest_lead: 1, hold: 0.4, direct: -1, bulk_approve: -4, dump: -4, scold: -6 },
    careful: 5, restAt: 46, easeAt: 50, reserve: 6
  },
  {
    id: 'process', type: 'core', label: '절차 개선', description: '체크리스트와 양식, 자동화로 같은 실수를 없앱니다.',
    event: { process: 5, safety: 3.4, guide: 2.8, train: 2.5, talk: 2.6, ask: 2.4, recover: 2.4, delegate: 1.8, direct: 0.6, defer: -1, approve: -2, scold: -4 },
    manage: { checklist: 5, rpa: 4.2, forms: 3.6, train_check: 2.4, drill: 2.2, pair: 2.2, handover: 1.8, scope_delegate: 2.2, talk: 2.5, praise: 2, review: 2, rebalance: 1.8, reassign: 1.4, ask_help: 2, negotiate: 2, train_work: 1.6, observe: 0.8, rest_team: 1, rest_lead: 1, hold: 0.4, direct: -1, bulk_approve: -4, dump: -4, scold: -6 },
    careful: 5, restAt: 46, easeAt: 50, reserve: 6
  },
  {
    id: 'solo', type: 'contrast', label: '혼자 다 하기', description: '무엇이든 팀장이 직접 처리합니다.',
    event: { direct: 6, safety: 4, ask: 1, guide: 0.8, process: 0.6, train: 0.4, talk: 0.8, recover: 0.6, delegate: -1, defer: 0.2, approve: -1, scold: 0 },
    manage: { direct: 6, review: 5, negotiate: 1.4, ask_help: 0.6, checklist: 0.4, forms: 0.4, talk: 0.4, rest_lead: 0.4, hold: 0.8, handover: 0, bulk_approve: -2, dump: -4, scold: -1 },
    careful: 4, restAt: 10, easeAt: 88, reserve: 4
  },
  {
    id: 'handsoff', type: 'contrast', label: '방임·조기 승인', description: '읽지 않고 승인하고, 통째로 맡깁니다.',
    event: { approve: 6, defer: 5.6, delegate: 5, ask: 1.4, talk: 0.8, recover: 0.6, safety: 0.8, guide: 0, train: 0, process: 0, direct: -1, scold: 0 },
    manage: { bulk_approve: 5.4, dump: 5, hold: 4.4, rest_lead: 2, ask_help: 1, negotiate: 1, talk: 0.4, praise: 0.6, checklist: 0, handover: 0, direct: -2, scold: -1 },
    careful: 0, restAt: 30, easeAt: 95, reserve: 0
  },
  {
    id: 'punish', type: 'contrast', label: '질책 위주', description: '문제가 생기면 먼저 질책합니다.',
    event: { scold: 6, safety: 2.6, direct: 2.4, approve: 1.6, defer: 1.4, process: 1.2, ask: 1, guide: 0.6, train: 0.6, talk: 0, recover: 0, delegate: 1.2 },
    manage: { scold: 6, review: 2.4, direct: 2, checklist: 1.4, bulk_approve: 1, dump: 1.4, hold: 1, negotiate: 0.8, rest_lead: 1.2, talk: -1, praise: -1, handover: 0.4 },
    careful: 1.5, restAt: 30, easeAt: 95, reserve: 2
  },
  { id: 'random', type: 'baseline', label: '아무거나', description: '고를 수 있는 것 중에서 시드로 하나를 뽑습니다.', event: {}, manage: {}, careful: 0, restAt: 0, easeAt: 200, reserve: 0 }
];

export const POLICY_BY_ID = Object.freeze(Object.fromEntries(POLICIES.map((p) => [p.id, p])));
