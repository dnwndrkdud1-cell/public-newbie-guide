// 2. 이력서 10장 비교와 배치표
import { app, assign } from '../app.js';
import { announce, art, h, sr } from '../lib/dom.js';
import { newbie } from '../art.js';
import { resume } from '../parts.js';

let local = null; // { seed, open, view, picks: Map(candidateId → contextId), interviews }

function reset(game) {
  const suggested = game.mode === 'basic' ? game.offered : [];
  local = { key: `${game.seed}/${game.difficulty}/${game.mode}`, open: suggested[0] ?? game.deck[0], view: 'resume', picks: new Map(suggested.map((id) => [id, ''])), interviews: new Set() };
}

export function teamScreen() {
  const { api, game } = app;
  if (local?.key !== `${game.seed}/${game.difficulty}/${game.mode}`) reset(game);
  const basic = game.mode === 'basic';
  const cards = api.listCandidates(game.seed);
  const byId = new Map(cards.map((c) => [c.id, c]));
  const [min, max] = api.MODES.find((m) => m.id === game.mode)?.teamSize ?? [3, 3];
  const root = h('div', { class: 'team' });

  const draw = (focusId = null) => {
    root.replaceChildren(...build());
    if (focusId) root.querySelector(focusId)?.focus();
  };

  function toggle(id) {
    if (local.picks.has(id)) local.picks.delete(id);
    else if (local.picks.size >= max) return announce(`최대 ${max}명까지 고를 수 있습니다.`);
    else local.picks.set(id, '');
    local.open = id;
    draw(`#pick-${id}`);
  }

  function lineup() {
    return h('ul', { class: 'lineup', 'aria-label': '지원자 10명' }, cards.map((c) => {
      const on = local.picks.has(c.id);
      return h('li', null, h('button', {
        type: 'button', id: `card-${c.id}`, class: `card${local.open === c.id ? ' open' : ''}`, 'aria-pressed': String(local.open === c.id),
        onclick: () => { local.open = c.id; if (local.view === 'table') local.view = 'resume'; draw(`#card-${c.id}`); }
      },
      art(newbie(c.nickname, { mood: on ? 'spark' : 'calm' })),
      h('b', null, c.alias), h('small', null, c.profileLabel),
      on && h('span', { class: 'stamp fail badge' }, basic ? '배정' : '선발')));
    }));
  }

  /** 이력서만 보고 가장 맞아 보이는 업무 두 곳 */
  const bestDesks = (c) => api.CONTEXTS.map((x) => api.previewPlacement(c.id, x.id)).sort((a, b) => b.estimatedFit - a.estimatedFit).slice(0, 2);

  function compareTable() {
    const rows = [...cards].sort((a, b) => local.picks.has(b.id) - local.picks.has(a.id));
    return h('div', { class: 'doc' },
      h('table', { class: 'compare', role: 'table' },
        h('caption', null, '10명 비교표', h('small', null, '자기평가는 본인이 적은 값(5점)입니다. 실제와 다를 수 있습니다.')),
        h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, ['지원자', '직무와 희망', '맞아 보이는 업무', '자기평가', '장점과 보완할 점'].map((t) => h('th', { scope: 'col', role: 'columnheader' }, t)))),
        h('tbody', { role: 'rowgroup' }, rows.map((c) => h('tr', { role: 'row', class: local.picks.has(c.id) ? 'on' : '' },
          h('th', { scope: 'row', role: 'rowheader' }, h('button', { type: 'button', class: 'link', onclick: () => { local.open = c.id; local.view = 'resume'; draw('#tab-resume'); } }, c.alias), h('small', null, c.nickname, local.picks.has(c.id) && h('b', null, basic ? ' 배정' : ' 선발'))),
          h('td', { role: 'cell' }, c.profileLabel, h('small', null, c.experienceLabel), h('small', null, `희망: ${c.wish}`)),
          h('td', { role: 'cell' }, bestDesks(c).map((d) => h('p', null, d.contextLabel, h('small', null, d.bandLabel)))),
          h('td', { role: 'cell' }, h('ul', { class: 'mini-skills' }, c.skills.map((s) => h('li', null, s.label, h('b', null, s.level))))),
          h('td', { role: 'cell' }, h('p', { class: 'gain' }, sr('장점 '), c.strengths[0]), h('p', { class: 'risk' }, sr('보완할 점 '), c.weaknesses[0])))))));
  }

  function interviewBlock(c) {
    if (!local.interviews.has(c.id)) {
      return h('div', { class: 'interview' }, h('button', { type: 'button', class: 'btn plain', id: 'interview', onclick: () => { local.interviews.add(c.id); draw('#interview-title'); } }, '면담 3문답 해 보기'));
    }
    const talk = api.interview(c.id);
    return h('section', { class: 'interview', 'aria-labelledby': 'interview-title' },
      h('h4', { id: 'interview-title', tabindex: '-1' }, '면담 기록'),
      talk.items.map((q) => h('div', { class: 'qa' }, h('p', { class: 'q' }, q.question), h('p', { class: 'a' }, q.answer), h('p', { class: 'm' }, h('b', null, '메모 '), q.memo))));
  }

  function slip() {
    const chosen = [...local.picks.keys()].map((id) => byId.get(id));
    const counts = {};
    for (const ctx of local.picks.values()) if (ctx) counts[ctx] = (counts[ctx] ?? 0) + 1;
    const ready = chosen.length >= min && [...local.picks.values()].every(Boolean) && Object.values(counts).every((n) => n <= 2);
    const over = Object.entries(counts).find(([, n]) => n > 2);
    const message = !chosen.length ? `먼저 ${min}명 이상 골라 주세요.` : over ? '한 업무에는 2명까지만 둘 수 있습니다.' : ready ? '배치가 끝났습니다.' : `업무를 정하지 않은 사람이 ${[...local.picks.values()].filter((v) => !v).length}명 있습니다.`;

    return h('form', { class: 'doc slip', onsubmit: submit, 'aria-labelledby': 'slip-title' },
      h('h2', { class: 'spaced', id: 'slip-title', tabindex: '-1' }, '업무배치표'),
      h('p', { class: 'hint' }, basic ? '선발은 끝났습니다. 자리는 아직 정할 수 있습니다.' : `${min}~${max}명을 고르고 업무를 정하세요. 지금 ${chosen.length}명입니다.`),
      chosen.map((c) => {
        const ctx = local.picks.get(c.id);
        const fit = ctx ? api.previewPlacement(c.id, ctx) : null;
        const mood = !fit ? 'calm' : fit.band === 'low' ? 'worry' : fit.band === 'high' ? 'spark' : 'calm';
        return h('div', { class: 'slot' },
          art(newbie(c.nickname, { mood, viewBox: '0 0 120 138' })),
          h('div', { class: 'slot-who' }, h('label', { for: `ctx-${c.id}` }, c.alias), h('small', null, `희망: ${c.wish}`)),
          h('select', { id: `ctx-${c.id}`, 'data-candidate': c.id, onchange: (e) => { local.picks.set(c.id, e.target.value); local.open = c.id; draw(`#ctx-${c.id}`); } },
            h('option', { value: '' }, '업무를 고르세요'), api.CONTEXTS.map((x) => h('option', { value: x.id, selected: ctx === x.id }, x.label))),
          fit && h('p', { class: `fit ${fit.band}` }, h('b', null, fit.bandLabel), local.open === c.id && [h('span', null, fit.upside), h('span', null, fit.caution)]),
          !basic && h('button', { type: 'button', class: 'link small', onclick: () => toggle(c.id) }, '선발 취소'));
      }),
      chosen.length > 0 && h('button', { type: 'button', class: 'btn plain', id: 'suggest', onclick: suggest }, '이력서만 보고 추천 배치'),
      h('p', { class: `slip-state${ready ? ' ok' : ''}`, id: 'slip-state', role: 'status' }, message),
      h('p', { class: 'field-error', id: 'slip-error', role: 'alert' }),
      h('button', { type: 'submit', class: 'btn primary big', id: 'assign', disabled: !ready }, '이대로 배치하고 월요일 출근'));
  }

  /** 추천은 엔진의 이력서 추정만 쓴다. 직접 뽑기에서는 고른 사람들에게 겹치지 않게 나눈다. */
  function suggest() {
    const ids = [...local.picks.keys()];
    const plan = basic ? api.suggestAssignments(game) : bestSpread(ids);
    for (const a of plan) if (local.picks.has(a.candidateId)) local.picks.set(a.candidateId, a.contextId);
    draw('#assign');
    announce('추천 배치를 채웠습니다. 바꿀 수 있습니다.');
  }

  function bestSpread(ids) {
    const used = new Set();
    return ids.map((candidateId) => {
      const best = api.CONTEXTS.filter((x) => !used.has(x.id)).map((x) => api.previewPlacement(candidateId, x.id)).sort((a, b) => b.estimatedFit - a.estimatedFit)[0];
      used.add(best.contextId);
      return { candidateId, contextId: best.contextId };
    });
  }

  function submit(event) {
    event.preventDefault();
    const result = assign([...local.picks].map(([candidateId, contextId]) => ({ candidateId, contextId })));
    if (!result.ok) root.querySelector('#slip-error').textContent = result.error.message;
  }

  function build() {
    const c = byId.get(local.open);
    const tab = (view, text) => h('button', { type: 'button', id: `tab-${view}`, 'aria-pressed': String(local.view === view), onclick: () => { local.view = view; draw(`#tab-${view}`); } }, text);
    return [
      h('header', { class: 'screen-head' },
        h('div', null,
          h('h1', { tabindex: '-1' }, '이력서 10장이 도착했습니다'),
          h('p', null, basic ? '모두 읽으셔도 됩니다. 배정은 이미 끝났습니다.' : '이번만은 직접 고르셔도 됩니다. 책임도 함께 고르시는 겁니다.')),
        h('p', { class: 'seed-tag' }, `시드 ${game.seed}`)),
      lineup(),
      h('div', { class: 'team-cols' },
        h('div', { class: 'reader' },
          h('div', { class: 'tabs', role: 'group', 'aria-label': '보기 방식' }, tab('resume', '이력서 한 장'), tab('table', '10명 비교표'), h('button', { type: 'button', class: 'link to-slip', onclick: () => { const t = root.querySelector('#slip-title'); t.scrollIntoView(); t.focus({ preventScroll: true }); } }, '배치표로 가기')),
          local.view === 'table' ? compareTable() : resume(c, {
            assigned: basic && c.offered,
            extra: h('div', null, !basic && h('button', { type: 'button', class: `btn ${local.picks.has(c.id) ? 'plain' : 'primary'}`, id: `pick-${c.id}`, onclick: () => toggle(c.id) }, local.picks.has(c.id) ? '선발 취소' : `${c.alias} 선발`), interviewBlock(c))
          })),
        slip()),
      sr('')
    ];
  }

  draw();
  return { title: '이력서와 배치', node: root };
}
