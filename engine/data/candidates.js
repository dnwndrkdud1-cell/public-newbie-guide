// 가상 이력서 생성 규칙: 직무 12 × 행동 6 × 경험 서사 5 = 360명, 업무 8 → 2,880 배치 문맥.
//
// 모순 방지 원칙
//  - 직무(PROFILES)는 "할 줄 아는 일과 아직 낯선 일"만 말한다. 성격을 말하지 않는다.
//  - 행동(PATTERNS)은 "자기 일을 다루는 습관"만 말한다. 직무 지식을 말하지 않는다.
//  - 서사(NARRATIVES)는 "어디서 배웠는가"만 말한다.
// 연령·성별·출신·장애 정보는 만들지 않으며 학력은 선택 기재이고 수치 계산에 들어가지 않는다.
//
// 증빙 문장(detail)은 모두 '-하다'가 붙는 명사로 끝난다(면담 답변에서 "…했습니다"로 이어 쓴다).

export const BASE_STATS = { practice: 37, review: 35, security: 40, efficacy: 50, feedback: 52, help: 50 };

export const CONTEXTS = [
  {
    id: 'counter', label: '민원창구', desc: '방문·전화·온라인 민원을 접수하고 답변합니다.',
    firstTask: '접수대장 정리와 자주 묻는 질문 안내', volume: 1.12, sensitivity: 0.6, exposure: 1.3,
    kinds: ['claim', 'deadline', 'privacy', 'duplicate']
  },
  {
    id: 'grant', label: '지원금 정산', desc: '신청서와 정산 서류, 증빙을 확인합니다.',
    firstTask: '정산 서류의 첨부 목록 맞추기', volume: 1.0, sensitivity: 0.7, exposure: 1.1,
    kinds: ['omission', 'blank', 'version', 'duplicate']
  },
  {
    id: 'docs', label: '공문·기록', desc: '문서를 접수·배부하고 보관합니다.',
    firstTask: '접수 문서의 버전과 배부처 확인', volume: 1.04, sensitivity: 0.8, exposure: 0.8,
    kinds: ['version', 'approval', 'privacy', 'handover']
  },
  {
    id: 'brief', label: '계획·보고', desc: '사업계획과 회의자료, 보고서를 만듭니다.',
    firstTask: '지난 보고서를 한 장으로 요약하기', volume: 0.92, sensitivity: 0.4, exposure: 0.9,
    kinds: ['claim', 'deadline', 'version', 'blank']
  },
  {
    id: 'supply', label: '물품·계약 지원', desc: '견적을 비교하고 납품을 확인합니다.',
    firstTask: '비품 규격과 수량 대조', volume: 0.94, sensitivity: 0.5, exposure: 0.9,
    kinds: ['approval', 'omission', 'duplicate', 'deadline']
  },
  {
    id: 'data', label: '자료 취합·통계', desc: '여러 부서의 표를 모아 현황을 만듭니다.',
    firstTask: '취합표의 빈칸과 단위 확인', volume: 1.04, sensitivity: 0.6, exposure: 0.8,
    kinds: ['blank', 'omission', 'duplicate', 'tool']
  },
  {
    id: 'outreach', label: '행사·홍보', desc: '교육과 행사를 운영하고 안내문을 게시합니다.',
    firstTask: '행사 안내문의 날짜와 장소 확인', volume: 0.98, sensitivity: 0.5, exposure: 1.2,
    kinds: ['claim', 'privacy', 'deadline', 'approval']
  },
  {
    id: 'tools', label: '장비·서식·자동화', desc: '장비와 양식을 관리하고 반복 작업을 줄입니다.',
    firstTask: '공용 양식의 최신본 표시', volume: 0.9, sensitivity: 0.8, exposure: 0.7,
    kinds: ['tool', 'privacy', 'handover', 'version']
  }
];

const ev = (type, title, detail) => ({ type, title, detail });

// affinity 순서: counter, grant, docs, brief, supply, data, outreach, tools
export const PROFILES = [
  {
    id: 'civil', label: '민원응대', wish: '민원창구와 전화 응대',
    affinity: [3, 1, 1, 0, 0, 0, 2, 1],
    stats: { practice: 4, review: -3, security: 0, efficacy: 2, feedback: 2, help: 3 },
    intro: ['민원인의 요청을 한 줄로 정리하는 연습을 해 왔습니다.', '안내를 들은 사람이 다시 묻지 않게 설명하는 일에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '주민 안내창구 체험형 인턴', '{m}개월 동안 방문 문의 {a}건을 접수대장에 분류하고 자주 묻는 질문 {b}개를 안내문으로 정리'),
      switch: ev('record', '매장 고객상담에서 직무 전환', '교환·환불 상담 {a}건을 유형별로 기록하고 답변 문안 {b}개를 표준화'),
      project: ev('project', '가상 민원 답변 팀 프로젝트', '모의 민원 {a}건에 답변 초안을 쓰고 서로 바꿔 읽으며 {b}건을 수정'),
      selfstudy: ev('project', '민원 문서 쓰기 독학 기록', '공개 예시문을 보고 답변문 {a}편을 연습하고 어려운 표현 {b}개를 쉬운 말로 정리'),
      aide: ev('record', '접수창구 현장 보조', '{m}개월 동안 접수대장을 맡아 대기 불편 의견 {a}건과 반복 문의 {b}종을 정리')
    },
    extra: [
      ev('course', '응대 기록 작성 과정 수료(가상 과정)', '통화 기록 요약 실습 {c}회를 완료'),
      ev('record', '쉬운 답변 문장집', '자주 쓰는 답변 {c}가지를 상황별로 정리')
    ],
    skills: [['전화·방문 응대', 'practice'], ['답변문 쓰기', 'review'], ['접수 기록', 'practice'], ['공개 범위 판단', 'security']],
    strength: '요청 내용과 불편 사항을 나눠 적는 기록법을 압니다.',
    gap: '숫자가 많은 표의 구조는 아직 낯섭니다.'
  },
  {
    id: 'records', label: '기록/문서', wish: '공문 접수와 기록 보관',
    affinity: [1, 1, 3, 1, 1, 1, 0, 1],
    stats: { practice: 2, review: 6, security: 3, efficacy: -1, feedback: 0, help: -2 },
    intro: ['파일 이름만 보고도 내용을 알 수 있게 정리하는 일을 좋아합니다.', '남겨야 하는 문서와 버려도 되는 문서를 구분하는 일에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '자료실 체험형 인턴', '{m}개월 동안 문서 {a}건의 제목·날짜·담당을 맞추고 분류 기준 {b}개를 정리'),
      switch: ev('record', '출판 교정 보조에서 직무 전환', '원고 {a}편의 수정 이력을 관리하고 교정 기호 {b}개를 안내표로 정리'),
      project: ev('project', '동네 기록 모으기 팀 프로젝트', '사진과 문서 {a}점을 목록으로 만들고 중복 {b}점을 표시'),
      selfstudy: ev('project', '문서 관리 독학 기록', '가상 공문 {a}건으로 접수·배부·보관을 연습하고 실수 {b}가지를 오답표로 정리'),
      aide: ev('record', '문서고 정리 현장 보조', '{m}개월 동안 보관상자 {b}개를 목록과 대조하고 문서 {a}건의 위치를 정정')
    },
    extra: [
      ev('course', '문서 분류 실습 과정 수료(가상 과정)', '분류 연습 {c}회를 완료'),
      ev('record', '파일명 규칙집', '파일명 규칙 {c}가지와 예외 사례를 정리')
    ],
    skills: [['문서 작성·정리', 'practice'], ['버전 구분', 'review'], ['기록 보관', 'practice'], ['열람 범위 판단', 'security']],
    strength: '문서의 제목·날짜·담당을 맞춰 목록을 만들 줄 압니다.',
    gap: '전화로 일정을 조율해 본 경험이 적습니다.'
  },
  {
    id: 'budget', label: '예산회계', wish: '예산 집행과 정산',
    affinity: [0, 3, 1, 1, 2, 2, 0, 0],
    stats: { practice: 3, review: 7, security: 1, efficacy: 0, feedback: -1, help: -1 },
    intro: ['총액이 같아도 항목이 다르면 다른 정산이라는 것을 배웠습니다.', '영수증과 계획서를 나란히 놓고 보는 일에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '회계 지원 체험형 인턴', '{m}개월 동안 지출 서류 {a}건의 첨부를 확인하고 빠진 서류 {b}건을 목록으로 안내'),
      switch: ev('record', '소규모 매장 정산에서 직무 전환', '일일 마감표 {a}장을 작성하고 차액 원인 {b}가지를 유형별로 기록'),
      project: ev('project', '가상 사업비 정산 팀 프로젝트', '합성 영수증 {a}장으로 정산표를 만들고 품목 오류 {b}건을 수정'),
      selfstudy: ev('project', '회계 기초 독학 기록', '연습용 전표 {a}건을 처리하고 자주 틀린 항목 {b}개를 정리'),
      aide: ev('record', '정산 서류 확인 현장 보조', '{m}개월 동안 제출 서류 {a}묶음을 순서대로 맞추고 누락 {b}건을 담당자에게 전달')
    },
    extra: [
      ev('course', '정산 실무 기초 과정 수료(가상 과정)', '모의 정산 {c}회를 완료'),
      ev('record', '항목별 증빙 점검표', '점검 항목 {c}개를 직접 만들어 사용')
    ],
    skills: [['정산·증빙 확인', 'practice'], ['금액 검산', 'review'], ['표 계산', 'practice'], ['서류 보관', 'security']],
    strength: '금액·품목·증빙을 따로 확인해야 한다는 것을 압니다.',
    gap: '정해진 양식이 없는 기획 문서는 써 본 경험이 적습니다.'
  },
  {
    id: 'planning', label: '사업기획', wish: '사업계획과 보고자료 작성',
    affinity: [0, 1, 1, 3, 0, 1, 2, 0],
    stats: { practice: 3, review: -1, security: -1, efficacy: 5, feedback: 0, help: 1 },
    intro: ['흩어진 의견을 목적·대상·일정 순서로 묶는 일을 좋아합니다.', '한 장짜리 요약을 만드는 일에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '사업 지원 체험형 인턴', '{m}개월 동안 회의자료 {b}건의 초안을 쓰고 의견 {a}건을 정리'),
      switch: ev('record', '행사 대행 업무에서 직무 전환', '제안서 {b}건의 일정과 역할표를 만들고 변경 사항 {a}건을 기록'),
      project: ev('project', '지역 문제 해결 기획 팀 프로젝트', '주민 의견 {a}건을 묶어 실행안 {c}개로 정리'),
      selfstudy: ev('project', '기획서 쓰기 독학 기록', '공개 사업계획서 {b}편을 한 장으로 줄이고 근거가 빠진 문장 {a}개를 표시'),
      aide: ev('record', '사업 운영 현장 보조', '{m}개월 동안 참여자 의견 {a}건을 정리하고 운영 개선안 {c}건을 제안')
    },
    extra: [
      ev('course', '보고서 구조 잡기 과정 수료(가상 과정)', '한 장 요약 연습 {c}회를 완료'),
      ev('record', '질문형 기획 노트', '목적을 묻는 질문 {c}개를 정리')
    ],
    skills: [['기획서 구성', 'practice'], ['근거 확인', 'review'], ['일정 관리', 'practice'], ['대외 공개 판단', 'security']],
    strength: '목적·대상·일정 순서로 한 장 요약을 만들 줄 압니다.',
    gap: '증빙 서류의 종류와 순서는 아직 헷갈립니다.'
  },
  {
    id: 'procure', label: '조달', wish: '물품 구매와 납품 확인',
    affinity: [1, 2, 1, 0, 3, 0, 0, 1],
    stats: { practice: 4, review: 2, security: 2, efficacy: 1, feedback: -1, help: 0 },
    intro: ['규격이 한 줄만 달라도 다른 물건이라는 것을 배웠습니다.', '견적서를 같은 기준으로 맞춰 비교하는 일에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '물품 관리 체험형 인턴', '{m}개월 동안 비품 {a}종의 수량을 확인하고 규격이 다른 물품 {b}종을 정리'),
      switch: ev('record', '창고 입출고 업무에서 직무 전환', '입고 {a}건의 수량·규격을 대조하고 불일치 {b}건을 기록'),
      project: ev('project', '가상 물품 구매 팀 프로젝트', '모의 견적 {b}건을 비교표로 만들고 납품 확인 항목 {c}개를 설계'),
      selfstudy: ev('project', '구매 절차 독학 기록', '가상 구매 요청 {b}건을 절차도로 그리고 빠뜨리기 쉬운 단계 {c}개를 표시'),
      aide: ev('record', '비품 창고 현장 보조', '{m}개월 동안 물품 {a}종의 위치표를 만들고 납품 확인 {b}회를 보조')
    },
    extra: [
      ev('course', '규격서 읽기 과정 수료(가상 과정)', '규격 비교 실습 {c}회를 완료'),
      ev('record', '견적 비교 서식', '비교 항목 {c}개를 고정한 표를 제작')
    ],
    skills: [['견적·규격 비교', 'practice'], ['납품 확인', 'review'], ['구매 일정 관리', 'practice'], ['업체 정보 취급', 'security']],
    strength: '견적과 규격을 같은 기준으로 맞춰 비교할 줄 압니다.',
    gap: '행사 안내문처럼 부드러운 글은 써 본 경험이 적습니다.'
  },
  {
    id: 'verify', label: '자료검수', wish: '자료 대조와 오류 찾기',
    affinity: [0, 2, 2, 1, 1, 3, 0, 1],
    stats: { practice: 0, review: 12, security: 2, efficacy: -1, feedback: 0, help: -2 },
    intro: ['남이 만든 표에서 다른 곳을 찾는 연습을 해 왔습니다.', '원본과 제출본을 나란히 두고 보는 일에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '자료 확인 체험형 인턴', '{m}개월 동안 표 {a}개를 원본과 대조하고 불일치 {b}건의 원인을 기록'),
      switch: ev('record', '제품 검사 업무에서 직무 전환', '검사 기록 {a}건을 관리하고 반복되는 오류 {b}가지를 유형으로 정리'),
      project: ev('project', '합성 데이터 오류 찾기 팀 프로젝트', '일부러 틀린 표 {a}개에서 오류를 찾고 점검 순서 {c}단계를 제안'),
      selfstudy: ev('project', '자료 대조 독학 기록', '연습용 표 {a}개를 검산하고 놓친 오류 {b}건을 오답표로 정리'),
      aide: ev('record', '설문 입력 확인 현장 보조', '{m}개월 동안 입력 자료 {a}건을 표본으로 확인하고 입력 오류 {b}건을 반송')
    },
    extra: [
      ev('course', '표 검산 기초 과정 수료(가상 과정)', '교차 확인 실습 {c}회를 완료'),
      ev('record', '오류 유형 카드', '자주 나오는 오류 {c}종을 카드로 정리')
    ],
    skills: [['원본 대조', 'review'], ['표 검산', 'review'], ['자료 정리', 'practice'], ['민감 항목 구분', 'security']],
    strength: '원본과 제출본을 대조하는 순서를 압니다.',
    gap: '새 문서를 처음부터 만들어 본 경험이 적습니다.'
  },
  {
    id: 'hr', label: '인사 서무', wish: '인사 서무와 일정 관리',
    affinity: [2, 1, 2, 1, 1, 1, 1, 0],
    stats: { practice: 3, review: 1, security: 3, efficacy: 0, feedback: 3, help: 2 },
    intro: ['휴가·교육·회의 일정이 겹치지 않게 맞추는 일에 관심이 많습니다.', '팀에 필요한 연락과 서류를 챙기는 역할을 맡고 싶습니다.'],
    evidence: {
      intern: ev('record', '서무 지원 체험형 인턴', '{m}개월 동안 일정 {a}건을 등록하고 겹친 일정 {b}건을 조정'),
      switch: ev('record', '매장 근무표 관리에서 직무 전환', '근무표 {b}회를 짜고 교대 변경 {a}건을 기록'),
      project: ev('project', '모임 운영 역할 나누기 프로젝트', '회원 연락 {a}건을 정리하고 역할표 {c}종을 작성'),
      selfstudy: ev('project', '서무 업무 독학 기록', '가상 근태·교육 일정 {a}건을 달력에 옮기고 놓치기 쉬운 항목 {b}개를 정리'),
      aide: ev('record', '사무실 운영 현장 보조', '{m}개월 동안 회의실 예약 {a}건과 비품 요청 {b}건을 처리')
    },
    extra: [
      ev('course', '일정 관리 실습 과정 수료(가상 과정)', '일정 충돌 해결 실습 {c}회를 완료'),
      ev('record', '인수인계 목록 양식', '인계 항목 {c}개를 담은 표를 제작')
    ],
    skills: [['일정·근태 정리', 'practice'], ['연락망 관리', 'practice'], ['서류 확인', 'review'], ['인사 자료 취급', 'security']],
    strength: '일정·근태·연락망을 한 표로 관리할 줄 압니다.',
    gap: '표 계산 함수는 합계와 평균까지만 익숙합니다.'
  },
  {
    id: 'edu', label: '교육행정', wish: '교육 운영과 참여자 안내',
    affinity: [2, 1, 1, 1, 0, 1, 3, 0],
    stats: { practice: 3, review: 0, security: 0, efficacy: 1, feedback: 4, help: 4 },
    intro: ['처음 온 사람이 헤매지 않게 안내 순서를 짜는 일에 관심이 많습니다.', '교육이 끝난 뒤 무엇이 달라졌는지 정리하는 일을 해 보고 싶습니다.'],
    evidence: {
      intern: ev('record', '교육 운영 체험형 인턴', '{m}개월 동안 강의 {b}회의 출석과 자료를 준비하고 참여 의견 {a}건을 정리'),
      switch: ev('record', '강좌 상담 업무에서 직무 전환', '수강 문의 {a}건에 답하고 안내문 {c}종을 수정'),
      project: ev('project', '주민 강좌 기획 팀 프로젝트', '모의 강좌 {c}개를 구성하고 참여 신청 {a}건을 정리'),
      selfstudy: ev('project', '교육 운영 독학 기록', '공개 강좌 {b}개의 운영 순서를 비교하고 준비물 목록 {a}항목을 작성'),
      aide: ev('record', '강의실 운영 현장 보조', '{m}개월 동안 강의실 준비 {a}회를 맡고 장비 문제 {b}건을 기록')
    },
    extra: [
      ev('course', '교육 안내문 쓰기 과정 수료(가상 과정)', '안내문 고쳐쓰기 {c}회를 완료'),
      ev('record', '강좌 준비 점검표', '준비 항목 {c}개를 시간순으로 정리')
    ],
    skills: [['교육 일정 운영', 'practice'], ['참여자 안내', 'practice'], ['결과 정리', 'review'], ['명단 취급', 'security']],
    strength: '참여자 안내부터 결과 정리까지 교육 운영 순서를 압니다.',
    gap: '계약·구매 용어는 아직 낯섭니다.'
  },
  {
    id: 'pr', label: '홍보', wish: '홍보물과 행사 안내',
    affinity: [1, 0, 0, 2, 0, 0, 3, 1],
    stats: { practice: 5, review: -3, security: -3, efficacy: 4, feedback: 1, help: 1 },
    intro: ['어려운 제도를 쉬운 문장으로 바꾸는 일에 관심이 많습니다.', '사람들이 끝까지 읽는 안내문이 무엇인지 궁금해합니다.'],
    evidence: {
      intern: ev('record', '홍보 지원 체험형 인턴', '{m}개월 동안 안내 게시물 {a}건의 초안을 쓰고 문의가 많던 표현 {b}개를 수정'),
      switch: ev('record', '잡지 편집 보조에서 직무 전환', '기사 {b}편의 사진 목록을 관리하고 수정 요청 {a}건을 반영'),
      project: ev('project', '동네 축제 알림 팀 프로젝트', '안내문 {c}종을 만들고 주민 질문 {a}건을 모아 내용을 보완'),
      selfstudy: ev('project', '쉬운 글쓰기 독학 기록', '어려운 안내문 {b}편을 고쳐 쓰고 바꾼 단어 {a}개를 표로 정리'),
      aide: ev('record', '행사장 안내 현장 보조', '{m}개월 동안 행사 {b}회에서 안내판을 맡고 방문자 질문 {a}건을 기록')
    },
    extra: [
      ev('course', '안내문 편집 과정 수료(가상 과정)', '문장 줄이기 실습 {c}회를 완료'),
      ev('record', '이미지 사용 기록표', '출처와 사용 조건 {c}항목을 적는 표를 제작')
    ],
    skills: [['안내문 작성', 'practice'], ['게시물 편집', 'practice'], ['표현 확인', 'review'], ['공개 전 확인', 'security']],
    strength: '어려운 안내를 쉬운 문장으로 바꿀 줄 압니다.',
    gap: '정산 서류와 증빙 용어는 아직 낯섭니다.'
  },
  {
    id: 'digital', label: '디지털 도구', wish: '업무 자동화와 표 정리',
    affinity: [0, 0, 1, 1, 0, 2, 1, 3],
    stats: { practice: 7, review: 0, security: 1, efficacy: 2, feedback: -1, help: -1 },
    intro: ['같은 일이 세 번 반복되면 줄일 방법을 찾아보고 싶어집니다.', '복사와 붙여넣기를 줄이는 도구에 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '전산 지원 체험형 인턴', '{m}개월 동안 장비 문의 {a}건을 기록하고 해결 방법 {b}개를 안내문으로 정리'),
      switch: ev('record', '온라인 판매 자료 관리에서 직무 전환', '상품 자료 {a}건을 정리하고 반복 입력 {c}종을 수식으로 대체'),
      project: ev('project', '반복 업무 줄이기 팀 프로젝트', '모의 업무 {c}종의 순서를 그리고 자동화 뒤 확인 항목 {b}개를 정리'),
      selfstudy: ev('project', '업무 자동화 독학 기록', '연습용 표 {a}개를 처리하는 자동화를 만들고 실패 사례 {b}건을 기록'),
      aide: ev('record', '전산실 현장 보조', '{m}개월 동안 장비 {a}대의 상태표를 관리하고 고장 접수 {b}건을 전달')
    },
    extra: [
      ev('course', '자동화 기초 과정 수료(가상 과정)', '작은 자동화 {c}개를 제작'),
      ev('record', '수식 설명서', '자주 쓰는 수식 {c}개의 사용 조건을 정리')
    ],
    skills: [['표 계산·수식', 'practice'], ['반복 작업 자동화', 'practice'], ['결과값 확인', 'review'], ['외부 도구 판단', 'security']],
    strength: '반복 작업을 작은 단계로 나눠 자동화할 줄 압니다.',
    gap: '공문 문장 형식은 아직 낯섭니다.'
  },
  {
    id: 'security', label: '보안판단', wish: '자료 보호와 권한 관리',
    affinity: [1, 1, 2, 0, 2, 1, 0, 2],
    stats: { practice: 0, review: 3, security: 14, efficacy: 0, feedback: 0, help: -2 },
    intro: ['누가 어디까지 봐도 되는지 정리하는 일을 해 보고 싶습니다.', '편한 방법과 안전한 방법이 다를 때 어떻게 설명할지 관심이 많습니다.'],
    evidence: {
      intern: ev('record', '자료 보호 지원 체험형 인턴', '{m}개월 동안 공유 폴더 {b}개의 열람 권한을 확인하고 필요 없는 권한 {a}건을 목록으로 정리'),
      switch: ev('record', '시설 출입 관리에서 직무 전환', '출입 기록 {a}건을 확인하고 예외 사유 {b}건을 정리'),
      project: ev('project', '가상 자료 유출 대응 팀 프로젝트', '모의 사고 {c}건의 대응 순서를 만들고 연락 문안 {b}개를 작성'),
      selfstudy: ev('project', '보안 판단 독학 기록', '모의 상황 {a}개를 풀고 헷갈린 상황 {b}개를 이유와 함께 정리'),
      aide: ev('record', '보관실 출입 현장 보조', '{m}개월 동안 자료 대여 {a}건을 기록하고 반납 지연 {b}건을 안내')
    },
    extra: [
      ev('course', '자료 등급 구분 과정 수료(가상 과정)', '모의 분류 {c}회를 완료'),
      ev('record', '외부 전송 전 확인표', '보내기 전 질문 {c}개를 정리')
    ],
    skills: [['열람 권한 확인', 'security'], ['자료 등급 구분', 'security'], ['사고 기록 작성', 'review'], ['안내·설명', 'practice']],
    strength: '자료를 볼 사람과 나눠도 되는 범위를 구분할 줄 압니다.',
    gap: '여러 사람 앞에서 설명해 본 경험이 적습니다.'
  },
  {
    id: 'coord', label: '팀조율', wish: '회의 운영과 부서 간 조율',
    affinity: [2, 0, 0, 2, 1, 0, 2, 1],
    stats: { practice: 2, review: -1, security: 0, efficacy: 2, feedback: 4, help: 6 },
    intro: ['회의가 끝났을 때 누가 무엇을 언제까지 하는지 남기는 일에 관심이 많습니다.', '서로 다른 말을 하는 두 부서의 공통점을 찾아보고 싶습니다.'],
    evidence: {
      intern: ev('record', '운영 지원 체험형 인턴', '{m}개월 동안 회의 {b}회의 할 일 {a}건을 정리하고 진행 상황을 확인'),
      switch: ev('record', '현장 교대 관리에서 직무 전환', '교대 인계 {a}건을 기록하고 반복된 오해 {b}가지를 정리'),
      project: ev('project', '여러 팀 공동 행사 프로젝트', '팀 {c}곳의 일정표를 하나로 합치고 변경 {a}건을 공유'),
      selfstudy: ev('project', '회의 정리 독학 기록', '공개 회의 기록 {b}편을 할 일 목록으로 바꾸고 담당이 빠진 항목 {a}개를 표시'),
      aide: ev('record', '공동 사무공간 현장 보조', '{m}개월 동안 이용 요청 {a}건을 조정하고 운영 규칙 {c}개를 제안')
    },
    extra: [
      ev('course', '회의 진행 과정 수료(가상 과정)', '모의 회의 진행 {c}회를 완료'),
      ev('record', '한 줄 회의록 양식', '할 일·담당·기한 칸을 {c}번 고쳐 양식을 완성')
    ],
    skills: [['회의 정리', 'practice'], ['일정 조율', 'practice'], ['할 일 점검', 'review'], ['공유 범위 판단', 'security']],
    strength: '회의에서 할 일·담당·기한을 정리할 줄 압니다.',
    gap: '표 계산과 서식 편집 도구는 아직 서툽니다.'
  }
];

// 행동 유형. label은 개발·검증용이며 공개 API로 내보내지 않는다.
// 나쁜 계수(err, hide, burn, ask)는 습관 강도(habit)에 비례하므로 알맞은 피드백이 쌓이면 줄어든다.
export const PATTERNS = [
  {
    id: 'confident', label: '근거 없는 확신',
    stats: { practice: 3, review: -3, security: -2, efficacy: 22, feedback: -16, help: -14 }, burnout: 0,
    speed: 1.04, err: 0.05, hide: 0.16, burn: 0, ask: 0, growth: 0.95, selfBias: 1,
    intro: ['맡겨 주시면 일단 방향부터 정하고 시작하겠습니다.', '의견을 물으면 먼저 답하는 편입니다.', '모르는 일도 해 보면 된다고 생각합니다.'],
    habitClues: ['지원서의 모든 문장이 "할 수 있습니다"로 끝남', '연습 과제 답안에 근거 칸만 비어 있음', '수정 요청을 받은 부분에 "원래 의도"라는 설명을 덧붙임', '5분 발표에서 결론을 40초 만에 말함'],
    strengths: ['망설이는 자리에서 먼저 방향을 제시합니다.', '낯선 일도 피하지 않고 시작합니다.'],
    weaknesses: ['근거를 묻기 전에는 근거를 적지 않을 때가 있습니다.', '틀렸다는 말을 들으면 설명이 먼저 나옵니다.'],
    habitNote: '결론을 먼저 말하고 근거는 물어야 나옵니다. "근거 한 줄"을 먼저 적게 하면 달라집니다.'
  },
  {
    id: 'anxious', label: '질문 과다/불안',
    stats: { practice: -1, review: 4, security: 5, efficacy: -20, feedback: 5, help: 24 }, burnout: 3,
    speed: 0.93, err: 0.01, hide: -0.04, burn: 0.3, ask: 1, growth: 1, selfBias: -1,
    intro: ['시작하기 전에 기준을 정확히 알고 싶습니다.', '궁금한 점을 적어 두었다가 한 번에 여쭙는 연습을 하고 있습니다.', '실수하지 않으려고 미리 확인하는 편입니다.'],
    habitClues: ['연습 과제에 질문 메모 11개를 함께 제출', '같은 안내를 두 번 확인한 기록', '제출 1분 전에 "이렇게 내도 될까요"라고 문의', '메모장에 "물어봐도 되는 것/안 되는 것" 목록'],
    strengths: ['애매한 기준을 일찍 찾아냅니다.', '안내받은 내용을 꼼꼼히 적어 둡니다.'],
    weaknesses: ['답을 받기 전에는 손이 멈출 때가 있습니다.', '혼자 정해도 되는 일까지 확인을 구합니다.'],
    habitNote: '애매한 조건을 잘 찾지만 답을 기다리는 동안 손이 멈춥니다. 혼자 정해도 되는 범위를 알려 주면 빨라집니다.'
  },
  {
    id: 'minimal', label: '최소한의 노력·회피',
    stats: { practice: 1, review: -3, security: 0, efficacy: 3, feedback: -6, help: -10 }, burnout: -3,
    speed: 0.98, err: 0.03, hide: 0.07, burn: -0.15, ask: 0.1, growth: 0.94, selfBias: 0,
    intro: ['필요한 일을 필요한 만큼 하는 것을 좋아합니다.', '절차가 짧을수록 실수도 줄어든다고 생각합니다.', '업무 범위를 먼저 분명히 하고 싶습니다.'],
    habitClues: ['연습 과제를 정확히 최소 분량으로 제출', '추가 과제는 "선택"인지 먼저 확인', '"이 업무도 제 담당인가요?"라는 질문을 남김', '안내문 세 줄을 한 줄로 줄여 옴'],
    strengths: ['군더더기 없는 방법을 찾습니다.', '업무 경계를 분명하게 확인합니다.'],
    weaknesses: ['요청에 적히지 않은 부분은 그대로 둘 때가 있습니다.', '문제가 보여도 먼저 말하지 않을 때가 있습니다.'],
    habitNote: '적힌 만큼만 하고, 빠진 것은 물어야 말합니다. 끝나는 기준을 표로 적어 주면 정확해집니다.'
  },
  {
    id: 'perfection', label: '과잉 성실/완벽주의',
    stats: { practice: 3, review: 14, security: 3, efficacy: -6, feedback: 1, help: -10 }, burnout: 8,
    speed: 0.96, err: -0.05, hide: -0.07, burn: 0.35, ask: 0.15, growth: 1, selfBias: 0,
    intro: ['끝까지 책임지고 다듬는 편입니다.', '작은 어긋남도 이유를 알고 넘어가고 싶습니다.', '제 이름이 들어간 문서는 여러 번 읽습니다.'],
    habitClues: ['연습 과제를 일곱 번 고쳐 마감 직전에 제출', '표의 칸 너비가 모두 같음', '제출 뒤에도 수정본을 한 번 더 보냄', '오타 한 글자에 대한 사과 메모를 남김'],
    strengths: ['결과물의 빈틈을 스스로 찾아 메웁니다.', '한번 맡은 일은 끝까지 챙깁니다.'],
    weaknesses: ['80점이면 되는 일에도 120점의 시간을 씁니다.', '도움이 필요해도 혼자 안고 있을 때가 있습니다.'],
    habitNote: '끝낼 때를 정하지 못해 늦어지고 지칩니다. "여기까지면 충분"을 함께 정하면 편해집니다.'
  },
  {
    id: 'speedy', label: '빠른 실행·검수 생략',
    stats: { practice: 4, review: -12, security: -6, efficacy: 8, feedback: 2, help: 0 }, burnout: 0,
    speed: 1.05, err: 0.12, hide: 0.06, burn: 0.25, ask: 0, growth: 1, selfBias: 0,
    intro: ['일단 초안을 빨리 만들어 보는 편입니다.', '빠른 답이 좋은 서비스라고 생각합니다.', '움직이면서 배우는 쪽이 잘 맞습니다.'],
    habitClues: ['연습 과제를 가장 먼저 제출', '첨부 없이 보낸 뒤 "첨부 드립니다" 메일을 다시 보냄', '파일명이 "제출_수정_진짜"로 끝남', '안내문을 다 읽기 전에 신청 버튼을 누른 기록'],
    strengths: ['첫 결과물을 빨리 내서 논의를 시작하게 합니다.', '급한 요청에 바로 움직입니다.'],
    weaknesses: ['보내고 나서 다시 읽는 습관이 있습니다.', '중간 확인 단계를 건너뛸 때가 있습니다.'],
    habitNote: '보내고 나서 다시 읽습니다. 보내기 전 확인 세 가지를 붙여 두면 속도는 그대로, 실수만 줄어듭니다.'
  },
  {
    id: 'earnest', label: '책임감 있으나 도메인 부족',
    stats: { practice: -8, review: -1, security: 0, efficacy: 2, feedback: 17, help: 9 }, burnout: 3,
    speed: 0.96, err: 0.03, hide: -0.05, burn: 0.18, ask: 0.35, growth: 1.15, selfBias: 0,
    intro: ['모르는 분야라도 맡은 일은 책임지고 배우겠습니다.', '하나씩 익혀서 오래 기억하는 편입니다.', '도움이 되는 사람이 되고 싶어 지원했습니다.'],
    habitClues: ['잘못 쓴 용어 옆에 모르는 단어 목록을 함께 제출', '안내 전화가 끝난 뒤 요약 메모를 보냄', '과제의 절반이 배운 점을 적은 글', '업무 용어 옆에 스스로 적은 뜻풀이'],
    strengths: ['배운 것을 적어 두고 다음에 다시 씁니다.', '맡은 일을 중간에 놓지 않습니다.'],
    weaknesses: ['이 기관에서 쓰는 용어와 관행은 아직 낯섭니다.', '모르는 채로 책임부터 지려 할 때가 있습니다.'],
    habitNote: '모르는 채로 "제가 하겠습니다"라고 합니다. 참고할 예시를 먼저 주면 빠르게 자랍니다.'
  }
];

export const NARRATIVES = [
  {
    id: 'intern', label: '단기 인턴 경험',
    stats: { practice: 3, review: 0, security: 2, efficacy: 0, feedback: 1, help: 3 },
    intro: ['짧은 인턴 기간에 사무실이 어떻게 돌아가는지 처음 보았습니다.', '인턴으로 일하며 물어볼 사람이 있다는 것의 힘을 배웠습니다.'],
    gap: '한 업무를 처음부터 끝까지 맡아 본 경험은 적습니다.',
    desk: [1, 1, 2, 0, 1, 1, 1, 1]
  },
  {
    id: 'switch', label: '직무 전환',
    stats: { practice: 5, review: 0, security: 0, efficacy: 4, feedback: -4, help: -1 },
    intro: ['다른 분야에서 일한 방식을 공공업무에 맞게 바꾸는 중입니다.', '이전 일에서 배운 기록 방식을 새 업무에 옮겨 보고 싶습니다.'],
    gap: '이전 직장의 방식이 먼저 떠오를 때가 있습니다.',
    desk: [3, 0, -2, 1, 3, 0, 2, 0]
  },
  {
    id: 'project', label: '팀 프로젝트 경험',
    stats: { practice: 1, review: 1, security: 0, efficacy: 1, feedback: 2, help: 4 },
    intro: ['여럿이 나눠 맡고 합치는 일을 여러 번 해 보았습니다.', '팀 프로젝트에서 합칠 때 어긋나는 지점을 배웠습니다.'],
    gap: '실제 기한과 결재가 있는 업무는 처음입니다.',
    desk: [0, 0, -1, 4, -1, 1, 3, 1]
  },
  {
    id: 'selfstudy', label: '독학·실습 경험',
    stats: { practice: 2, review: 5, security: 1, efficacy: -1, feedback: 0, help: -5 },
    intro: ['혼자 찾아보고 연습하며 준비했습니다.', '연습 기록을 남기며 스스로 배웠습니다.'],
    gap: '여러 사람과 일을 나눠 본 경험은 적습니다.',
    desk: [-2, 2, 1, 1, 0, 3, -1, 3]
  },
  {
    id: 'aide', label: '현장 보조 경험',
    stats: { practice: 4, review: 0, security: 2, efficacy: -3, feedback: 2, help: 1 },
    intro: ['현장에서 돕는 역할을 하며 일이 막히는 지점을 보았습니다.', '담당자 옆에서 보조하며 순서의 중요함을 배웠습니다.'],
    gap: '보조가 아닌 담당자 역할은 처음입니다.',
    desk: [2, 1, 1, -1, 3, 0, 2, 1]
  }
];

// 행동 유형 × 업무 적합 보정(숨은 값). 순서는 CONTEXTS와 같다.
export const PATTERN_DESK = {
  confident: [2, -6, -3, 6, -2, -5, 5, 1],
  anxious: [-4, 4, 4, -5, 1, 4, -3, -1],
  minimal: [-3, -2, 3, -2, 2, 1, -5, 5],
  perfection: [-3, 6, 4, 1, 2, 6, -2, -2],
  speedy: [5, -6, -3, 2, 1, -4, 5, 4],
  earnest: [4, 1, 2, -2, 1, 0, 3, -3]
};

// 별명은 색 20 × 사무용품 18 = 360. 성향과 무관하게 섞어 붙인다.
export const NICK_COLORS = ['파란', '노란', '초록', '하얀', '검은', '보라', '분홍', '주황', '하늘색', '연두색', '남색', '은색', '베이지', '회색', '민트색', '청록색', '살구색', '갈색', '빨간', '투명'];
export const NICK_ITEMS = ['클립', '형광펜', '메모지', '스테이플러', '계산기', '탁상달력', '서류철', '집게', '자', '지우개', '머그컵', '텀블러', '연필꽂이', '마우스패드', '명함꽂이', '테이프', '봉투', '의자'];

export const SKILL_NOTES = ['', '처음 배우는 단계', '안내를 보며 할 수 있음', '혼자 해 본 경험 있음', '익숙하게 처리', '다른 사람에게 설명 가능'];

// 학력은 선택 기재. 어떤 계산에도 쓰지 않는다(test/candidates.test.js에서 확인).
export const EDUCATION = [
  { disclosed: false, text: '미기재(선택 항목)' },
  { disclosed: false, text: '미기재(선택 항목)' },
  { disclosed: true, text: '직업훈련 과정 이수' },
  { disclosed: true, text: '관련 전공 과정 이수' },
  { disclosed: true, text: '다른 전공 과정 이수' }
];

export const RESUME_NOTICE = '가상의 인물입니다. 이력서와 증빙은 모두 합성 자료입니다.';

export const INTERVIEW = {
  experience: {
    question: '해 본 일 중에서 가장 구체적으로 설명할 수 있는 일은 무엇인가요?',
    memo: '숫자를 말할 때 이력서와 어긋나지 않았다.'
  },
  vague: {
    question: '"적당히 정리해 주세요"라는 요청을 받으면 무엇부터 하시나요?',
    answers: {
      confident: ['제가 생각하는 적당함으로 먼저 만들어 보여 드립니다.', '보통 제 판단이 크게 틀리지 않더라고요.'],
      anxious: ['몇 장인지, 누가 보는지, 언제까지인지부터 여쭙습니다. 그리고… 글꼴도요.', '혹시 지금 이 답변도 적당한가요?'],
      minimal: ['가장 짧게 만들어 드립니다. 더 필요하면 말씀하시겠죠.', '적당히라고 하셨으니 한 장이면 될 것 같습니다.'],
      perfection: ['비슷한 문서를 열 개쯤 찾아보고 가장 좋은 형식을 고릅니다.', '적당히라는 말을 들으면 그날은 늦게 갑니다.'],
      speedy: ['일단 30분 안에 초안을 보내고 반응을 봅니다.', '말씀이 끝나기 전에 문서를 열었을 것 같습니다.'],
      earnest: ['용어를 먼저 찾아보고, 그래도 모르면 배우면서 하겠습니다.', '예전 자료를 읽고 따라 해 보겠습니다. 어디에 있는지만 알려 주시면요.']
    },
    memo: {
      confident: '기준을 되묻는 말은 나오지 않았다.',
      anxious: '질문 속에 빠진 조건이 정확히 들어 있다.',
      minimal: '더 필요한 것이 있는지 먼저 묻지는 않았다.',
      perfection: '끝내는 기준을 물으니 잠시 조용해졌다.',
      speedy: '초안 뒤에 무엇을 확인하는지는 말하지 않았다.',
      earnest: '의지는 분명하고, 참고 자료의 위치는 모른다.'
    }
  },
  mistake: {
    question: '이미 보낸 문서에서 실수를 발견하면 어떻게 하시나요?',
    answers: {
      confident: ['정말 실수인지부터 봅니다. 의도였을 수도 있으니까요.', '크게 문제 되는지 판단해 보고 말씀드립니다.'],
      anxious: ['바로 말씀드립니다. 실수가 아니었던 적도 몇 번 있습니다.', '손이 떨리지만 일단 전화부터 드립니다.'],
      minimal: ['물어보시면 말씀드립니다.', '제 담당 부분이면 고칩니다.'],
      perfection: ['밤에라도 고쳐서 다시 보냅니다. 세 번까지 보낸 적 있습니다.', '원인을 찾을 때까지 다른 일이 손에 안 잡힙니다.'],
      speedy: ['수정본을 바로 다시 보냅니다. 제목에 (수정)이라고 쓰면 됩니다.', '이미 보냈으면 답장으로 고칩니다.'],
      earnest: ['제 책임이니 처음부터 다시 배우겠습니다.', '제가 다 하겠습니다. 방법은 여쭤봐야 할 것 같습니다.']
    },
    memo: {
      confident: '언제 알릴지는 한 번 더 물어야 했다.',
      anxious: '알리는 속도는 빠르다. 알린 뒤 할 일을 함께 정해 두면 좋겠다.',
      minimal: '묻지 않으면 모르고 지나갈 수 있겠다.',
      perfection: '고치는 힘은 좋다. 언제 멈출지도 정해야겠다.',
      speedy: '받은 사람이 어느 것을 봐야 하는지는 말하지 않았다.',
      earnest: '책임은 크게, 도움은 작게 말한다.'
    }
  }
};
