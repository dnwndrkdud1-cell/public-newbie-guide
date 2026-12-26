// 5. 주간업무보고와 월말 검수
import { app, advance } from '../app.js';
import { art, h } from '../lib/dom.js';
import { lead as leadFigure } from '../art.js';
import { approvalBox, attendance, figure, fmt, hud, levelOf, signed } from '../parts.js';

/** 숫자를 읽어 주는 한 줄. 엔진의 요약과 겹치지 않게 분위기만 적는다. */
function oneLiner(game, report) {
  const entries = game.log.filter((l) => l.week === report.week);
  const count = (o) => entries.filter((l) => l.outcome === o).length;
  if (report.staminaEnd <= 20) return '도장 잉크가 거의 나오지 않습니다. 팀장님도 그렇습니다.';
  if (report.backlogEnd >= 28) return '서류탑이 모니터보다 높아졌습니다. 이제 서류가 모니터를 받치고 있습니다.';
  if (count('success') === 3) return '세 칸 모두 완료 도장입니다. 의심하지 말고 퇴근하세요.';
  if (count('fail') >= 2) return '없던 주로 하고 싶지만 결재란은 기억합니다.';
  if (report.apLeft >= 6) return '행동 포인트가 남았습니다. 남겨 둔 힘은 주말의 팀장님이 받습니다.';
  return ['금요일 6시입니다. 퇴근하셔도 됩니다. 이론상으로는요.', '모니터를 끄자 비로소 얼굴이 비쳤습니다. 수고하셨습니다.', '"다음 주에 봬요"가 약속인지 예고인지는 다음 주에 압니다.', '이번 주도 끝났습니다. 끝난 것은 이번 주뿐입니다.'][report.week % 4];
}

export function weekScreen() {
  const { game } = app;
  const report = game.weeks.at(-1);
  const prev = game.weeks.at(-2);
  const review = game.reviews.find((r) => r.week === report.week);
  const ended = game.phase === 'ended';

  const cell = (label, value, unit, { before = null, lowGood = false, key = null } = {}) => {
    const diff = before === null || before === undefined ? null : Math.round((value - before) * 10) / 10;
    const level = key ? levelOf(key, value) : 'ok';
    const better = diff > 0 === !lowGood;
    return [h('th', { scope: 'row' }, label), h('td', { class: `num ${level}` }, h('b', null, fmt(value)), h('small', null, unit),
      level !== 'ok' && h('em', null, level === 'danger' ? '위험' : '주의'),
      diff ? h('small', { class: `diff ${better ? 'good' : 'bad'}` }, `지난주보다 ${signed(diff)} ${better ? '나아짐' : '나빠짐'}`) : null)];
  };
  const p = prev ?? {};

  return {
    title: `${report.week}주차 주간업무보고`,
    node: h('div', { class: 'week' },
      hud(game),
      h('div', { class: 'week-cols' },
        h('article', { class: 'doc report' },
          h('header', { class: 'report-head' },
            h('div', null, h('h1', { class: 'spaced', tabindex: '-1' }, '주간업무보고'), h('p', null, `${report.week}주차 · 작성자 팀장 · 결재자 아직 회의 중`)),
            approvalBox(game, report.week)),
          h('p', { class: 'oneliner' }, oneLiner(game, report)),
          h('table', { class: 'form grid3' }, h('caption', { class: 'sr-only' }, '이번 주 업무 수치'), h('tbody', null,
            h('tr', null, cell('들어온 일', report.arrived, '건'), cell('처리한 일', report.processed, '건', { before: p.processed }), cell('기한 내', report.onTime, '건', { before: p.onTime })),
            h('tr', null, cell('생긴 오류', report.errors, '건', { before: p.errors, lowGood: true }), cell('미리 잡음', report.caught, '건'), cell('밖으로 나감', report.escaped, '건', { before: p.escaped, lowGood: true })),
            h('tr', null, cell('다시 난 오류', report.recurred, '건', { before: p.recurred, lowGood: true }), cell('막아 낸 오류', report.prevented, '건'), cell('남은 일', report.backlogEnd, '건', { before: p.backlogEnd, lowGood: true, key: 'backlog' })),
            h('tr', null, cell('쓴 행동', report.apUsed, ''), cell('남긴 행동', report.apLeft, ''), cell('팀장 체력', Math.round(report.staminaEnd), '', { before: prev && Math.round(prev.staminaEnd), key: 'stamina' })))),
          report.highlights.length > 0 && h('section', null, h('h2', null, '이번 주에 있었던 일'), h('ul', { class: 'plain-list' }, report.highlights.map((t) => h('li', null, t)))),
          h('section', { class: 'next-action' }, h('h2', null, ended ? '마지막 퇴근 전에 할 일' : '다음 주에 할 일'), h('p', null, report.nextAction))),

        h('div', { class: 'week-side' },
          review && h('article', { class: `doc review ${review.grade}` },
            h('h2', { class: 'spaced' }, '월말검수'),
            h('p', { class: 'grade' }, h('b', null, review.gradeLabel), h('small', null, `${review.week}주차까지`)),
            h('table', { class: 'form' }, h('tbody', null,
              h('tr', null, h('th', { scope: 'row' }, '처리율'), h('td', { class: 'num' }, `${fmt(review.processedRate)}%`), h('th', { scope: 'row' }, '정확성'), h('td', { class: 'num' }, fmt(review.accuracy))),
              h('tr', null, h('th', { scope: 'row' }, '성장'), h('td', { class: 'num' }, signed(review.growth)), h('th', { scope: 'row' }, '절차'), h('td', { class: 'num' }, fmt(review.process))))),
            h('ul', { class: 'plain-list' }, review.findings.map((t) => h('li', null, t))),
            h('p', { class: 'effect' }, review.effectText)),
          h('section', { class: 'doc crew' },
            h('h2', null, ended ? '마지막 모습' : '금요일의 얼굴들'),
            h('ul', null, h('li', null, art(leadFigure({ stamina: game.lead.stamina }), 'figure'), h('b', null, '팀장'), h('small', null, `체력 ${Math.round(game.lead.stamina)}`)),
              game.team.map((m) => h('li', null, figure(m), h('b', null, m.alias), h('small', null, m.status === 'active' ? `소진 ${Math.round(m.stats.burnout)}` : '자리 비움'))))),
          !ended && h('p', { class: 'weekend' }, h('b', null, '주말 '), `남긴 행동 ${report.apLeft}. 팀장 체력 ${Math.round(report.staminaEnd)} → ${Math.round(game.lead.stamina)}`),
          h('div', { class: 'confirm-bar' }, h('button', { type: 'button', class: 'btn primary big', id: 'next', onclick: advance }, ended ? '근무 결과 통지서 받기' : `${game.week}주차 월요일 출근`)))),
      attendance(game))
  };
}
