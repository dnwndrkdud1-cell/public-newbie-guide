// 7. 초보자 도움말: 전임 팀장이 남긴 1쪽 인수인계서
import { app } from '../app.js';
import { art, h } from '../lib/dom.js';
import { lead as leadFigure } from '../art.js';
import { CRITICAL_LIMIT, WIN_SCORE } from '../parts.js';
import { backButton } from './records.js';

const key = (k) => h('kbd', null, k);

export function helpScreen() {
  const inGame = Boolean(app.game);
  return {
    title: '인수인계서',
    node: h('div', { class: 'help' },
      h('article', { class: 'doc help-doc' },
        h('header', { class: 'help-head' },
          h('div', null, h('h1', { class: 'spaced', tabindex: '-1' }, '업무인수인계서'), h('p', null, '전임 팀장이 남긴 유일한 문서. 1쪽입니다. 원래 40쪽이었습니다.')),
          art(leadFigure({ stamina: 88, mood: 'sure' }), 'figure')),

        h('p', { class: 'goal' }, h('b', null, '목표 '), `12주를 채우고 종합 ${WIN_SCORE}점 이상이면 승리입니다. 점수는 업무 처리, 업무 정확도, 실제 개선, 지속 가능성의 평균입니다.`),

        h('section', null, h('h2', null, '세 번이면 하루가 끝납니다'),
          h('ol', { class: 'steps' },
            h('li', null, h('b', null, '봅니다'), '오늘 들어온 일과 사람을 봅니다. 자료가 있으면 제출본과 원본에서 다른 줄을 찾아 표시해 보세요.'),
            h('li', null, h('b', null, '고릅니다'), '번호 하나에 동그라미를 칩니다. 얻는 것과 치르는 것이 함께 적혀 있습니다.'),
            h('li', null, h('b', null, '결재합니다'), '도장이 찍히고 결과, 이유, 다음 행동이 나옵니다. 되돌리기는 없습니다. 대신 끝난 뒤 하루를 골라 다시 해 볼 수 있습니다.'))),

        h('section', { class: 'help-cols' },
          h('div', null, h('h2', null, '살아남는 요령'),
            h('ul', null,
              h('li', null, h('b', null, '행동 포인트'), '는 월요일마다 다시 찹니다. 남기면 주말에 체력이 됩니다.'),
              h('li', null, h('b', null, '직접 다 하면'), ' 이번 주는 깨끗하고 6주 뒤의 팀장님이 쓰러집니다.'),
              h('li', null, h('b', null, '통째로 맡기면'), ' 오늘은 편하고 오류가 나중에 돌아옵니다.'),
              h('li', null, h('b', null, '가르치기와 절차'), '는 지금 비싸고 뒤로 갈수록 쌉니다.'),
              h('li', null, h('b', null, '질책이 잦으면'), ' 사무실이 조용해집니다. 점수가 높아도 승리로 보지 않습니다.'),
              h('li', null, h('b', null, '승인받은 뒤 내용이 바뀌면'), ' 총액이 같아도 다시 승인받습니다.'))),
          h('div', null, h('h2', null, '판이 끝나는 경우'),
            h('ul', null,
              h('li', null, '팀장 체력이 0이 됩니다.'),
              h('li', null, `끝내지 못한 중대사고가 ${CRITICAL_LIMIT}건이 됩니다. 한 건이라도 있으면 상태줄 아래에 보입니다.`),
              h('li', null, '심각한 위반 사고에서 멈추지 않고 넘어갑니다.'),
              h('li', null, '팀원 절반 이상이 지쳐 자리를 비웁니다.')),
            h('p', { class: 'muted' }, '그 밖에는 12주를 채우고 결과 통지서를 받습니다.'))),

        h('section', { class: 'help-cols' },
          h('div', null, h('h2', null, '자판으로 하기'),
            h('dl', { class: 'keys' },
              h('div', null, h('dt', null, key('1'), '~', key('9')), h('dd', null, '번호 고르기')),
              h('div', null, h('dt', null, key('Enter')), h('dd', null, '결재, 다음으로')),
              h('div', null, h('dt', null, key('Tab')), h('dd', null, '다음 칸으로 이동')),
              h('div', null, h('dt', null, key('?')), h('dd', null, '이 문서 열기')),
              h('div', null, h('dt', null, key('Esc')), h('dd', null, '닫기, 하던 일로')))),
          h('div', null, h('h2', null, '기록은 어디에 남나요?'),
            h('ul', null,
              h('li', null, '결정할 때마다 이 브라우저에 자동 저장됩니다. 껐다 켜면 이어서 할 수 있습니다.'),
              h('li', null, '다른 PC로 옮기려면 저장·불러오기에서 JSON 파일로 내보내고, 그 PC에서 불러옵니다.'),
              h('li', null, '시크릿 창은 닫으면 기록이 사라집니다. 먼저 내보내고, 다 받은 뒤에 닫아 주세요.'),
              h('li', null, '인터넷에 보내는 것은 없습니다. 이름과 개인정보도 묻지 않습니다.')))),

        h('p', { class: 'disclaimer' }, app.api.DISCLAIMER),
        h('div', { class: 'help-actions' }, inGame ? backButton() : h('button', { type: 'button', class: 'btn primary', id: 'back', onclick: () => app.go('start') }, '발령 받으러 가기'))))
  };
}
