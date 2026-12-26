export const DISCLAIMER = '모든 등장인물과 사건은 가상의 교육용 풍자입니다. 실제 인사 평가에 사용하지 마세요.';

// better: 'high'면 높을수록 좋고 'low'면 낮을수록 좋다. watch/danger는 화면 경고 기준.
export const METRICS = {
  stamina: { label: '팀장 체력', better: 'high', watch: 40, danger: 20, help: '0이 되면 운영이 끝납니다. 행동 포인트를 남기면 주말에 조금 회복합니다.' },
  trust: { label: '팀 신뢰', better: 'high', watch: 40, danger: 25, help: '실수를 일찍 말할 수 있는 정도입니다. 질책하면 떨어집니다.' },
  accuracy: { label: '업무 정확성', better: 'high', watch: 70, danger: 55, help: '밖으로 나간 오류가 적을수록 높습니다.' },
  timeliness: { label: '납기', better: 'high', watch: 60, danger: 40, help: '밀린 일이 적을수록 높습니다.' },
  process: { label: '절차 성숙도', better: 'high', watch: 0, danger: 0, help: '체크리스트와 양식이 자리 잡은 정도입니다. 사람이 바뀌어도 남습니다.' },
  automation: { label: '자동화', better: 'high', watch: 0, danger: 0, help: '반복 작업을 줄여 줍니다. 검수가 약하면 실수도 빨라집니다.' },
  complaintRisk: { label: '민원 위험', better: 'low', watch: 45, danger: 65, help: '밖으로 나간 오류와 늦은 답변이 쌓이면 올라갑니다.' },
  breachRisk: { label: '권한 위반 위기', better: 'low', watch: 45, danger: 65, help: '승인 전 전송과 느슨한 공유가 쌓이면 올라갑니다.' },
  backlog: { label: '미처리', better: 'low', watch: 14, danger: 28, help: '아직 끝내지 못한 일의 수입니다.' },
  reworkHours: { label: '재작업 시간', better: 'low', watch: 60, danger: 120, help: '다시 하느라 쓴 시간의 합입니다.' },
  practice: { label: '실무', better: 'high', watch: 0, danger: 0, help: '일을 끝내는 힘입니다.' },
  review: { label: '검수', better: 'high', watch: 0, danger: 0, help: '틀린 곳을 스스로 찾는 힘입니다.' },
  security: { label: '보안판단', better: 'high', watch: 0, danger: 0, help: '보내도 되는지 멈춰 생각하는 힘입니다.' },
  efficacy: { label: '자기효능', better: 'high', watch: 0, danger: 0, help: '"해 볼 수 있겠다"는 느낌입니다.' },
  feedback: { label: '피드백 수용', better: 'high', watch: 0, danger: 0, help: '의견을 듣고 바꾸는 힘입니다.' },
  help: { label: '도움 요청', better: 'high', watch: 0, danger: 0, help: '막혔을 때 일찍 말하는 정도입니다. 너무 낮으면 문제가 숨습니다.' },
  load: { label: '업무부하', better: 'low', watch: 65, danger: 80, help: '맡은 일이 처리할 수 있는 양에 비해 많은 정도입니다.' },
  burnout: { label: '소진', better: 'low', watch: 50, danger: 70, help: '100이 되면 자리를 비우게 됩니다.' }
};

export const CATEGORY_LABELS = {
  data: '자료·숫자', doc: '문서·버전', approval: '결재·전송', privacy: '권한·공유', civil: '민원',
  people: '사람·관계', time: '일정·기한', boss: '윗선·팀장', money: '예산·물품', tool: '장비·자동화', crisis: '비상'
};

export const KIND_LABELS = {
  blank: '수치·입력', omission: '누락', version: '버전·양식', approval: '결재 순서', privacy: '권한·공유 범위',
  claim: '근거 없는 표현', handover: '인수인계', deadline: '기한', duplicate: '중복', tool: '장비·자동화'
};
