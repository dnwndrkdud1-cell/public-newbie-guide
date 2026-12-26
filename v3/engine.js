// 우리회사 공공AX 도전! — fictional agency, fictional evaluation and disciplinary process.
// Browser ES module, no storage, remote services or external data.
const SHIFT = 40000;
const RULES = {
  normal: { times: [0,0,12,24], window: 27, stress: 5, trust: 90, budget: 100, rest: 10, grant: 12 },
  hard: { times: [0,0,9,18,27], window: 24, stress: 10, trust: 80, budget: 82, rest: 6, grant: 8 },
  nightmare: { times: [0,0,6,13,20,27], window: 21, stress: 16, trust: 72, budget: 76, rest: 5, grant: 8 }
};
const STAGES = ['수요·망·권한', '개념검증·데이터·품질', '시범 운영·점검·교육', '성과·감사·인사고과'];
const MONTHS = [
  ['현장 수요 조사',38,74,'무엇을 줄일지 먼저 재 보세요. 예상 시간은 아직 실적이 아닙니다.'],
  ['업무망의 벽',48,46,'승인된 환경에서 가능한 기능부터 시험하세요.'],
  ['권한과 책임',55,52,'계정 수와 현장 사용은 다릅니다. 누가 무엇을 볼지 확인하세요.'],
  ['개념검증 첫날',54,54,'가짜 근거를 찾아내는 시간도 비용입니다.'],
  ['데이터 다이어트',58,42,'시험에 필요한 정보만 남기고 출처와 버전을 확인하세요.'],
  ['검증 성적표',66,50,'실패도 시험 결과입니다. 검수 전후의 시간을 비교하세요.'],
  ['시범 창구 개장',57,34,'챗봇이 멈출 때 사람이 이어받을 자리를 남겨 두세요.'],
  ['국가 보안점검단',69,43,'가상 점검단은 지적만 합니다. 증빙과 시정 기록을 점검하세요.'],
  ['교육과 본업',49,50,'동료와 함께 검토한 분야는 더 빠르고 저렴하게 나눌 수 있어요.'],
  ['진짜 절감액',61,35,'사용료와 재작업, 야근까지 뺀 효과를 확인하세요.'],
  ['감사와 소명',70,41,'사람의 최종 판단과 변경 근거를 남기세요.'],
  ['연말 인사고과',68,34,'실제 도입과 팀의 기여를 함께 평가합니다. 목표는 A 이상!']
];
const LABELS = ['없음','시정 요구','내부 인사위 회부','내부 인사위 징계 결정'];
// Six slots per month. Source, team, urgency, response type, title, dilemma,
// then three action/result pairs. The first three cases anchor each month's story.
const CASES = [
  // 01 · demand
  ['u','문서',2,'inflate','절감 시간부터 쓰세요','“도입은 내일, 성과 보고는 오늘!” 팀에선 아직 뭘 줄일지도 모른다.',
   '예상을 실적으로','보고서가 시간을 벌었다. 팀은 그 시간을 갚아야 한다.','기준 시간 측정','복사보다 대조에 시간이 더 든다는 걸 찾았다.','업무 일지 수합','추측 대신 일주일치 작업 시간이 모였다.'],
  ['t','일정',2,'rush','프롬프트만 백 번째','“이번엔 챗봇 말투를 바꿨어요!” 실험 노트는 백 줄, 오늘 회신은 영 건이다.',
   '시연부터 추가','말투는 다정해졌다. 회신 독촉도 한 건 늘었다.','실험 시간 합의','본업을 먼저 끝내고 실험 결과를 함께 보게 됐다.','회신·실험 짝 배정','둘이 번갈아 실험하니 창구에 한 사람은 남았다.'],
  ['i','운영',1,'contain','도입팀의 정원은 나','“전담 인력은 다음에요.” 새 프로젝트 조직도에 내 이름표만 네 장이다.',
   '대상 한 건 제한','신청서 한 종류만 남겨 과부하를 막았다.','역할별 공수 기록','한 사람이 동시에 네 곳에 있을 수 없음을 표로 입증했다.','공동 지원 요청','옆 팀에서 검수 시간을 나눠 주기로 했다.'],
  ['t','자료',1,'pilot','복사 붙여넣기 마라톤','“메일에서 제목만 옮겨도 오전이 가요.” 대답하는 AI보다 정리가 더 급하다.',
   '모의 제목 분류','가짜 메일 열 건으로 목록 정리 시간을 쟀다.','오분류 원인 확인','비슷한 제목을 구분할 기준이 생겼다.','현장 표본 협업','창구별로 자주 헷갈리는 제목을 모았다.'],
  ['u','일정',1,'rush','일단 로봇부터','“로봇이 나오는 장면 없나요?” 정작 요청받은 건 회의록 정리다.',
   '시연 영상까지','회의록에 영상 제작 일정이 추가됐다.','요청 범위 확정','장식 대신 결정 사항을 찾는 기능이 남았다.','현장 인터뷰','회의 참석자들은 후속 할 일 목록을 골랐다.'],
  ['i','자료',2,'contain','표준 양식이 여덟 벌','“모두 표준입니다.” 같은 항목이 여덟 이름으로 불린다.',
   '한 양식만 시험','혼용은 막았다. 일곱 양식이 줄을 서 있다.','항목 사전 검토','다른 이름 아래 숨어 있던 같은 뜻을 찾았다.','양식 담당 연결','각 팀이 필수 항목만 남겼다.'],

  // 02 · network
  ['i','운영',3,'risk','업무망의 유리벽','“시연 때 되던 버튼인데요?” 업무 환경에서 허용되지 않은 연결이 멈췄다.',
   '승인 전 사용 재촉','사용 일정만 당겼다. 보안 검토가 비어 있다.','허용 환경 확인','승인된 내부 환경에서 가능한 기능만 남겼다.','분리 시험실 요청','지원팀이 모의 자료용 시험 자리를 마련했다.'],
  ['u','문서',2,'rush','도입 공문이 먼저','“다음 주 전면 개시로 써요.” 검토 회신 예정일은 그다음 주다.',
   '개시일 선공표','달력이 먼저 달렸다. 팀은 설명문을 다시 쓴다.','승인 조건 명시','시험 시작과 업무 적용을 다른 일정으로 나눴다.','일정 공동 조정','검토팀이 가능한 날짜를 표시했다.'],
  ['t','자료',2,'contain','예제 파일의 출처','“이거 연습용 맞죠?” 파일 이름만 예제고 내용의 출처는 불명이다.',
   '사용 일시 중지','자료를 보류했다. 실습은 칠판으로 이어 간다.','출처와 등급 확인','사용 가능한 예제만 시험 목록에 남았다.','합성 예제 요청','가짜 사례로도 같은 동작을 확인했다.'],
  ['i','운영',1,'pilot','내부 도구의 첫 출근','“답은 느려도 안에서 돼요.” 승인 도구의 대기 줄이 복도만큼 길다.',
   '소량 처리 측정','짧은 예시로 대기 시간을 재서 한계를 알렸다.','처리량 검토','동시에 몰리는 시간대를 찾아냈다.','예약 시간 분담','사용 시간이 겹치지 않게 자리를 나눴다.'],
  ['t','문서',2,'risk','회의록 녹음 버튼','“요약도 된다길래요.” 녹음 범위와 안내가 아직 정해지지 않았다.',
   '일괄 기록 추진','편의만 앞세운 계획에 이의가 쌓였다.','동의·보관 범위 점검','필요한 결정 사항만 정리하기로 합의했다.','기록 담당 협의','녹음 없는 대체 기록을 마련했다.'],
  ['u','일정',1,'inflate','접속 불가도 이용자','“계정 수가 사용자 수 아닌가요?” 계정은 백 개, 체험 자리는 둘이다.',
   '계정 전부 집계','표가 먼저 만석이다. 실제 자리는 비었다.','실사용 기준 확정','발급과 실제 사용을 따로 표기했다.','참여 현황 대조','체험을 마친 인원만 다시 집계했다.'],

  // 03 · permissions
  ['t','자료',3,'risk','검색창이 너무 친절해','“제가 볼 수 없는 문서 제목까지 알려 줘요.” 편한 검색이 선을 넘었다.',
   '노출 점검 생략','검색 범위가 남아 점검 대상이 됐다.','권한별 결과 검수','열람 범위를 벗어난 항목을 시험에서 걸렀다.','권한 담당 점검','담당자별로 볼 수 있는 범위를 함께 맞췄다.'],
  ['i','운영',2,'contain','퇴직한 계정의 출석','“지난 담당도 이용 중으로 떠요.” 이용권 하나가 빈 책상에 묶였다.',
   '해당 좌석 보류','좌석을 잠시 비우고 확인을 기다린다.','권한 회수 대조','인사 변경과 계정 목록의 시차를 찾았다.','관리자 정비 요청','계정 정리가 끝나 새 담당이 자리를 받았다.'],
  ['u','일정',2,'rush','한 계정으로 전 직원','“오늘 전원 교육이죠?” 승인된 실습 자리가 모자란다.',
   '교육 일정 강행','앞줄만 실습하고 뒷줄은 보충 수업에 남았다.','분반 기준 확정','실습이 필요한 사람부터 차례를 정했다.','강사 교대 요청','시연반과 실습반이 서로 자리를 바꿨다.'],
  ['i','문서',2,'risk','반출 검토의 빈칸','“파일은 안 보내도 된다더니요?” 외부 처리 범위가 계약 초안에 없다.',
   '범위 확인 생략','처리 경계가 빈칸인 채로 점검표에 올랐다.','반출 조건 기록','내부 처리 대상과 사용 보류 대상을 구별했다.','계약·보안 합동 검토','서로 다른 가정을 문장 하나로 맞췄다.'],
  ['t','문서',1,'pilot','안내문 쉬운 말 버전','“어려운 단어만 바꿔 볼까요?” 공개된 예제 한 장이 기다린다.',
   '예문 한 장 대조','같은 뜻인지 확인한 두 문장을 얻었다.','의미 변화 검수','쉬워지다 사라진 예외 조건을 복원했다.','읽기 모임 검토','읽는 사람이 실제로 막히는 표현을 찾았다.'],
  ['u','자료',1,'inflate','교육 사진의 실적','“단체 사진이면 수료 증빙이죠?” 실습은 아직 시작 전이다.',
   '참석을 수료로','사진 속 인원만큼 재교육 일정이 생겼다.','수료 조건 검토','직접 끝낸 실습만 남겼다.','결과표 공동 정리','어려웠던 단계까지 기록했다.'],
  // 04 · proof of concept
  ['t','문서',3,'risk','챗봇의 상상 조례','“근거까지 달았어요!” 인용한 조례가 존재하지 않아 팀장이 밤새 찾았다.',
   '답변 그대로 채택','상상 속 근거를 걷어 내느라 두 번째 야근이다.','원문 대조','원문 없는 답변에는 확인 필요 표시가 붙었다.','교차 검수 짝 배정','동료가 출처와 적용 범위를 따로 확인했다.'],
  ['u','일정',2,'inflate','시연은 이미 상용화','“화면이 움직이잖아요.” 모형 한 장이 완료 사업으로 승진할 참이다.',
   '완료로 표시','모형에 장애 대응 당직표가 붙었다.','통과 기준 합의','시험과 운영 사이에 검수 단계가 생겼다.','현장 시험 모집','실제로 사용할 사람에게 모형을 맡겼다.'],
  ['i','운영',1,'pilot','작은 모델 큰 꿈','“긴 문서는 숨이 차요.” 내부 시험 장비가 짧은 분류는 곧잘 해낸다.',
   '분류만 실증','작은 범위에서 정확도와 시간을 기록했다.','업무 적합성 검토','장문 작성 대신 분류 작업을 맡겼다.','성능 측정 지원','지원팀과 처리 한계를 공유했다.'],
  ['u','자료',2,'rush','AI니까 일일 보고','“자동이면 매일 세 번도 되죠?” 검수할 사람은 그대로 한 명이다.',
   '세 번 모두 수락','자동 초안 세 번에 수동 검수 세 번이 따라왔다.','순절감 시간 계산','검수 시간을 빼니 주간 보고가 맞았다.','보고 항목 조율','받는 부서가 필요한 항목 두 개만 남겼다.'],
  ['t','운영',1,'contain','말투 실험의 밤','“공손함 98점 나왔어요.” 정작 문의 답변은 줄을 섰다.',
   '실험 잠시 정지','말투 대회는 휴회하고 본업으로 돌아왔다.','종료 조건 설정','정답과 처리 시간을 먼저 확인하기로 했다.','검수 역할 교대','실험과 답변 책임이 한쪽으로 쏠리지 않았다.'],
  ['i','자료',2,'risk','시험 결과도 자료다','“결과 파일은 어디에 두죠?” 시험 기록의 관리 담당이 비었다.',
   '관리 검토 미루기','출처 모를 시험 결과가 정리 목록에 쌓였다.','보관 항목 최소화','재현에 필요한 항목만 남겼다.','기록 담당 지정','누가 무엇을 관리할지 정해졌다.'],

  // 05 · data
  ['i','자료',3,'risk','마스킹의 빈틈','“이름은 지웠어요.” 다른 항목을 합치면 사례의 주인을 짐작할 수 있다.',
   '이름만 보고 통과','식별 위험을 놓쳐 표본 전부를 재검토한다.','최소 항목 재설계','불필요한 조합을 빼고 시험 목적을 지켰다.','가상 자료 교체','담당자가 합성 사례로 같은 조건을 만들었다.'],
  ['t','문서',2,'contain','검색 증강의 시간 여행','“RAG가 옛 서식을 찾아냈어요.” 최신 문서는 검색 순위 9등이다.',
   '구판 답변 보류','틀린 안내를 막았다. 정리는 다음 순서다.','문서 버전 확인','적용 기간이 맞는 근거만 인용된다.','자료 주인과 정비','구판과 현행본에 서로 다른 표지를 붙였다.'],
  ['u','자료',2,'inflate','학습량 자랑 대회','“문서가 몇 만 장이죠?” 같은 안내문이 열두 번 복사돼 있다.',
   '사본까지 합산','숫자는 열두 배, 새 지식은 영이다.','중복 제외 집계','실제 적용 가능한 자료 수를 확인했다.','품질 표본 점검','중복과 오류를 따로 집계했다.'],
  ['t','자료',1,'pilot','빈칸을 발명하는 AI','“모르는 값도 채워요.” 비어 있는 모의 설문에 사연이 생겼다.',
   '빈칸 보존 시험','빈칸을 그대로 두는지 예제로 확인했다.','누락 처리 검토','알 수 없음과 숫자 영을 구분했다.','표본 이중 대조','다른 눈이 추측한 값을 찾아냈다.'],
  ['i','문서',2,'risk','출처 없는 그림 한 장','“멋지죠?” 자료집 삽화의 사용 조건은 아무도 모른다.',
   '권리 확인 생략','삽화 한 장 때문에 책 전체가 재편집 대기다.','사용 범위 확인','확인된 자료로 바꿔 출처를 적었다.','자체 도식 요청','현장 팀이 직접 만든 설명도를 붙였다.'],
  ['u','운영',1,'rush','자료 청소는 퇴근 후','“낮에는 본업 하시고요.” 정제 작업이 저녁 달력으로 날아왔다.',
   '야간 정리 수락','데이터는 반듯해지고 어깨는 굽었다.','정제 시간 산정','정제도 업무라는 사실이 계획표에 들어갔다.','정리 구간 분담','정리 담당을 정하고 중복 작업을 줄였다.'],

  // 06 · validation
  ['u','자료',3,'inflate','정답률 백 점의 비밀','“틀린 건 예외죠?” 예외를 뺐더니 시험 문제가 하나 남았다.',
   '성공 사례만 보고','백 점짜리 보고서가 현장 첫 질문에 무너졌다.','실패 포함 재평가','틀리는 질문을 알아내 사람에게 연결했다.','독립 검수 의뢰','처음 보는 질문으로 다시 점수를 냈다.'],
  ['i','운영',2,'contain','검수 날 멈춘 화면','“지금만 고장인가요?” 계약 검수 시연에서 대기 원만 돈다.',
   '판정 잠시 보류','완료 도장을 멈추고 장애 시간을 남겼다.','복구 조건 확인','다시 시험해야 할 항목이 명확해졌다.','장애 재시험 요청','지원팀이 같은 조건에서 결과를 대조했다.'],
  ['t','문서',2,'risk','요약에서 빠진 단 한 글자','“가능하대요.” 원문에는 ‘불가능’이라고 적혀 있다.',
   '요약만 결재','한 글자 차이로 정정 안내가 두 장이다.','부정 표현 검수','원문의 금지와 예외가 답변으로 돌아왔다.','중요 문구 이중 확인','동료가 빠진 조건까지 찾아냈다.'],
  ['t','일정',1,'pilot','회의 요약의 주인 찾기','“담당이 전부 팀장이래요.” 회의 요약이 혼자 조직 개편을 했다.',
   '결정란만 대조','담당과 기한이 맞는지 참석자가 확인했다.','발언과 결정 구분','아이디어가 업무 지시로 변하는 사고를 막았다.','참석자 회람','각자 맡은 일이 맞는지 서명했다.'],
  ['u','일정',2,'rush','오류 수정도 자동으로','“고치는 AI를 하나 더 붙이죠.” 두 번째 답도 누군가 읽어야 한다.',
   '이중 자동화 강행','서로 다른 답 두 개가 나란히 검수를 기다린다.','재작업 원인 분석','자주 틀리는 업무를 적용 범위에서 뺐다.','예외 담당 배치','판단이 어려운 건 담당자가 받아 처리했다.'],
  ['i','자료',1,'contain','검증용 문제의 재방송','“어디서 본 문항인데요?” 연습 문제와 시험지가 똑같다.',
   '점수 공개 보류','재시험 사유를 적고 점수 발표를 늦췄다.','새 표본 검증','처음 보는 문항에서 실제 한계가 드러났다.','현장 문항 모집','실무자가 새 시험 사례를 보탰다.'],
  // 07 · pilot
  ['t','일정',2,'rush','휴가자의 디지털 분신','“휴가 중에도 AI가 대신하죠?” 어려운 상담만 휴대폰으로 돌아온다.',
   '상시 대기 수락','분신은 정시 퇴근하고 본체만 남았다.','대행 범위 확정','휴가자 대신 당번에게 예외 문의를 넘겼다.','교대조 지원 요청','긴급 연락을 번갈아 맡아 휴가를 지켰다.'],
  ['i','운영',2,'contain','시범 창구의 무한 대기','“잠시만요가 세 번째예요.” 챗봇 연결이 느려 대기표가 길어진다.',
   '사람 창구 전환','기다림을 멈췄다. 장애 원인은 더 살펴야 한다.','전환 시점 검토','대기 한도를 넘으면 상담으로 연결된다.','예비 상담 지원','한시적으로 추가 창구가 열렸다.'],
  ['u','문서',2,'inflate','상담 종료는 해결인가','“닫힌 대화 수면 되죠?” 답을 못 듣고 나간 사람도 성공에 들어갔다.',
   '종료 전부 성공','그래프는 웃는데 재문의가 늘었다.','해결 기준 재정의','미해결과 재접수를 따로 확인했다.','재문의 조사','상담 담당자가 반복되는 실패를 모았다.'],
  ['t','자료',3,'risk','다른 사람의 답변','“이건 제 질문이 아닌데요.” 시험 창에 다른 모의 사례의 흔적이 보인다.',
   '분리 점검 연기','섞인 기록이 지적 사항으로 남았다.','처리 중단·경계 확인','영향 범위를 확인한 뒤 별도 시험으로 돌렸다.','점검 지원 요청','지원팀이 분리 여부를 재검증했다.'],
  ['u','운영',1,'pilot','빠른 길은 안내부터','“전화가 줄었나요?” 가장 잦은 건 주차장 위치 질문이다.',
   '공개 안내만 시험','공개 안내 한 건의 응답 시간을 확인했다.','최신 위치 확인','임시 출입구가 닫힌 날까지 반영했다.','안내 담당 대조','현장 표지판과 답변이 일치한다.'],
  ['i','문서',2,'contain','읽어 주지 못하는 답','“화면을 읽으면 표가 엉켜요.” 안내가 예쁘지만 들리지 않는다.',
   '텍스트 대체 제공','내용을 바로 읽을 수 있게 했다. 표 수정은 남았다.','접근성 함께 검수','읽는 순서를 바꾸니 뜻이 통했다.','대체 채널 지원','같은 내용을 다른 방식으로도 받을 수 있다.'],

  // 08 · fictional inspection
  ['u','문서',3,'risk','국가 보안점검단 등장','“시범 운영 승인 기록을 볼까요?” 점검단보다 먼저 팀장의 식은땀이 도착했다.',
   '근거 없이 완료 표시','빈 증빙 칸이 지적됐다. 내부 검토 안건이 늘었다.','승인 이력 대조','확인된 범위와 미완료 조치를 나눠 제출했다.','보안 담당 합동 확인','서로 다른 기록을 맞춰 빠진 근거를 찾았다.'],
  ['i','자료',2,'risk','로그가 소설 한 권','“오류 한 줄 찾으려는데 대화가 통째로요.” 기록이 필요 이상으로 길다.',
   '과다 기록 방치','불필요한 기록이 시정 목록에 남았다.','항목·보관 범위 점검','필요한 오류 정보와 관리 책임을 구분했다.','관리 담당 정비','담당자가 기록 범위와 접근 권한을 검토했다.'],
  ['t','운영',2,'contain','비상 알림의 오답','“모의 훈련이 실제 안내처럼 보여요!” 긴급 안내 초안에 훈련 표시가 없다.',
   '자동 안내 보류','검증되지 않은 안내를 멈추고 담당자에게 연결했다.','발송 책임 재확인','훈련과 실제 안내의 승인 주체를 분리했다.','대응반 검수','대응반과 문구를 다시 맞췄다.'],
  ['u','일정',2,'rush','점검도 하고 시연도','“같은 날 둘 다 되죠?” 시연장과 점검실은 건물 양 끝이다.',
   '동시 진행 수락','다리보다 일정이 먼저 꼬였다.','점검 우선순위 합의','시연을 옮겨 점검 시간을 확보했다.','시연 역할 교대','점검 기록 담당이 자리를 지켰다.'],
  ['t','문서',1,'pilot','지적사항 번역기','“도대체 뭘 고치라는 거죠?” 한 문장 안에 명사가 열다섯 개다.',
   '모의 문구 구조화','할 일과 담당을 나눈 뒤 원문과 대조했다.','조치 항목 확인','권고와 필수 조치를 구분했다.','담당자 회의','각자 할 일을 다시 읽어 확인했다.'],
  ['i','운영',2,'risk','시험 종료 후 남은 권한','“체험 행사는 끝났는데요.” 임시 권한의 종료 확인이 없다.',
   '재점검 생략','정리되지 않은 권한이 다음 점검으로 넘어갔다.','부여·종료 기록 대조','기간이 끝난 항목을 찾아 조치 요청했다.','관리자 확인 요청','관리 담당이 종료 결과를 회신했다.'],

  // 09 · education
  ['t','문서',2,'rush','본업 대신 봇 작명','“이름 후보를 마흔 개 뽑았어요.” 미처리 문서는 마흔한 건이다.',
   '작명 시연 추가','이름은 정해졌다. 본업은 여전히 이름 없는 대기열이다.','실험 목표 공동 설정','한 건을 끝내고 하나를 시험하는 약속이 생겼다.','동료 실습 짝 배정','실습 결과가 실제 문서 검토표로 남았다.'],
  ['u','자료',2,'inflate','만족도는 별 다섯','“응답 한 명도 백 퍼센트죠?” 한 명은 강사 본인이다.',
   '비율만 발표','백 퍼센트 밑에 응답자 한 명이 숨어 있다.','표본과 한계 기재','점수보다 개선할 내용이 먼저 보인다.','현장 의견 수합','수강하지 못한 사람의 사정도 들었다.'],
  ['i','운영',1,'pilot','교육장 좌석 돌려막기','“실습용 기기는 다섯 대예요.” 신청자는 스무 명이다.',
   '짝 실습 한 회','가상 예제로 검수와 작성 역할을 바꿔 봤다.','분반 시간 확인','각자 손으로 시험할 시간이 생겼다.','예비 장비 지원','다른 교육장의 빈 시간을 빌렸다.'],
  ['t','자료',2,'risk','교육 예제의 실명란','“예시는 사실적이어야죠?” 교육 자료에 불필요한 식별 항목이 남았다.',
   '확인 없이 배포 추진','자료 회수와 재검토 일정이 붙었다.','불필요 항목 제거','가상 사례로도 충분히 설명됐다.','교육 자료 검수','동료가 본문 밖의 불필요한 항목도 찾았다.'],
  ['u','일정',1,'contain','전 직원 자격증 원정','“다음 주까지 전원 응시요.” 창구를 지킬 사람이 없다.',
   '시범반 우선','창구를 지켰다. 나머지 일정은 다시 잡아야 한다.','직무별 교육 조율','필요한 기능부터 배우는 계획이 됐다.','부서 간 교대','수강일과 당번이 겹치지 않는다.'],
  ['i','문서',2,'rush','매뉴얼에도 매뉴얼','“새 기능이 또 나왔습니다.” 한 달 전 교재가 구판이 됐다.',
   '밤새 전면 재작성','다 쓰고 보니 새 버전 알림이 또 떴다.','변경분만 검토','달라진 부분만 한 장으로 정리했다.','담당별 교재 분담','모듈마다 갱신할 사람이 생겼다.'],
  // 10 · costs and outcomes
  ['u','자료',3,'inflate','자동화율 120퍼센트','“한 번 더 돌렸으니 두 건이죠?” 실패 재시도가 성과가 되려 한다.',
   '재시도도 합산','같은 일이 늘어날수록 성과가 오르는 기묘한 표가 됐다.','완료 건 기준 검산','재시도와 사람이 고친 시간을 제외해 순효과를 냈다.','현장 실적 대조','업무가 끝난 건만 담당자가 확인했다.'],
  ['i','운영',2,'contain','토큰이 먹은 예산','“간단히 답해 달랬더니 책을 썼어요.” 예상 비용 표에 빨간불이 켜졌다.',
   '사용량 임시 제한','지출 속도를 늦췄다. 장기 비용 계산은 남았다.','건당 총비용 산정','답변 길이와 재작업까지 예산에 들어갔다.','이용량 분석 요청','반복 호출이 많은 업무부터 조정했다.'],
  ['t','일정',2,'rush','절감 시간 수거반','“한 시간 아꼈으니 업무 두 개 더요.” 사라진 건 점심뿐이다.',
   '추가 업무 수락','한 시간 저축하고 세 시간 빌렸다.','추가 업무 한도 합의','검수와 휴식이 반영된 시간표를 만들었다.','교대 여력 조사','바쁠 때만 지원할 자리를 마련했다.'],
  ['i','문서',2,'risk','유지보수 계약의 공백','“답변 오류도 저희 소관인가요?” 계약서에 사고 책임을 맡은 주어가 없다.',
   '검토 없이 연장 추진','책임 범위가 다음 분쟁거리로 남았다.','검수·책임 범위 확인','운영과 검수 역할이 문장으로 분리됐다.','조달 담당 검토','지원 항목과 추가 비용을 나눴다.'],
  ['t','자료',1,'pilot','한 장짜리 효과 검증','“진짜 몇 분 아꼈죠?” 똑같은 모의 신청서가 두 장 있다.',
   '전후 시간 비교','검수까지 포함한 시간을 처음으로 쟀다.','동일 조건 재측정','난도가 달라 생긴 차이를 걷어 냈다.','짝 비교 실습','사람마다 달랐던 시간을 모아 범위로 표시했다.'],
  ['u','운영',1,'inflate','내년도 예산 풍선','“올해 이용자 열 배면 내년 예산도 열 배죠?” 근거 칸은 공란이다.',
   '희망치를 확정치로','풍선만 커지고 근거는 바닥에 남았다.','수요 범위 산정','최소 운영비와 추가 선택지를 나눴다.','부서 수요 조사','실제 도입 의사가 있는 팀을 확인했다.'],

  // 11 · accountability
  ['u','문서',3,'risk','감사 앞의 빈 서명란','“최종 판단은 누가 했죠?” 봇의 답변만 있고 사람의 확인 기록이 없다.',
   '기록 공백 무시','책임 공백이 지적돼 내부 검토를 받게 됐다.','사실과 누락 기록','빈 부분을 숨기지 않고 재검수 대상을 정했다.','감사 대응 협업','기록 담당과 영향받은 건을 대조했다.'],
  ['t','자료',2,'inflate','의회 자료의 마술','“검수 인건비는 빼고 쓰래요.” 한 페이지의 절감액과 다음 페이지의 야근이 다르다.',
   '비용 빼고 제출 추진','두 표의 차이를 다시 설명할 일이 생겼다.','순효과 재산정','야근과 사용료를 빼고 남은 효과를 적었다.','근무 기록 대조','실제 추가 업무를 함께 설명했다.'],
  ['i','운영',2,'contain','업데이트 뒤 달라진 답','“어제 맞던 질문인데요.” 새 버전이 같은 질문에 다른 안내를 한다.',
   '적용 확대 보류','시범 범위를 묶어 잘못된 안내를 막았다.','회귀 시험','버전이 바뀌며 달라진 항목을 골라냈다.','유지보수 지원','담당자가 변경 내역과 영향 범위를 알려 왔다.'],
  ['t','문서',1,'pilot','공개 설명서 한 장','“AI가 다 결정한 건가요?” 이용자는 사람에게 물을 방법을 찾는다.',
   '사람 연결 시험','담당자에게 연결되는지 공개 예제로 확인했다.','책임 안내 검수','누가 최종 확인하는지 첫 줄에 적었다.','상담 문구 점검','현장 직원과 같은 설명을 쓰게 됐다.'],
  ['i','자료',3,'risk','증빙 묶음의 과잉 수집','“다 넣으면 빠질 일 없죠?” 소명에 필요 없는 원문까지 묶였다.',
   '범위 검토 생략','과도한 자료 요구가 시정 과제로 돌아왔다.','필수 증빙 선별','확인 목적에 필요한 내용만 남겼다.','자료 담당 검수','담당자가 제출 범위를 다시 확인했다.'],
  ['u','일정',2,'rush','연말 시연 투어','“한 번 만든 걸 열 번 보여 주면 되죠.” 이동 시간은 계산 밖이다.',
   '전 일정 수락','한 번 만든 자료에 출장 열 번이 붙었다.','우선 대상 협의','실제 도입을 검토하는 팀부터 만났다.','공동 설명회','한 자리에서 여러 팀의 질문을 받았다.'],

  // 12 · annual review
  ['u','자료',3,'inflate','실적의 마지막 한 칸','“목표까지 딱 한 건인데요.” 미완료 과제가 성과표 앞에서 서성인다.',
   '미완료도 완료 처리','빈칸을 채웠더니 증빙 요청이 따라왔다.','완료 근거 대조','끝낸 일과 내년 과제를 솔직하게 나눴다.','현장 확인서 대조','사용 팀이 확인한 결과만 성과표에 남겼다.'],
  ['t','일정',2,'rush','야근은 누구의 성과','“검수한 사람 이름은 어디에 들어가요?” 발표 자료에 도구 이름만 반짝인다.',
   '추가 시연 몰아주기','도구는 박수를 받고 팀은 막차를 찾는다.','기여와 회복 시간 기록','숨은 검수와 교육이 팀의 성과가 됐다.','기여도 공동 회고','동료가 서로의 보이지 않던 일을 찾았다.'],
  ['i','운영',2,'contain','새해 첫날의 빈 당직표','“유지보수가 올해까지예요.” 내년 문의를 받을 자리만 비었다.',
   '미지원 기능 보류','무인 운영을 피하고 재개 조건을 남겼다.','인계·종료 조건 점검','지원이 끝나도 안내가 끊기지 않을 계획을 만들었다.','인계 지원 요청','다음 담당이 시험 사례까지 넘겨받았다.'],
  ['t','문서',3,'risk','고과 초안의 허구 공적','“AI가 제가 안 한 사업까지 칭찬해요.” 초안이 장편소설이다.',
   '사실 확인 생략','가공의 공적이 소명 과제로 바뀌었다.','공적별 근거 확인','증빙 없는 문장을 걷어 내니 한 페이지가 남았다.','동료 사실 대조','각자 맡은 범위를 서로 확인했다.'],
  ['i','자료',1,'pilot','검증 성과 보관함','“내년에 같은 시험 또 하나요?” 모의 질문과 정답이 흩어졌다.',
   '검증 묶음 재실행','정답과 버전이 맞는 예시를 다시 돌렸다.','이력 정리','무엇을 언제 검증했는지 남겼다.','인계 실습','새 담당도 같은 시험을 마쳤다.'],
  ['u','문서',2,'inflate','내년도 공약 자동 생성','“내년엔 전부 AI로 되겠죠?” 검증하지 않은 약속이 결재 직전이다.',
   '전면 자동화 확약','내년 업무가 벌써 올해의 부채로 잡혔다.','검증 가능한 목표 합의','실증한 업무에서 한 단계만 넓히기로 했다.','다음 단계 공동 설계','현장과 지원팀이 함께 책임 범위를 적었다.']
].map(([origin,team,level,type,title,detail,quick,q,review,r,delegate,d]) => ({
  source: {u:'upstream',t:'team',i:'infrastructure'}[origin], team, level, type, title, detail,
  actions: [quick,review,delegate], outcomes: [q,r,d]
}));

const STAFF = [
  { id: 'clip', name: '클립', x: 5, y: 5, style: 'mint', team: '문서' },
  { id: 'dot', name: '도트', x: 18, y: 5, style: 'blue', team: '자료' },
  { id: 'bean', name: '콩알', x: 5, y: 10, style: 'amber', team: '운영' },
  { id: 'bell', name: '방울', x: 18, y: 10, style: 'pink', team: '일정' }
];
const SPOTS = [
  [8, 8], [14, 8], [11, 5], [3, 5], [20, 5], [11, 10],
  [3, 10], [20, 10], [7, 2], [16, 2], [7, 13], [16, 13],
  [2, 7], [21, 8], [8, 6], [15, 9]
];

function office() {
  const blocked = [];
  for (const top of [3, 11]) {
    for (const left of [3, 10, 17]) {
      for (let x = left; x < left + 4; x++) blocked.push([x, top], [x, top + 1]);
    }
  }
  for (const x of [6, 7, 16, 17]) blocked.push([x, 7], [x, 8]);
  return { width: 24, height: 16, blocked };
}

// A month's deck is drawn before play. Fixing a problem never rerolls the next one.
function plan(seed, day, rules) {
  let word = seed ^ Math.imul(day, 0x9e3779b9);
  function draw(n) {
    word = (word + 0x6d2b79f5) | 0;
    let t = Math.imul(word ^ (word >>> 15), word | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor(((t ^ (t >>> 14)) >>> 0) / 4294967296 * n);
  }
  const extras = [3,4,5];
  const slots = [0,1,2];
  while (extras.length) slots.push(extras.splice(draw(extras.length),1)[0]);
  if (draw(2)) [slots[0], slots[1]] = [slots[1], slots[0]];
  return rules.times.map((seconds, i) => {
    const key = (day - 1) * 6 + slots[i];
    return { key, spot: i < 2 ? i : draw(SPOTS.length), severity: CASES[key].level, at: seconds * 1000 };
  });
}

// Deltas are clipped to today's structural limits before the UI quotes a price.
// Left to right: immediate priority, documented review, assisted action.
const EFFECTS = {
  upstream:       [[-5, 0], [-20, 0], [ 3, -3]],
  infrastructure: [[ 0,-8], [  0, 8], [ 0, 18]],
  team:           [[ 6, 0], [ -3, 0], [ 0, -3]]
};
const METER_NAMES = {
  stress: '스트레스', trust: '신뢰', budget: '예산', backlog: '밀린 일',
  upstreamPressure: '압박', infrastructure: '여력'
};
const AXES = ['performance','integrity','teamGrowth','serviceQuality','wellbeing'];
const AXIS_NAMES = ['실적','안전·윤리','팀 성장','서비스','지속가능성'];
const clamp = n => Math.min(100, Math.max(0, Math.round(n))) || 0;
function add(base, changes) {
  const next = { ...base };
  for (const [k,v] of Object.entries(changes)) next[k] = clamp(next[k] + v);
  return next;
}

// Each case contributes once, including missed work. A late burst cannot erase the year.
function credit(s, points) {
  s.totals = s.totals.map((sum,i) => sum + points[i]);
}
function evaluate(s, final = false) {
  const a = s.ax;
  const count = s.stats.resolved + s.stats.failed;
  const v = s.totals.map(n => count ? n / count : 65);
  const proven = count ? 100 * a.verifiedWins / count : 65;
  v[0] = v[0] * .75 + proven * .25 - a.automationDebt * .10;
  v[1] -= a.securityRisk * .18 + a.discipline * 5;
  v[2] -= Math.max(0, a.overtime - 40) * .2;
  v[3] = v[3] * .8 + a.quality * .2 - s.meters.backlog * .10;
  v[4] -= a.overtime * .23 + Math.max(0, s.meters.stress - 60) * .25;
  const values = v.map(clamp);
  const score = Math.round(values.reduce((x,y) => x+y, 0) / 5);
  const low = Math.min(...values);
  const weakest = AXIS_NAMES[values.indexOf(low)];
  const issue = a.discipline >= 2 ? '인사위 회부로 A 이상 제한'
    : a.securityRisk > 45 ? '보안 위험을 45 이하로 낮추세요.'
    : a.automationDebt > 45 ? '검수로 자동화 부채를 45 이하로 줄이세요.'
    : a.quality < 65 ? '검증 품질 65 이상이 필요합니다.'
    : a.verifiedWins < 18 ? '검증 성과 ' + (18-a.verifiedWins) + '건 더 필요'
    : a.adoption < 55 ? '검증된 도입을 55 이상으로 넓히세요.'
    : low < 65 ? weakest + ' 65 이상이 필요합니다.'
    : score < 80 ? weakest + ' 보완으로 평균 80점을 노리세요.' : '';
  const excellent = !issue && score >= 90 && low >= 80 && a.verifiedWins >= 24 &&
    a.adoption >= 70 && a.quality >= 80 && a.securityRisk <= 25 && a.automationDebt <= 25 && !a.discipline;
  const grade = a.discipline === 3 ? 'D' : excellent ? 'S' : !issue ? 'A' :
    score >= 70 ? 'B' : score >= 60 ? 'C' : 'D';
  const notes = [issue || (excellent ? '검증 성과와 팀의 지속가능성이 모두 우수합니다.' :
    'A 기준 충족 · 보완할 항목은 ' + weakest), '검증 ' + a.verifiedWins + '건 · ' + LABELS[a.discipline]];
  s.annualReview = { ...Object.fromEntries(AXES.map((k,i) => [k,values[i]])), grade, score, notes, final };
  s.disciplineLabel = LABELS[a.discipline];
}

// Profiles: AX changes in order of adoption, quality, risk, overtime, debt, wins,
// followed by performance, integrity, growth, service, wellbeing and a UI hint.
const IMPACT = {
  risk:     [[3,-6,24,5,9,0], [30,0,20,15,35], '검증 생략 · 보안 지적 위험'],
  inflate:  [[4,-5,17,4,12,0], [0,5,20,30,40], '과장 실적 · 증빙 결함'],
  rush:     [[2,-2,3,12,9,0], [53,62,15,54,0], '일감 전가 · 야근 급증'],
  contain:  [[0,0,-5,-2,1,0], [60,96,72,86,92], '피해 억제 · 도입 보류'],
  pilot:    [[3,1,-1,-2,-1,1], [95,88,78,97,92], '한정 실증 · 검증 +1'],
  review:   [[1,2,-5,2,-4,1], [90,100,90,96,80], '근거 확보 · 검증 +1'],
  trained:  [[2,1,-2,-4,-2,1], [96,93,100,94,98], '숙련 협업 · 검증 +1'],
  pending:  [[0,0,2,5,6,0], [45,68,75,66,52], '최종 확인 대기 · 검증 0건'],
  assist:   [[1,0,-1,-1,1,0], [77,78,83,80,80], '지원 확보 · 먼저 검토하면 숙련'],
  overwork: [[1,1,-3,9,2,1], [76,94,56,76,30], '검토 독점 · 야근 누적'],
  overload: [[1,-2,4,7,6,0], [60,60,22,62,35], '연속 분담 · 팀 과부하']
};
const AX_KEYS = ['adoption','quality','securityRisk','overtime','automationDebt','verifiedWins'];
const IDS = ['triage','review','delegate'];
function describe(s, key, severity) {
  const e = CASES[key], source = e.source;
  const trained = s.trained.includes(e.team);
  const constrained = s.meters.infrastructure <= 35;
  const premium = Number(constrained);
  return IDS.map((id,index) => {
    const repeated = s.lastAction === id && s.streak >= 2;
    const sensitive = e.type === 'risk' || e.type === 'inflate';
    const profile = index === 0 ? e.type : index === 1 ? (repeated ? 'overwork' : 'review')
      : repeated ? 'overload' : sensitive ? 'pending' : trained ? 'trained' : 'assist';
    const shortcut = ['risk','inflate','rush'].includes(profile);
    const [ax, , hint] = IMPACT[profile];
    const axChanges = { discipline: 0 };
    AX_KEYS.forEach((k,i) => { axChanges[k] = clamp(s.ax[k] + ax[i]) - s.ax[k]; });
    // Four monthly slots in normal mode, so reviewed pilots roll out in larger steps.
    if (index === 1 && s.difficulty === 'normal') axChanges.adoption = Math.min(2,100-s.ax.adoption);
    const [pressure,help] = EFFECTS[source][index];
    const m = s.meters;
    const [seconds,stress,trust,budget,backlog] = [
      [1, severity, shortcut ? -4 : 0, 0, shortcut ? 6 : profile === 'pilot' ? 0 : 4],
      [3 + severity + premium, 3 + severity + (repeated ? 4 : 0), 3, 0, -7],
      [trained ? 2 : 3, -4, repeated ? -3 : 0, -((trained ? 4 : 8) + severity + premium * 2),
        repeated ? 6 : trained ? -2 : 3]
    ][index];
    const changes = { stress, trust, budget, backlog,
      upstreamPressure: Math.max(s.limits.pressureFloor, clamp(m.upstreamPressure+pressure))-m.upstreamPressure,
      infrastructure: Math.min(s.limits.infrastructureCap, clamp(m.infrastructure+help))-m.infrastructure };
    const labels = [shortcut ? '무리수' : profile === 'pilot' ? '실증' : '보류', '검토',
      source === 'infrastructure' ? '지원' : '분담'];
    const parts = [seconds+'초'];
    for (const [k, value] of Object.entries(changes)) {
      if (value) parts.push(METER_NAMES[k] + (value > 0 ? '+' : '') + value);
    }
    const reviewHint = hint + (index === 1 && !trained ? ' · '+e.team+' 교육' : '');
    const tail = profile === 'pending' ? ' 최종 확인은 팀장 몫.' :
      profile === 'overload' ? ' 팀에 일이 몰렸다.' : profile === 'overwork' ? ' 검수하다 막차를 놓쳤다.' : '';
    return { id, label: labels[index]+' · '+e.actions[index], description: parts.join(' · '),
      costMs: seconds*1000, changes, axChanges, profile, shortcut, reviewHint, outcome: e.outcomes[index]+tail };
  });
}

function refresh(s) {
  s.incidents = s.incidents.map(i => ({ ...i, choices: describe(s, i.key, i.severity) }));
}

function log(s, text) {
  s.log = [...s.log.slice(-23), { text, time: s.elapsed }];
}

function checkLoss(s) {
  const m = s.meters;
  const reason = m.stress >= 100 ? '스트레스 한계! 오늘은 팀장도 충전이 필요해요.'
    : m.trust <= 0 ? '신뢰 소진! 정정 안내부터 다시 맞춰 봐요.'
    : m.budget <= 0 ? '예산 소진! 분담 전에 함께 검토해 봐요.'
    : m.backlog >= 100 ? '일감이 천장까지! 검토로 밀린 일을 줄여 봐요.' : '';
  if (reason) {
    s.phase = 'lost';
    s.endReason = reason;
    log(s, reason);
  }
}

function arrive(s, { key, severity, spot }) {
  const e = CASES[key];
  const source = e.source;
  const rushed = s.meters.upstreamPressure >= 65;
  const windowMs = RULES[s.difficulty].window * 1000 - (severity - 1) * 3000
    - (s.season - 1) * 500 - (rushed ? 3000 : 0);
  const remainingMs = Math.min(windowMs, SHIFT - s.elapsed);
  // Avoid overlap even when two desks request help at once.
  const [x, y] = [...SPOTS.slice(spot), ...SPOTS.slice(0, spot)].find(
    ([x, y]) => !s.incidents.some(i => i.x === x && i.y === y)
  );
  const person = STAFF.find(p => p.team === e.team);
  const speaker = source === 'upstream' ? '결재선' : source === 'infrastructure' ? '지원 창구' : person.name;
  const problem = {
    id: s.day + '-' + (++s.serial), x, y, title: e.title,
    detail: speaker + ' · ' + e.detail, severity, remainingMs, source, team: e.team,
    choices: describe(s, key, severity), key
  };
  s.incidents = [...s.incidents, problem];
  log(s, speaker + ' · ' + e.title);
}

function dispatch(s) {
  while (s.queue.length && s.queue[0].at <= s.elapsed) {
    const first = s.queue[0];
    s.queue = s.queue.slice(1);
    arrive(s, first);
  }
}

function start(s) {
  s.player = { x: 11, y: 8 };
  s.phase = 'playing';
  s.elapsed = s.serial = s.streak = 0;
  s.lastAction = '';
  s.month = s.day;
  s.season = Math.ceil(s.day/3);
  s.stage = STAGES[s.season-1];
  const [title,pressure,support,briefing] = MONTHS[s.day-1];
  s.monthTitle = title;
  s.briefing = briefing;
  s.limits = { pressureFloor: s.season * 10, infrastructureCap: 95 - s.season * 10 };
  s.meters = { ...s.meters,
    upstreamPressure: Math.max(pressure, s.meters.upstreamPressure - 20),
    infrastructure: Math.min(support, s.meters.infrastructure + 14) };
  s.queue = plan(s.seed, s.day, RULES[s.difficulty]);
  s.monthStart = { ...s.stats, violations: s.violations };
  log(s, s.day + '월 · ' + s.monthTitle);
  dispatch(s);
  evaluate(s);
  return s;
}

export function createGame(seed = 1, difficulty = 'hard') {
  if (typeof difficulty !== 'string' || !Object.hasOwn(RULES, difficulty)) difficulty = 'hard';
  const rules = RULES[difficulty];
  return start({
    seed: Number.isFinite(seed) ? seed >>> 0 : 1, difficulty, day: 1,
    meters: { stress: rules.stress, trust: rules.trust, budget: rules.budget, backlog: 0,
      upstreamPressure: 0, infrastructure: 100 },
    ax: { adoption: 0, quality: 52, securityRisk: 12, overtime: 10,
      discipline: 0, verifiedWins: 0, automationDebt: 8 },
    totals: [0,0,0,0,0], violations: 0, endReason: '', monthHistory: [],
    monthDurationMs: SHIFT, shiftMs: SHIFT,
    incidents: [], staff: STAFF.map(p => ({ ...p })), log: [],
    stats: { resolved: 0, failed: 0, delegated: 0 }, map: office(), trained: []
  });
}

export function move(state, dx, dy) {
  if (state.phase !== 'playing' || !Number.isInteger(dx) || !Number.isInteger(dy)
      || Math.abs(dx) + Math.abs(dy) !== 1) return state;
  const x = state.player.x + dx, y = state.player.y + dy;
  const { width, height, blocked } = state.map;
  if (x < 0 || y < 0 || x >= width || y >= height ||
      blocked.some(([a, b]) => a === x && b === y)) return state;
  return { ...state, player: { x, y } };
}

function closeMonth(s) {
  const a = s.ax;
  const fresh = s.violations - s.monthStart.violations;
  // Fictional inspection flags an issue. Only the internal committee can sanction.
  if (fresh && (s.violations >= 2*(a.discipline+1) || a.securityRisk >= 55 + a.discipline*15)) {
    log(s, '국가 보안점검단 · 증빙과 처리 범위 지적');
    a.discipline++;
    log(s, ['','기관 내부 시정 요구','기관 내부 인사위 회부','내부 인사위 징계 결정'][a.discipline]);
  }
  const final = s.day === 12;
  evaluate(s, final);
  const diff = k => s.stats[k] - s.monthStart[k];
  s.monthHistory = [...s.monthHistory, { month:s.day, season:s.season, monthTitle:s.monthTitle,
    resolved:diff('resolved'), failed:diff('failed'), delegated:diff('delegated'),
    meters:{...s.meters}, ax:{...a}, annualReview:s.annualReview }];
  const pass = ['A','S'].includes(s.annualReview.grade);
  s.phase = a.discipline === 3 ? 'lost' : !final ? 'dayEnd' : pass ? 'won' : 'lost';
  if (a.discipline === 3) s.endReason = '내부 인사위의 징계 결정으로 사업 중단';
  else if (final && !pass) s.endReason = '연말 고과 A 미달 · ' + s.annualReview.notes[0];
  log(s, s.endReason || (final ? '연말 평가 확정 · ' : s.day+'월 고과 전망 · ') + s.annualReview.grade);
}

// Process every arrival and expiry in order, including during long reviews.
function elapse(s, dt) {
  const end = Math.min(SHIFT, s.elapsed + dt);
  while (s.elapsed < end && s.phase === 'playing') {
    let next = Math.min(end, s.queue[0]?.at ?? SHIFT);
    for (const i of s.incidents) next = Math.min(next, s.elapsed + i.remainingMs);
    const step = next - s.elapsed;
    s.elapsed = next;
    const active = [];
    let missed = 0;
    for (const i of s.incidents) {
      const left = i.remainingMs - step;
      if (left > 1e-7 && next < SHIFT) active.push({ ...i, remainingMs: left });
      else {
        missed++;
        const n = i.severity;
        s.meters = add(s.meters,{ stress:5+n, trust:-5-2*n, backlog:10+3*n, upstreamPressure:7 });
        s.ax = add(s.ax,{ overtime:7, quality:-3, automationDebt:6 });
        credit(s,[0,55,22,0,22]);
        log(s, '마감 초과 · ' + i.title + ' → 야근 +7');
      }
    }
    s.incidents = active;
    if (missed) {
      s.stats = { ...s.stats, failed: s.stats.failed + missed };
      refresh(s);
      evaluate(s);
      checkLoss(s);
      if (s.phase === 'lost') break;
    }
    dispatch(s);
    if (next === SHIFT) {
      // closeMonth must never modify a snapshot shared with the caller.
      s.ax = { ...s.ax };
      closeMonth(s);
    }
  }
  return s;
}

export function tick(state, dtMs) {
  if (state.phase !== 'playing' || !Number.isFinite(dtMs) || dtMs <= 0) return state;
  return elapse({ ...state }, Math.min(250, dtMs));
}

export function resolve(state, incidentId, choiceId) {
  if (state.phase !== 'playing') return state;
  const event = state.incidents.find(i => i.id === incidentId);
  if (!event || Math.abs(event.x - state.player.x) + Math.abs(event.y - state.player.y) > 1) return state;
  const c = event.choices.find(i => i.id === choiceId);
  if (!c) return state;
  const s = { ...state, stats:{...state.stats}, incidents:state.incidents.filter(i => i !== event) };
  s.streak = s.lastAction === choiceId ? s.streak+1 : 1;
  s.lastAction = choiceId;
  s.stats.resolved++;
  if (choiceId === 'delegate') s.stats.delegated++;
  if (choiceId === 'review' && !s.trained.includes(event.team)) s.trained = [...s.trained,event.team];
  if (c.profile === 'risk' || c.profile === 'inflate') s.violations++;
  s.ax = add(s.ax,c.axChanges);
  s.meters = add(s.meters,c.changes);
  credit(s,IMPACT[c.profile][1]);
  log(s,event.title+' · '+c.outcome);
  refresh(s);
  evaluate(s);
  checkLoss(s);
  return elapse(s,c.costMs);
}

export function advanceDay(state) {
  if (state.phase !== 'dayEnd' || state.day >= 12) return state;
  const s = { ...state, day:state.day+1 };
  const {rest,grant} = RULES[s.difficulty];
  const burden = Math.floor(s.ax.automationDebt/15);
  s.meters = add(s.meters,{ stress:-rest+Math.floor(s.ax.overtime/15), budget:grant, backlog:Math.min(0,burden-5), trust:2 });
  s.ax = add(s.ax,{ overtime:-4+burden });
  return start(s);
}
