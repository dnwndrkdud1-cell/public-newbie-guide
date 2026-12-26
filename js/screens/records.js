// 진행 중에 펼쳐 보는 서류: 업무일지(지난 결정)와 이력서철
import { app, importSave, exportSave, whereText, confirmOverwrite } from '../app.js';
import { h } from '../lib/dom.js';
import { changeList, DAYS, memo, resume, rippleList, skipped, stamp } from '../parts.js';

export const backButton = () => h('button', { type: 'button', class: 'btn plain', id: 'back', onclick: () => app.back() }, '하던 일로 돌아가기');

export function logScreen() {
  const { game } = app;
  const weeks = [...new Set(game.log.map((l) => l.week))].reverse();
  return {
    title: '업무일지',
    node: h('div', { class: 'records' },
      h('header', { class: 'screen-head' }, h('div', null, h('h1', { tabindex: '-1' }, '업무일지'), h('p', null, '상황, 결정, 결과, 이유, 다음 행동 순서로 남아 있습니다.')), backButton()),
      weeks.length === 0 && h('p', { class: 'doc empty' }, '아직 결정한 일이 없습니다. 첫 도장을 찍으면 여기에 남습니다.'),
      weeks.map((w) => h('section', { class: 'doc log-week' },
        h('h2', null, `${w}주차`),
        game.log.filter((l) => l.week === w).map((l) => h('details', { class: 'log-row' },
          h('summary', null, stamp(l), h('span', null, h('small', null, DAYS[l.slot]), h('b', null, l.decision.label), h('span', { class: 'muted' }, l.result))),
          h('table', { class: 'form' }, h('tbody', null, [['상황', l.situation], ['결정', `${l.decision.label} (행동 ${l.decision.ap})`], ['결과', l.result], l.violation && ['위반', skipped(l)], ['왜', l.why], l.ripples.length > 0 && ['번진 일', rippleList(l)], ['다음 행동', l.next]].filter(Boolean).map(([k, v]) => h('tr', null, h('th', { scope: 'row' }, k), h('td', null, v))))),
          l.changes.length > 0 && changeList(game, l.changes))))))
  };
}

export function peopleScreen() {
  const { api, game } = app;
  const views = game.team.length ? api.describeTeam(game) : [];
  return {
    title: '이력서철',
    node: h('div', { class: 'records' },
      h('header', { class: 'screen-head' }, h('div', null, h('h1', { tabindex: '-1' }, '이력서철'), h('p', null, '이력서에 적힌 것과 직접 본 것을 나란히 둡니다. 다르면 직접 본 쪽이 최신입니다.')), backButton()),
      views.map((v) => h('div', { class: 'people-row' }, h('div', { class: 'doc memo-doc' }, memo(game, v, { full: true })), h('details', { class: 'resume-fold' }, h('summary', null, `${v.alias} 이력서 펼치기`), resume(api.getCandidate(v.candidateId), { assigned: true })))))
  };
}

/** 저장·불러오기 창의 내용 */
export function saveBox(close) {
  const { game, saved } = app;
  const input = h('input', { type: 'file', id: 'import-file', accept: '.json,application/json', class: 'sr-only', onchange: (e) => { const f = e.target.files[0]; close(); importSave(f); } });
  return h('div', { class: 'save-box' },
    h('p', { class: `save-state ${saved.ok ? 'ok' : 'bad'}` }, saved.ok ? (game ? `결정할 때마다 이 브라우저에 자동으로 저장됩니다. 지금 위치: ${whereText(game)}` : '아직 저장할 기록이 없습니다.') : '자동 저장이 안 되고 있습니다. 파일로 내보내 주세요.'),
    h('div', { class: 'save-row' }, h('div', null, h('b', null, '파일로 내보내기'), h('small', null, '보관하거나 옮길 때. 다\u00a0받은 뒤 창을 닫으세요')), h('button', { type: 'button', class: 'btn plain', id: 'save-export', disabled: !game, onclick: exportSave }, 'JSON 내려받기')),
    h('div', { class: 'save-row' }, h('div', null, h('b', null, '파일 불러오기'), h('small', null, '지금 기록을 덮어쓰기 전에 다시 묻습니다')), h('label', { class: 'btn plain', for: 'import-file' }, 'JSON 고르기'), input),
    h('div', { class: 'save-row' }, h('div', null, h('b', null, '처음 화면으로'), h('small', null, '기록은 그대로 남고 이어서 할 수 있습니다')), h('button', { type: 'button', class: 'btn plain', id: 'to-start', onclick: () => { close(); app.go('start'); } }, '시작 화면')),
    game && h('div', { class: 'save-row' }, h('div', null, h('b', null, '이 판 버리기'), h('small', null, '자동저장된 기록을 지웁니다')), h('button', { type: 'button', class: 'btn danger', id: 'discard', onclick: async () => { close(); if (await confirmOverwrite('버리면')) app.discard(); } }, '기록 지우기')),
    h('p', { class: 'muted small', id: 'version' }, `${game ? `시드 ${game.seed} · ` : ''}엔진 ${app.api.ENGINE_VERSION} · 저장 형식 ${app.api.SCHEMA_VERSION}`));
}
