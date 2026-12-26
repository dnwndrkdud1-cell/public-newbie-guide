// 6. 엔딩 · 하루만 다시(같은 시드에서 결정 하나 바꾸기)
import { app, confirmOverwrite, exportSave, restoreFrom } from '../app.js';
import { announce, art, h, safeName, saveFile } from '../lib/dom.js';
import { lead as leadFigure, newbie, emptySeat } from '../art.js';
import { attendance, DAYS, endingMood, fmt, growthStage, signed } from '../parts.js';
import { renderShareImage } from '../share-image.js';

const TYPE_WORD = { victory: '승리', survival: '생존', failure: '운영 종료' };
const PARTS = { throughput: '업무 처리', accuracy: '업무 정확도', improvement: '실제 개선', sustainability: '지속 가능성' };
const GROWTH = { practice: '실무', review: '검수', security: '보안판단', efficacy: '자기효능', feedback: '피드백 수용', help: '도움 요청' };

const LEVEL = { failure: 0, survival: 1, victory: 2 };
let again = null; // { key, turn, choiceId, result, better }

export function endingScreen() {
  const { api, game } = app;
  const s = api.summary(game);
  const key = JSON.stringify([game.seed, game.difficulty, game.assignments, game.history]); // 같은 시드를 다른 난이도로 다시 해도 앞 판의 비교를 보여 주지 않는다
  if (again?.key !== key) again = { key, turn: s.pivots[0]?.turn ?? game.log.at(-1).turn, choiceId: null, result: null, better: null };

  const letter = h('article', { class: `doc letter ${s.ending.type}` },
    h('header', null, h('h2', { class: 'spaced' }, '근무결과통지서'), h('p', { class: 'muted' }, `${s.weeksSurvived}주 근무 · ${api.DIFFICULTIES.find((d) => d.id === s.difficulty)?.label ?? s.difficulty} · 시드 ${s.seed}`)),
    h('div', { class: 'letter-main' },
      h('div', null,
        h('p', { class: `ending-type ${s.ending.type}` }, TYPE_WORD[s.ending.type]),
        h('h1', { tabindex: '-1' }, s.ending.title),
        h('p', { class: 'ending-line' }, s.ending.line),
        h('p', { class: 'ending-reason' }, s.ending.reason)),
      h('div', { class: 'letter-figure' }, art(leadFigure({ stamina: s.lead.stamina, mood: endingMood(s), label: `팀장, 남은 체력 ${Math.round(s.lead.stamina)}` }), 'figure'))),
    h('table', { class: 'form score' }, h('caption', { class: 'sr-only' }, '점수'), h('tbody', null,
      h('tr', null, h('th', { scope: 'row', class: 'total-label' }, '종합'), h('td', { class: 'total', colspan: '3' }, h('b', null, s.score.grade), h('span', null, `${fmt(s.score.total)}점`), h('small', { class: 'muted' }, '이 판에서 고른 운영 방식의 점수입니다. 사람의 점수가 아닙니다.'))),
      [['throughput', 'accuracy'], ['improvement', 'sustainability']].map((pair) => h('tr', null, pair.map((k) => [h('th', { scope: 'row' }, PARTS[k]), h('td', { class: 'num' }, h('b', null, fmt(s.score.parts[k])), h('span', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${s.score.parts[k]}%` })))]))))),
    h('dl', { class: 'facts' }, [
      ['팀장 체력', `${Math.round(s.lead.staminaStart)} → ${Math.round(s.lead.stamina)}`], ['처리율', `${fmt(s.work.processedRate)}%`], ['정확도', `${fmt(s.work.accuracyRate)}%`],
      ['해결한 오류', `${s.work.resolvedErrors}건`], ['재발률', `${fmt(s.work.recurrenceRate)}%`], ['재작업', `${fmt(s.work.reworkHours)}시간`],
      ['평균 성장', s.shareCard.stats.find((x) => x.label === '평균 성장')?.value ?? signed(s.members.reduce((a, m) => a + m.average, 0) / s.members.length)], ['겪은 사건', `${s.events.total}건`]
    ].map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))),
    app.ui.found > 0 && h('p', { class: 'found' }, `달라진 ${app.ui.hidden}줄 가운데 ${app.ui.found}줄은 결재하기 전에 먼저 찾으셨습니다.`),
    h('div', { class: 'letter-actions' },
      h('button', { type: 'button', class: 'btn primary', id: 'png', onclick: savePng }, '결과 이미지 저장(PNG)'),
      h('button', { type: 'button', class: 'btn plain', id: 'export', onclick: exportSave }, '기록 저장(JSON)'),
      h('button', { type: 'button', class: 'btn plain', id: 'same-seed', onclick: () => { app.draft = { seed: game.seed, difficulty: game.difficulty, mode: game.mode }; app.go('start'); } }, '같은 시드로 처음부터'),
      h('button', { type: 'button', class: 'btn plain', id: 'to-replay', onclick: () => document.getElementById('replay-title').focus() }, '하루만 바꿔 보기')));

  async function savePng(event) {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = '이미지 만드는 중';
    try {
      const blob = await renderShareImage(game, s);
      saveFile(`노답뉴비_${safeName(s.ending.title)}_${safeName(s.seed)}.png`, blob, 'image/png');
      announce('결과 이미지를 내려받는 중입니다.');
    } catch (error) {
      app.notice = { kind: 'danger', id: 'png', text: `이미지를 만들지 못했습니다. 화면 캡처로 대신할 수 있습니다. (${error.message})` };
      app.render({ keepFocus: true });
      return;
    }
    button.disabled = false;
    button.textContent = '결과 이미지 저장(PNG)';
    button.focus();
  }

  const growth = h('section', { class: 'doc growth' },
    h('h2', null, '함께 버틴 사람들'),
    s.members.map((m) => {
      const member = game.team.find((t) => t.memberId === m.memberId);
      return h('article', { class: 'grown' },
        h('div', { class: 'before-after', 'aria-hidden': 'true' }, art(newbie(m.nickname, { mood: 'calm', growth: 0 })), h('span', null, '→'),
          art(m.status === 'active' ? newbie(m.nickname, { mood: m.average >= 6 ? 'spark' : 'calm', growth: growthStage(member), wilt: member.stats.burnout >= 70 }) : emptySeat(null))),
        h('div', null,
          h('h3', null, m.alias, h('small', null, `${m.nickname} · ${m.contextLabel}${m.status === 'active' ? '' : ' · 자리 비움'}`)),
          h('p', null, m.note),
          h('ul', { class: 'gains' }, Object.entries(m.growth).map(([k, v]) => h('li', { class: v >= 0 ? 'good' : 'bad' }, GROWTH[k], h('b', null, signed(v)))))));
    }));

  const lookback = h('section', { class: 'doc lookback' },
    h('h2', null, '회고 세 가지'),
    h('ol', null, s.retrospective.map((r) => h('li', null, h('b', null, r.title), h('p', null, r.text)))),
    h('h2', null, '끝내 못 푼 일'),
    s.unresolved.length ? h('ul', { class: 'plain-list' }, s.unresolved.map((u) => h('li', null, h('b', null, u.title), ` ${u.reason}`))) : h('p', { class: 'muted' }, '없습니다. 정말입니다. 두 번 확인했습니다.'));

  const seen = new Set(app.meta.endings);
  const album = Array.isArray(api.ENDINGS) && api.ENDINGS.length > 0 && h('section', { class: 'doc album' },
    h('h2', null, `지금까지 본 결말 ${api.ENDINGS.filter((e) => seen.has(e.id)).length}/${api.ENDINGS.length}`),
    h('ul', null, api.ENDINGS.map((e) => h('li', { class: seen.has(e.id) ? 'seen' : '' }, h('small', null, TYPE_WORD[e.type]), seen.has(e.id) ? e.title : '아직 못 봄'))));

  return {
    title: s.ending.title,
    node: h('div', { class: 'ending' },
      h('div', { class: 'ending-cols' }, letter, h('div', { class: 'ending-side' }, attendance(game), lookback)),
      replayBox(game, s),
      growth, album)
  };
}

// ── 하루만 다시 ─────────────────────────────────────────────

/** 닫는 따옴표 뒤의 조사만 다음 줄로 떨어지지 않게 붙인다. */
const glue = (text) => text.replace(/(["’])(?=[가-힣])/g, '$1\u2060');

const ROWS = [
  ['total', '점수', true], ['weeksSurvived', '버틴 주', true], ['processedRate', '처리율(%)', true], ['accuracyRate', '정확도(%)', true],
  ['recurrenceRate', '재발률(%)', false], ['escaped', '밖으로 나간 오류', false], ['growth', '평균 성장', true], ['stamina', '팀장 체력', true], ['avgBurnout', '팀 평균 소진', false]
];

function replayBox(game, s) {
  const { api } = app;
  const box = h('section', { class: 'doc replay', 'aria-labelledby': 'replay-title' });
  const dayName = (turn) => { const l = game.log[turn - 1]; return `${l.week}주차 ${DAYS[l.slot]}`; };
  const sameEngine = game.engineVersion === api.ENGINE_VERSION; // 버전이 다르면 비교에 계산법의 차이가 섞인다

  function draw(focusId) {
    const past = api.stateAt(game, again.turn);
    const original = game.log[again.turn - 1];
    const options = api.getChoices(past).filter((c) => c.available && c.id !== original.decision.choiceId);
    if (!options.some((c) => c.id === again.choiceId)) again.choiceId = null;
    const quick = s.pivots.slice(0, 4);

    box.replaceChildren(
      h('h2', { id: 'replay-title', tabindex: '-1' }, '하루만 다시'),
      h('p', { class: 'hint' }, sameEngine ? '그날의 결정 하나만 바꿉니다. 시드와 운은 그대로라서 달라진 결과는 모두 그 결정에서 나옵니다.'
        : `다른 버전(${game.engineVersion})에서 저장한 판입니다. 지금 버전(${api.ENGINE_VERSION})과 계산이 다를 수 있어, 달라진 결과가 모두 그 결정 때문이라고는 할 수 없습니다.`),
      h('div', { class: 'replay-cols' },
        h('div', null,
          h('h3', null, '어느 날로 돌아갈까요?'),
          quick.length > 0 && h('div', { class: 'pivots', role: 'group', 'aria-label': '다시 해 볼 만한 날' }, quick.map((p) => h('button', { type: 'button', class: 'pivot', 'aria-pressed': String(p.turn === again.turn), 'data-turn': p.turn, onclick: () => pickTurn(p.turn) },
            h('b', null, `${p.week}주차 ${p.slotLabel}`), h('span', null, p.label), h('small', null, p.text)))),
          sameEngine && betterDays(),
          h('label', { class: 'field-inline' }, '다른 날 고르기', h('select', { id: 'replay-turn', onchange: (e) => pickTurn(Number(e.target.value), '#replay-turn') },
            game.log.map((l) => h('option', { value: l.turn, selected: l.turn === again.turn }, `${dayName(l.turn)} · ${l.decision.label}`))))),
        h('fieldset', { class: 'swap' },
          h('legend', null, `${dayName(again.turn)}, 그때 고른 것`),
          h('p', { class: 'was' }, original.decision.label, h('small', { class: 'muted' }, ` 결과: ${original.outcomeLabel}`)),
          h('p', { class: 'swap-title', id: 'swap-title' }, '대신 이렇게 했다면'),
          h('div', { class: 'swap-list', role: 'radiogroup', 'aria-labelledby': 'swap-title' }, options.map((c) => h('label', { class: 'swap-row' },
            h('input', { type: 'radio', name: 'swap', value: c.id, checked: c.id === again.choiceId, onchange: () => { again.choiceId = c.id; box.querySelector('#replay-go').disabled = false; } }), h('span', null, c.label, h('small', null, `행동 ${c.cost.ap}`))))),
          h('button', { type: 'button', class: 'btn primary', id: 'replay-go', disabled: !again.choiceId, onclick: run }, '이 하루만 다시'))),
      again.result ? compare(again.result) : '');
    if (focusId) box.querySelector(focusId)?.focus();
    requestAnimationFrame(() => { // 고른 선택이 긴 목록 아래에 있으면 보이는 데까지 민다
      const on = box.querySelector('.swap-row:has(input:checked)');
      if (on) on.parentElement.scrollTop = on.offsetTop - on.parentElement.clientHeight / 2;
    });
  }

  /** 하루만 바꿔 결과가 나아지는 날. 찾기 전에는 단추, 찾은 뒤에는 목록이다. */
  function betterDays() {
    if (!again.better) return h('div', { class: 'better' }, h('button', { type: 'button', class: 'btn plain', id: 'find-better', onclick: find }, '하루만 바꿔 더 나아지는 날 찾기'));
    const { days, tried } = again.better;
    const side = (c, other) => `${c.endingId === other.endingId ? '' : `${c.endingTitle} `}${fmt(c.total)}점`;
    return h('div', { class: 'better' },
      h('p', { class: 'better-title', id: 'better-title', tabindex: '-1' }, days.length ? '이날을 바꿨다면' : '하루만 바꿔서 더 나아지는 날은 없었습니다.'),
      days.length > 0 && h('div', { class: 'pivots', role: 'group', 'aria-labelledby': 'better-title' }, days.map((r) => h('button', {
        type: 'button', class: 'pivot', 'aria-pressed': String(again.result === r),
        onclick: () => { Object.assign(again, { turn: r.turn, choiceId: r.changed.choiceId, result: r }); draw('#compare-title'); }
      }, h('b', null, dayName(r.turn)), h('span', null, `대신 ${r.changed.label}`), h('small', null, `${side(r.baseline, r.variant)} → ${side(r.variant, r.baseline)}`)))),
      h('p', { class: 'hint' }, `지름길을 뺀 대표 선택 ${tried}가지를 하나씩 다시 돌려 본 결과입니다.`));
  }

  /** 모든 날의 다른 대표 선택을 실제로 다시 돌려 본다. 몇 초 걸리므로 하루씩 나눠 계산하고, 그사이 다른 것을 누르면 그만둔다. */
  async function find(event) {
    const button = event.currentTarget;
    const level = (state) => LEVEL[state.ending?.type];
    const byGain = (a, b) => level(b.state) - level(a.state) || b.delta.total - a.delta.total || a.turn - b.turn;
    const days = [];
    let tried = 0;
    button.disabled = true;
    for (const { turn, decision } of game.log) {
      button.textContent = `다시 돌려 보는 중 ${turn}/${game.log.length}일`;
      await new Promise((r) => setTimeout(r));
      if (!button.isConnected) return;
      const others = api.getChoices(api.stateAt(game, turn)).filter((c) => c.available && c.featured && c.safety !== 'unsafe' && c.group !== 'shortcut' && c.id !== decision.choiceId);
      const gains = others.map((c) => api.replay(game, turn, c.id)).filter((r) => level(r.state) > level(game) || (level(r.state) === level(game) && r.delta.total >= 1));
      if (gains.length) days.push(gains.sort(byGain)[0]);
      tried += others.length;
    }
    again.better = { days: days.sort(byGain).slice(0, 3), tried };
    const waiting = [button, document.body].includes(document.activeElement); // 기다리는 동안 다른 곳을 쓰고 있으면 초점을 뺏지 않는다
    button.parentElement.replaceWith(betterDays());
    if (waiting) (box.querySelector('.better .pivot') ?? box.querySelector('#better-title')).focus();
    announce(days.length ? '더 나아지는 날을 찾았습니다.' : '하루만 바꿔서 더 나아지는 날은 없었습니다.');
  }

  function pickTurn(turn, focusId = `[data-turn="${turn}"]`) {
    Object.assign(again, { turn, choiceId: null, result: null });
    draw(focusId);
  }

  function run() {
    const done = api.safeCall(api.replay, game, again.turn, again.choiceId);
    if (!done.ok) return announce(done.error.message);
    again.result = done.value;
    draw('#compare-title');
  }

  function compare(r) {
    const mark = (k, better) => { const d = r.delta[k]; return h('td', { class: `num ${d === 0 ? '' : d > 0 === better ? 'good' : 'bad'}` }, signed(d), d !== 0 && h('small', null, d > 0 === better ? ' 나아짐' : ' 나빠짐')); };
    return h('div', { class: 'compare-result' },
      h('h3', { id: 'compare-title', tabindex: '-1' }, glue(r.verdict)),
      h('div', { class: 'table-wrap' }, h('table', { class: 'form versus' },
        h('caption', { class: 'sr-only' }, '원래 결과와 바꾼 결과 비교'),
        h('thead', null, h('tr', null, h('td', null), h('th', { scope: 'col' }, '원래'), h('th', { scope: 'col' }, '바꾼 뒤'), h('th', { scope: 'col' }, '차이'))),
        h('tbody', null,
          h('tr', null, h('th', { scope: 'row' }, '결말'), h('td', null, r.baseline.endingTitle ?? '진행 중'), h('td', null, r.variant.endingTitle ?? '진행 중'), h('td', null, r.baseline.endingId === r.variant.endingId ? '같음' : '달라짐')),
          ROWS.map(([k, label, better]) => h('tr', null, h('th', { scope: 'row' }, label), h('td', { class: 'num' }, fmt(r.baseline[k])), h('td', { class: 'num' }, fmt(r.variant[k])), mark(k, better)))))),
      r.substitutions.length > 0 && h('details', null, h('summary', null, `상황이 달라져 대신 쓴 결정 ${r.substitutions.length}건`), h('ul', { class: 'plain-list' }, r.substitutions.map((x) => h('li', null, `${Math.ceil(x.turn / 3)}주차: ${x.reason}`)))),
      (r.eventsOnlyInBaseline.length > 0 || r.eventsOnlyInVariant.length > 0) && h('p', { class: 'muted' }, `사라진 사건 ${r.eventsOnlyInBaseline.length}건, 새로 생긴 사건 ${r.eventsOnlyInVariant.length}건`),
      h('button', { type: 'button', class: 'btn plain', id: 'branch', onclick: branch }, `${dayName(r.turn)}부터 직접 이어 하기`));
  }

  async function branch() {
    const { turn, changed } = again.result;
    if (!(await confirmOverwrite('여기서부터 이어 하면'))) return;
    const done = api.safeCall(api.replay, game, turn, changed.choiceId, { after: 'stop' });
    if (done.ok) restoreFrom(done.value.state);
  }

  draw();
  return box;
}
