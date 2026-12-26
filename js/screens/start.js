// 1. 시작: 발령 통지서(팀장 역할 · 난이도 · 시드)
import { app, importSave, routeFor, startNew, whereText } from '../app.js';
import { announce, art, h } from '../lib/dom.js';
import { heroScene } from '../art.js';
import { WIN_SCORE } from '../parts.js';

const SEED_WORDS = [
  ['봄날', '점심', '금요일', '월요일', '복도', '창가', '옥상', '회의실', '탕비실', '주차장', '엘리베이터', '당직'],
  ['커피', '메모지', '슬리퍼', '우산', '화분', '도장', '간식', '달력', '계단', '의자', '형광펜', '방석']
];
let shuffles = 0;
/** 시드 추천은 판에 영향을 주기 전의 일이라 무작위여도 된다. 정해진 뒤에는 시드가 전부 결정한다. */
function suggestSeed() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] + shuffles++;
  return `${SEED_WORDS[0][n % 12]}${SEED_WORDS[1][(n >>> 5) % 12]}${10 + ((n >>> 11) % 90)}`;
}

const MODE_COPY = {
  basic: ['배정받는다', '이력서 10장 가운데 정해진 3명이 옵니다. 현실 반영입니다.'],
  sandbox: ['직접 뽑는다', '10명 가운데 1~4명을 고릅니다. 꿈이 반영됐습니다.']
};

export function startScreen() {
  app.draft ??= { seed: suggestSeed(), difficulty: 'first', mode: 'basic' };
  const draft = app.draft;

  const choice = (name, value, title, text) => h('label', { class: 'pick-row' },
    h('input', { type: 'radio', name, value, checked: draft[name] === value, onchange: () => { draft[name] = value; } }),
    h('span', null, h('b', null, title), h('small', null, text)));

  const seedInput = h('input', {
    id: 'seed', name: 'seed', type: 'text', value: draft.seed, maxlength: '64', autocomplete: 'off', spellcheck: 'false',
    'aria-describedby': 'seed-help seed-error', oninput: (e) => { draft.seed = e.target.value; showError(''); }
  });
  const error = h('p', { class: 'field-error', id: 'seed-error', role: 'alert' });
  const showError = (text) => {
    error.textContent = text;
    if (text) seedInput.setAttribute('aria-invalid', 'true'); // 빈 값으로 두면 화면낭독기는 오류가 아니라고 읽는다
    else seedInput.removeAttribute('aria-invalid');
  };

  async function submit(event) {
    event.preventDefault();
    const result = await startNew(draft);
    if (!result.ok && !result.cancelled) {
      showError(result.error.message);
      seedInput.focus();
    }
  }

  const file = h('input', { type: 'file', id: 'import-start', accept: '.json,application/json', class: 'sr-only', onchange: (e) => { importSave(e.target.files[0]); e.target.value = ''; } });

  return {
    title: '시작',
    node: h('div', { class: 'start' },
      h('section', { class: 'start-story' },
        h('h1', { tabindex: '-1' }, '노답 뉴비 키우기'),
        h('p', { class: 'tagline' }, '팀장님, 오늘도 무사히 퇴근할 수 있을까?'),
        h('div', { class: 'hero' },
          h('p', { class: 'bubble b1' }, '팀장님, 잠깐 시간 되세요?'),
          h('p', { class: 'bubble b2' }, '거의 다 했습니다!'),
          h('p', { class: 'bubble b3' }, '이거... 어디에 저장하죠?'),
          art(heroScene(['노란 메모지', '하늘색 스테이플러', '분홍 머그컵']))),
        h('p', { class: 'story' }, '오후 5시 59분. 여기는 퇴근시청(실존하지 않음) 행정지원과입니다. 새로 온 뉴비와 12주를 함께 버티며 가르치고, 고치고, 가끔은 멈추고, 되도록 퇴근하세요.')),

      h('div', { class: 'start-side' },
        app.game && h('section', { class: 'resume-box', 'aria-label': '이어하기' },
          h('p', null, h('b', null, '하던 일이 남아 있습니다'), h('span', null, `${whereText(app.game)} · 시드 ${app.game.seed}`)),
          h('button', { type: 'button', class: 'btn primary', id: 'continue', onclick: () => app.go(routeFor(app.game)) }, app.game.phase === 'ended' ? '결과 다시 보기' : '이어서 출근')),

        h('form', { class: 'doc order', onsubmit: submit, 'aria-labelledby': 'order-title' },
          h('h2', { class: 'spaced', id: 'order-title' }, '발령통지서'),
          h('table', { class: 'form role' }, h('tbody', null,
            h('tr', null, h('th', { scope: 'row' }, '직위'), h('td', null, '팀장'), h('th', { scope: 'row' }, '기간'), h('td', null, '12주')),
            h('tr', null, h('th', { scope: 'row' }, '책임'), h('td', null, '전부'), h('th', { scope: 'row' }, '권한'), h('td', null, '협의 중')),
            h('tr', null, h('th', { scope: 'row' }, '목표'), h('td', { colspan: '3' }, `12주 채우기, 종합 ${WIN_SCORE}점 이상, 그리고 퇴근`)))),
          h('fieldset', { class: 'picks' }, h('legend', null, '근무 난이도'), app.api.DIFFICULTIES.map((d) => choice('difficulty', d.id, d.label, d.description))),
          h('fieldset', { class: 'picks two' }, h('legend', null, '팀 구성'), app.api.MODES.map((m) => choice('mode', m.id, ...(MODE_COPY[m.id] ?? [m.label, m.description])))),
          h('div', { class: 'field' },
            h('label', { for: 'seed' }, '시드(판 번호)'),
            h('div', { class: 'seed-row' }, seedInput, h('button', { type: 'button', class: 'btn plain', onclick: () => { draft.seed = seedInput.value = suggestSeed(); showError(''); announce(`시드 ${draft.seed}`); } }, '다른 시드')),
            h('p', { class: 'field-help', id: 'seed-help' }, '같은 시드는 같은 사람과 같은 운을 부릅니다. 동료와 같은 판을 겨룰 수 있습니다.'),
            error),
          h('button', { type: 'submit', class: `btn ${app.game ? 'plain' : 'primary'} big`, id: 'start' }, app.game ? '새로 발령받기' : '발령 수락하고 출근')),

        h('p', { class: 'start-links' },
          h('button', { type: 'button', class: 'link', onclick: () => app.go('help') }, '처음이라면 1쪽 인수인계서'),
          h('label', { class: 'link file-link', for: 'import-start' }, '저장 파일(JSON) 불러오기'), file)))
  };
}
