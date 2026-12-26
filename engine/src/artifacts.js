// 공공업무 합성 오류 생성기.
// 원본(original)과 제출본(submitted)을 같은 표 모양으로 만들고, 오류 하나를 일부러 심는다.
// 모든 값은 난수로 만든 가짜이며 실제 기관·사람·문서와 관계가 없다.

import { randInt, pick, shuffled, fingerprint } from './rng.js';
import { deepFreeze, josa, round1 } from './util.js';
import { fail } from './errors.js';

const TEAMS = ['가온팀', '나래팀', '다솜팀', '라온팀', '마루팀', '바다팀', '사랑팀', '아람팀'];
const ITEMS = ['안내 책자', '회의용 의자', '이동식 칠판', '프린터 용지', '행사 천막', '음향 장비', '이름표', '보관 상자'];
const won = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const copy = (rows) => rows.map((r) => r.slice());
const total = (rows, col) => rows.reduce((a, r) => a + (typeof r[col] === 'number' ? r[col] : 0), 0);
const check = (label, original, submitted) => ({ label, original: String(original), submitted: String(submitted), same: String(original) === String(submitted) });

// 각 생성기는 { title, columns, original, submitted, checks, flaw, stage }를 돌려준다.
const MAKERS = {
  blankZero(k) {
    const teams = shuffled(TEAMS, k, 't').slice(0, 6);
    const blanks = shuffled([0, 1, 2, 3, 4, 5], k, 'b').slice(0, 2);
    const original = teams.map((t, i) => [t, blanks.includes(i) ? null : randInt(4, 30, k, 'v', i)]);
    const submitted = original.map(([t, v]) => [t, v ?? 0]);
    const filled = original.filter((r) => r[1] !== null).length;
    return {
      title: '부서별 취합표', columns: ['부서', '건수'], original, submitted, stage: 'draft',
      checks: [
        check('합계', total(original, 1), total(submitted, 1)),
        check('제출 부서 수', filled, submitted.length),
        check('평균', round1(total(original, 1) / filled), round1(total(submitted, 1) / submitted.length))
      ],
      flaw: { code: 'BLANK_AS_ZERO', explain: '미제출 2곳이 0건으로 바뀌었습니다. 합계는 같지만 평균이 낮아졌습니다.' }
    };
  },

  sameTotal(k) {
    const teams = shuffled(TEAMS, k, 't').slice(0, 4);
    const items = shuffled(ITEMS, k, 'i').slice(0, 4);
    const amounts = shuffled([12, 18, 24, 31, 45, 52, 67], k, 'a').slice(0, 4).map((x) => x * 10000);
    const original = teams.map((t, i) => [t, items[i], amounts[i]]);
    const submitted = copy(original);
    const [a, b] = shuffled([0, 1, 2, 3], k, 's');
    submitted[a][0] = original[b][0];
    submitted[b][0] = original[a][0];
    return {
      title: '지원 물품 지급표', columns: ['받는 곳', '품목', '금액(원)'], original, submitted, stage: 'approved',
      checks: [
        check('총액', won(total(original, 2)), won(total(submitted, 2))),
        check('줄 수', original.length, submitted.length),
        check('승인본과 다른 칸', 0, 2)
      ],
      flaw: { code: 'SAME_TOTAL_CHANGED_ROWS', explain: '총액은 같지만 받는 곳 두 곳이 서로 바뀌었습니다. 승인받은 내용과 다르므로 재승인이 필요합니다.' }
    };
  },

  filterOmit(k) {
    const types = ['방문', '전화', '온라인'];
    const original = Array.from({ length: 7 }, (_, i) => [`접수-${String(i + 1).padStart(2, '0')}`, i < 3 ? types[i] : pick(types, k, 'ty', i), randInt(3, 25, k, 'v', i)]);
    const shown = pick(types, k, 'f');
    const submitted = original.filter((r) => r[1] === shown);
    return {
      title: '접수 현황표', columns: ['번호', '경로', '건수'], original, submitted, stage: 'draft',
      checks: [check('줄 수', original.length, submitted.length), check('합계', total(original, 2), total(submitted, 2))],
      flaw: { code: 'FILTERED_ROWS_MISSING', explain: `"${shown}" 필터가 걸린 채 복사되어 나머지 ${original.length - submitted.length}줄이 빠졌습니다.` }
    };
  },

  unitError(k) {
    const items = shuffled(ITEMS, k, 'i').slice(0, 4);
    const original = items.map((t, i) => [t, randInt(120, 980, k, 'v', i)]);
    const submitted = original.map(([t, v]) => [t, v * 1000]);
    return {
      title: '집행 현황(단위: 천 원)', columns: ['항목', '금액(천 원)'], original, submitted, stage: 'draft',
      checks: [check('합계(천 원)', won(total(original, 1)), won(total(submitted, 1))), check('항목 수', original.length, submitted.length)],
      flaw: { code: 'UNIT_MISMATCH', explain: '원 단위 숫자를 천 원 칸에 그대로 넣어 금액이 1,000배로 커졌습니다.' }
    };
  },

  sortBreak(k) {
    const teams = shuffled(TEAMS, k, 't').slice(0, 5);
    const ids = shuffled(teams.map((_, i) => `신청-${randInt(10, 18, k, 'id', i) + i * 11}`), k, 'mix');
    const order = [...ids].sort();
    const mixed = order.every((id, i) => id === ids[i]) ? [...ids].reverse() : ids;
    const original = teams.map((t, i) => [mixed[i], t]);
    const sorted = [...mixed].sort();
    const submitted = teams.map((t, i) => [sorted[i], t]);
    const broken = original.filter((r, i) => r[0] !== submitted[i][0]).length;
    return {
      title: '신청 접수 목록', columns: ['신청 번호', '신청 부서'], original, submitted, stage: 'draft',
      checks: [check('줄 수', original.length, submitted.length), check('짝이 맞는 줄', original.length, original.length - broken)],
      flaw: { code: 'PARTIAL_SORT', explain: `번호 열만 정렬되어 ${broken}줄의 짝이 어긋났습니다.` }
    };
  },

  formulaDrag(k) {
    const teams = shuffled(TEAMS, k, 't').slice(0, 6);
    const rows = teams.map((t, i) => [t, randInt(5, 40, k, 'v', i)]);
    const right = total(rows, 1);
    const wrong = total(rows.slice(0, 4), 1);
    return {
      title: '월별 실적표', columns: ['부서', '실적'], stage: 'draft',
      original: [...rows, ['합계', right]], submitted: [...copy(rows), ['합계', wrong]],
      checks: [check('합계 칸', right, wrong), check('직접 더한 값', right, right)],
      flaw: { code: 'RANGE_TOO_SHORT', explain: '합계 수식이 마지막 두 줄을 빼고 계산했습니다.' }
    };
  },

  doubleTotal(k) {
    const teams = shuffled(TEAMS, k, 't').slice(0, 4);
    const rows = teams.map((t, i) => [t, randInt(8, 50, k, 'v', i)]);
    const right = total(rows, 1);
    const wrong = right + randInt(2, 9, k, 'd');
    return {
      title: '완료 보고 자료', columns: ['구분', '건수'], stage: 'draft',
      original: [...rows, ['표 합계', right], ['본문에 적은 합계', right]],
      submitted: [...copy(rows), ['표 합계', right], ['본문에 적은 합계', wrong]],
      checks: [check('표 합계', right, right), check('본문 합계', right, wrong)],
      flaw: { code: 'TEXT_TABLE_MISMATCH', explain: `표의 합계와 본문의 합계가 ${wrong - right}건 다릅니다.` }
    };
  },

  rounding(k) {
    const teams = shuffled(TEAMS, k, 't').slice(0, 3);
    const share = pick([100, 200, 400, 500, 700, 800, 1000], k, 's');
    const each = Math.round(share / 3);
    const sumEach = each * 3;
    return {
      title: '분담금 배분표', columns: ['부서', '분담금(원)'], stage: 'draft',
      original: [...teams.map((t) => [t, each]), ['반올림 차이', share - sumEach], ['합계', share]],
      submitted: [...teams.map((t) => [t, each]), ['반올림 차이', null], ['합계', share]],
      checks: [check('합계', share, share), check('세 부서를 더한 값', sumEach, sumEach), check('차이 사유', '적음', '없음')],
      flaw: { code: 'ROUNDING_NOTE_MISSING', explain: `${share}원을 셋으로 나누어 ${Math.abs(share - sumEach)}원이 남거나 모자랍니다. 사유 한 줄이면 충분합니다.` }
    };
  },

  duplicateRow(k) {
    const base = randInt(100, 700, k, 'id');
    const team = pick(TEAMS, k, 't');
    const item = pick(ITEMS, k, 'i');
    const others = shuffled(TEAMS.filter((t) => t !== team), k, 'o').slice(0, 2);
    const original = [[`온라인-${base}`, team, item], [`온라인-${base + 1}`, others[0], pick(ITEMS, k, 'i2')], [`방문-${base + 40}`, others[1], pick(ITEMS, k, 'i3')]];
    const submitted = [...copy(original), [`방문-${base + 41}`, team, item]];
    return {
      title: '신청 처리 목록', columns: ['접수 번호', '신청 부서', '내용'], original, submitted, stage: 'draft',
      checks: [check('접수 건수', original.length, submitted.length), check('실제 신청 수', original.length, original.length)],
      flaw: { code: 'DUPLICATE_REQUEST', explain: `${team}의 같은 신청이 온라인과 방문으로 두 번 접수됐습니다.` }
    };
  },

  dateShift(k) {
    const days = ['월요일', '화요일', '수요일', '목요일', '금요일'];
    const day = randInt(1, 28, k, 'd');
    const w = randInt(0, 4, k, 'w');
    const wrong = days[(w + randInt(1, 4, k, 'x')) % 5];
    const month = randInt(1, 12, k, 'm');
    const place = pick(['2층 회의실', '1층 강당', '별관 교육실'], k, 'p');
    return {
      title: '행사 안내문', columns: ['항목', '내용'], stage: 'draft',
      original: [['날짜', `${month}월 ${day}일`], ['요일', days[w]], ['장소', place]],
      submitted: [['날짜', `${month}월 ${day}일`], ['요일', wrong], ['장소', place]],
      checks: [check('날짜', `${month}월 ${day}일`, `${month}월 ${day}일`), check('요일', days[w], wrong)],
      flaw: { code: 'DATE_WEEKDAY_MISMATCH', explain: '날짜만 바꾸고 요일은 지난 안내문 그대로 두었습니다.' }
    };
  },

  versionMix(k) {
    const v = randInt(2, 5, k, 'v');
    const due = randInt(5, 14, k, 'd');
    const later = due + randInt(3, 9, k, 'e');
    const copies = randInt(1, 3, k, 'c');
    return {
      title: '회신 기준 문서', columns: ['항목', '내용'], stage: 'draft',
      original: [['문서 판', `제${v}판`], ['제출 기한', `${later}일`], ['제출 부수', `${copies + 1}부`]],
      submitted: [['문서 판', `제${v - 1}판`], ['제출 기한', `${due}일`], ['제출 부수', `${copies}부`]],
      checks: [check('문서 판', `제${v}판`, `제${v - 1}판`), check('제출 기한', `${later}일`, `${due}일`)],
      flaw: { code: 'OUTDATED_VERSION', explain: `제${v}판이 나왔는데 제${v - 1}판을 기준으로 회신했습니다.` }
    };
  },

  oldForm(k) {
    const team = pick(TEAMS, k, 't');
    const n = randInt(2, 9, k, 'n');
    return {
      title: '신청 양식', columns: ['칸', '적은 내용'], stage: 'draft',
      original: [['신청 부서', team], ['신청 수량', n], ['사용 목적', '교육 운영'], ['중복 신청 확인', '확인함']],
      submitted: [['신청 부서', team], ['신청 수량', n], ['사용 목적', '교육 운영']],
      checks: [check('양식 칸 수', 4, 3), check('신청 수량', n, n)],
      flaw: { code: 'OLD_FORM', explain: '새 양식에 추가된 "중복 신청 확인" 칸이 없습니다.' }
    };
  },

  approvedEdit(k) {
    const amount = randInt(121, 989, k, 'a') * 1000 + randInt(1, 9, k, 'b') * 100;
    const rounded = Math.round(amount / 10000) * 10000;
    const item = pick(ITEMS, k, 'i');
    return {
      title: '승인 뒤 수정된 문서', columns: ['항목', '내용'], stage: 'approved',
      original: [['품목', item], ['금액(원)', amount], ['설명', '행사 운영에 필요함']],
      submitted: [['품목', item], ['금액(원)', rounded], ['설명', '행사 운영에 필요합니다']],
      checks: [check('금액(원)', won(amount), won(rounded)), check('승인본과 같은가', '같음', '다름')],
      flaw: { code: 'EDITED_AFTER_APPROVAL', explain: '문장을 고치면서 금액까지 반올림했습니다. 승인본과 달라졌으므로 재승인이 필요합니다.' }
    };
  },

  unapproved(k) {
    const item = pick(ITEMS, k, 'i');
    const n = randInt(5, 60, k, 'n');
    const n2 = n + randInt(1, 6, k, 'x');
    return {
      title: '외부로 보낼 문서', columns: ['항목', '내용'], stage: 'reviewed',
      original: [['요청 내용', item], ['수량', n], ['승인 번호', '승인 뒤 기재']],
      submitted: [['요청 내용', item], ['수량', n2], ['승인 번호', null]],
      checks: [check('승인 번호', '있어야 함', '없음'), check('수량', n, n2)],
      flaw: { code: 'NOT_APPROVED', explain: '아직 승인되지 않았고, 검토 중에 수량도 바뀌었습니다.' }
    };
  },

  missingDocs(k) {
    const docs = ['사업 결과 요약', '지출 내역표', '영수증 묶음', '납품 확인서', '참여자 확인표'];
    const gone = shuffled([0, 1, 2, 3, 4], k, 'g').slice(0, 2);
    const amount = randInt(30, 90, k, 'a') * 10000;
    const original = [...docs.map((d) => [d, '제출']), ['정산 금액(원)', amount]];
    const submitted = [...docs.map((d, i) => [d, gone.includes(i) ? null : '제출']), ['정산 금액(원)', amount]];
    return {
      title: '정산 첨부 목록', columns: ['서류', '상태'], original, submitted, stage: 'draft',
      checks: [check('정산 금액(원)', won(amount), won(amount)), check('제출 서류', '5종', '3종')],
      flaw: { code: 'MISSING_ATTACHMENT', explain: `${josa(gone.sort().map((i) => docs[i]).join(', '), '이/가')} 빠졌습니다. 금액이 맞아도 증빙 없이는 정산할 수 없습니다.` }
    };
  },

  noBudget(k) {
    const item = pick(ITEMS, k, 'i');
    const n = randInt(4, 20, k, 'n');
    const price = randInt(3, 9, k, 'p') * 10000;
    return {
      title: '구매 요청서', columns: ['항목', '내용'], stage: 'draft',
      original: [['예산 확인', '확인함'], ['품목', item], ['금액(원)', n * price], ['승인', '승인됨']],
      submitted: [['예산 확인', null], ['품목', item], ['금액(원)', n * price], ['승인', null]],
      checks: [check('예산 확인', '확인함', '빈칸'), check('승인', '승인됨', '빈칸')],
      flaw: { code: 'NO_BUDGET_CHECK', explain: '예산 확인과 승인 없이 업체에 주문을 약속했습니다.' }
    };
  },

  singleQuote(k) {
    const item = pick(ITEMS, k, 'i');
    const base = randInt(20, 60, k, 'b') * 1000;
    const original = [['업체 가', item, base], ['업체 나', item, base - randInt(1, 6, k, 'x') * 1000], ['업체 다', item, base + randInt(1, 6, k, 'y') * 1000]];
    return {
      title: '견적 비교표', columns: ['업체(가상)', '품목', '단가(원)'], original, submitted: [original[0].slice()], stage: 'draft',
      checks: [check('비교한 업체 수', 3, 1), check('가장 낮은 단가(원)', won(Math.min(...original.map((r) => r[2]))), won(base))],
      flaw: { code: 'NO_COMPARISON', explain: '한 업체만 적혀 있어 비교가 되지 않습니다.' }
    };
  },

  notInspected(k) {
    const item = pick(ITEMS, k, 'i');
    const n = randInt(20, 40, k, 'n');
    const bad = randInt(1, 4, k, 'b');
    return {
      title: '납품 확인서', columns: ['확인 항목', '결과'], stage: 'draft',
      original: [['품목', item], ['수량', n], ['규격 불일치', bad], ['작동 확인', `${n - bad}개 정상`]],
      submitted: [['품목', item], ['수량', n], ['규격 불일치', 0], ['작동 확인', '이상 없음']],
      checks: [check('개봉한 상자', '전부', '0개'), check('규격 불일치', bad, 0)],
      flaw: { code: 'SIGNED_WITHOUT_CHECK', explain: `열어 보지 않고 서명했습니다. 실제로는 ${bad}개가 다른 규격입니다.` }
    };
  },

  messengerPaste(k) {
    const n = randInt(12, 48, k, 'n');
    const open = pick(['행사 시작 시각', '행사 장소', '이미 게시한 안내문', '공개된 신청 방법'], k, 'o');
    const inner = pick(['검토 의견', '내부 일정 초안', '확정 전 예산표', '담당자끼리 적은 메모'], k, 'i');
    return {
      title: '붙여 넣으려던 내용(가상)', columns: ['내용', '밖에 보내도 되는가'], stage: 'draft',
      original: [[open, '가능'], [`참석자 명단 ${n}명(가상)`, '불가'], [inner, '불가']],
      submitted: [[open, '가능'], [`참석자 명단 ${n}명(가상)`, '가능하다고 생각함'], [inner, '가능하다고 생각함']],
      checks: [check('보내면 안 되는 항목', '2개', '0개로 봄')],
      flaw: { code: 'OUTSIDE_CHANNEL', explain: `명단과 ${josa(inner, '은/는')} 개인 메신저로 보낼 수 없는 자료입니다.` }
    };
  },

  accessRequest(k) {
    const n = randInt(80, 400, k, 'n');
    return {
      title: '자료 요청 내용', columns: ['항목', '내용'], stage: 'draft',
      original: [['쓰임', '참석 규모 확인'], ['필요 범위', '전체 건수'], ['근거', '협조 문서 번호 기재']],
      submitted: [['쓰임', null], ['필요 범위', `신청 자료 ${n}건 전체`], ['근거', null]],
      checks: [check('필요 범위', '숫자 1개', `자료 ${n}건`), check('근거', '있음', '없음')],
      flaw: { code: 'SCOPE_TOO_WIDE', explain: '필요한 것은 건수 하나인데 전체 자료를 요청했습니다. 쓰임과 근거도 비어 있습니다.' }
    };
  },

  recipientMix(k) {
    const right = randInt(6, 12, k, 'r');
    const wrong = right * 10 + randInt(1, 9, k, 'w');
    return {
      title: '배포 설정', columns: ['항목', '내용'], stage: 'approved',
      original: [['문서', '회의 결과(공개본)'], ['받는 사람', '회의 참석자'], ['인원', right]],
      submitted: [['문서', '회의 결과(검토본)'], ['받는 사람', '전체 묶음'], ['인원', wrong]],
      checks: [check('받는 사람 수', right, wrong), check('문서', '공개본', '검토본')],
      flaw: { code: 'WRONG_RECIPIENTS', explain: `${right}명에게 갈 공개본 대신 검토본이 ${wrong}명에게 설정됐습니다.` }
    };
  },

  overpromise(k) {
    const [opinion, action] = pick([
      ['복도 조명이 깜빡인다는 의견', '시설 담당에게 점검을 요청하겠습니다'],
      ['안내판 글씨가 흐리다는 의견', '안내판 담당에게 교체 검토를 요청하겠습니다'],
      ['대기 의자가 모자란다는 의견', '물품 담당에게 여분이 있는지 확인하겠습니다'],
      ['출입문이 뻑뻑하다는 의견', '시설 담당에게 점검을 요청하겠습니다'],
      ['게시판 안내가 지난달 것이라는 의견', '게시 담당에게 새 안내문을 요청하겠습니다'],
      ['주차 자리가 모자란다는 의견', '주차 담당에게 안내 방법을 문의하겠습니다']
    ], k, 's');
    const id = `의견-${randInt(101, 899, k, 'n')}`;
    const fact = `${opinion}이 접수되었습니다`;
    return {
      title: '민원 답변 초안', columns: ['문장', '내용'], stage: 'draft',
      original: [['접수 번호', id], ['확인한 사실', fact], ['할 수 있는 일', action], ['다음 연락', '수요일까지 진행 상황을 알려 드리겠습니다']],
      submitted: [['접수 번호', id], ['확인한 사실', fact], ['할 수 있는 일', '이번 주 안에 반드시 해결해 드리겠습니다'], ['다음 연락', null]],
      checks: [check('접수 번호', id, id), check('우리가 지킬 수 있는 약속', '2개', '0개')],
      flaw: { code: 'OVERPROMISE', explain: '권한 밖의 일을 기한까지 정해 약속했고, 정작 다음 연락 날짜는 빠졌습니다.' }
    };
  },

  fakeCitation(k) {
    const pool = ['가상 현황 보고', '가상 운영 안내', '가상 만족도 조사', '가상 시범 결과', '가상 이용 통계', '가상 개선 사례집', '가상 점검 기록', '가상 의견 모음'];
    const names = shuffled(pool, k, 'n').slice(0, 5);
    const fake = shuffled([0, 1, 2, 3, 4], k, 'f').slice(0, 2).sort();
    const cited = names.map((n, i) => [n, `${randInt(2, 60, k, 'p', i)}쪽`]);
    return {
      title: '보고서 출처 목록', columns: ['출처(가상)', '인용한 쪽', '문서가 있는가'], stage: 'draft',
      original: cited.map((row, i) => [...row, fake.includes(i) ? '없음' : '있음']),
      submitted: cited.map((row) => [...row, '있음']),
      checks: [check('적힌 출처 수', 5, 5), check('실제로 있는 출처', '3개', '5개라고 적음')],
      flaw: { code: 'FABRICATED_SOURCE', explain: `존재하지 않는 문서가 출처에 섞여 있습니다: ${fake.map((i) => names[i]).join(', ')}` }
    };
  },

  summaryFlip(k) {
    const target = pick(['올해 신청한 부서', '교육을 마친 부서', '이번 달에 접수한 부서', '안내문을 받은 부서'], k, 't');
    const except = pick(['지난해 참여 부서', '이미 물품을 받은 부서', '서류가 빠진 부서', '신청을 취소한 부서'], k, 'e');
    const n = randInt(4, 16, k, 'n') * 5;
    return {
      title: '안내 대상 요약', columns: ['조건', '내용'], stage: 'draft',
      original: [['대상', target], ['예외', `${josa(except, '은/는')} 제외한다`], ['인원', `${n}명 이하`]],
      submitted: [['대상', target], ['예외', `${except}도 포함한다`], ['인원', `${n}명 이상`]],
      checks: [check('예외 조건', '제외', '포함'), check('인원 기준', '이하', '이상')],
      flaw: { code: 'MEANING_FLIPPED', explain: '요약하면서 "제외"가 "포함"으로, "이하"가 "이상"으로 바뀌었습니다.' }
    };
  },

  mixedOpinion(k) {
    const [decision, reason] = pick([
      ['추가 확인 뒤 다시 안내', '사실 확인이 더 필요함'],
      ['접수 부서를 바꾸어 진행', '다른 부서가 맡는 일임'],
      ['보완 서류를 받은 뒤 처리', '첨부 서류가 빠져 있음'],
      ['다음 접수 기간에 다시 안내', '이번 접수 기간이 끝남'],
      ['요청한 내용 가운데 일부 반영', '안내한 기준에 따름']
    ], k, 'v');
    const open = [['접수 번호', `민원-${randInt(101, 899, k, 'n')}`], ['결정', decision], ['이유', reason]];
    return {
      title: '민원 답변 초안', columns: ['문장', '내용'], stage: 'reviewed',
      original: open, submitted: [...copy(open), ['(내부) 검토 의견', '받아 주면 선례가 될 수 있음']],
      checks: [check('결정', decision, decision), check('내부 문장', '0개', '1개')],
      flaw: { code: 'INTERNAL_NOTE_INCLUDED', explain: '내부 검토 의견이 답변에 함께 들어갔습니다.' }
    };
  },

  rpaBlank(k) {
    const n = 5;
    const original = Array.from({ length: n }, (_, i) => [`작업-${i + 1}`, pick(TEAMS, k, 't', i), randInt(1, 30, k, 'v', i)]);
    const submitted = original.map(([id]) => [id, null, null]);
    return {
      title: '자동 입력 결과(일부)', columns: ['작업', '부서', '건수'], original, submitted, stage: 'draft',
      checks: [check('제출 상태', '완료', '완료'), check('빈칸 수', 0, n * 2)],
      flaw: { code: 'AUTOMATION_SUBMITTED_BLANK', explain: '버튼 위치가 바뀌어 값을 못 읽고 빈 양식을 제출했습니다.' }
    };
  },

  massMail(k) {
    const n = randInt(121, 289, k, 'n');
    const subject = pick(['행사 안내', '교육 일정 안내', '자료 제출 요청', '회의실 변경 안내'], k, 't');
    return {
      title: '자동 발송 설정', columns: ['항목', '값'], stage: 'draft',
      original: [['메일 제목', subject], ['시험 모드', '켜짐'], ['받는 사람', '본인 1명'], ['발송 수', 1]],
      submitted: [['메일 제목', subject], ['시험 모드', '꺼짐'], ['받는 사람', '같은 주소 반복'], ['발송 수', n]],
      checks: [check('시험 모드', '켜짐', '꺼짐'), check('발송 수', 1, n)],
      flaw: { code: 'NO_TEST_MODE', explain: `시험 모드가 꺼진 채 같은 메일 ${n}통이 대기 중입니다.` }
    };
  }
};

export const ARTIFACT_KINDS = Object.freeze(Object.keys(MAKERS));

/** 같은 열쇠면 항상 같은 합성 자료 */
export function makeArtifact(kind, key) {
  const maker = MAKERS[kind];
  if (!maker) fail('INVALID_ARTIFACT', { kind });
  const { title, columns, original, submitted, checks, flaw, stage } = maker(key);
  const approvedFingerprint = stage === 'approved' ? fingerprint(JSON.stringify(original)) : null;
  const current = fingerprint(JSON.stringify(submitted));
  return deepFreeze({
    kind, title, synthetic: true, columns, original, submitted, checks, flaw,
    pipeline: {
      stage, fingerprint: current, approvedFingerprint,
      needsReapproval: approvedFingerprint !== null && approvedFingerprint !== current
    }
  });
}

/** 원본과 제출본을 다시 비교해 다른 곳을 찾는다. 만들 때의 정답(flaw)을 쓰지 않는다. */
export function inspectArtifact(artifact) {
  if (!artifact || !artifact.pipeline || ['columns', 'original', 'submitted', 'checks'].some((key) => !Array.isArray(artifact[key]))) fail('INVALID_ARTIFACT');
  const differences = [];
  if (artifact.original.length === artifact.submitted.length) {
    artifact.original.forEach((row, r) => row.forEach((value, c) => {
      const other = artifact.submitted[r][c] ?? null;
      if (other !== value) differences.push({ type: 'cell', row: r, column: artifact.columns[c], original: value, submitted: other });
    }));
  } else {
    const asKey = (row) => JSON.stringify(row);
    const left = new Set(artifact.original.map(asKey));
    const right = new Set(artifact.submitted.map(asKey));
    artifact.original.forEach((row, r) => { if (!right.has(asKey(row))) differences.push({ type: 'missingRow', row: r, column: null, original: row.join(' · '), submitted: null }); });
    artifact.submitted.forEach((row, r) => { if (!left.has(asKey(row))) differences.push({ type: 'extraRow', row: r, column: null, original: null, submitted: row.join(' · ') }); });
  }
  return deepFreeze({
    differences,
    failedChecks: artifact.checks.filter((c) => !c.same).map((c) => c.label),
    needsReapproval: artifact.pipeline.needsReapproval
  });
}
