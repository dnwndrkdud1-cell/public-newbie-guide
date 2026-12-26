// 켜기, 화면 바꾸기, 자판 처리
import { app, attachEngine, boot, routeFor } from './app.js';
import { loadEngine } from './lib/engine.js';
import { add, announce, ask, h, sr } from './lib/dom.js';
import { startScreen } from './screens/start.js';
import { teamScreen } from './screens/team.js';
import { playScreen, resultScreen } from './screens/play.js';
import { weekScreen } from './screens/week.js';
import { endingScreen } from './screens/ending.js';
import { helpScreen } from './screens/help.js';
import { logScreen, peopleScreen, saveBox } from './screens/records.js';

const SIDE = ['help', 'log', 'people']; // 잠깐 펼쳐 보는 화면
let current = null;

/** 주소가 지금 기록과 맞지 않으면 갈 수 있는 화면으로 바꾼다. */
function allowed(route) {
  const g = app.game;
  if (route === 'help') return 'help';
  if (route === 'log' || route === 'people') return g && g.phase !== 'assign' ? route : 'start';
  if (route === 'team' || route === 'play' || route === 'ending') {
    if (!g) return 'start';
    if (route === 'ending' && g.phase === 'ended') return 'ending';
    return routeFor(g);
  }
  return 'start';
}

function build(route) {
  if (route === 'help') return helpScreen();
  if (route === 'log') return logScreen();
  if (route === 'people') return peopleScreen();
  if (route === 'team') return teamScreen();
  if (route === 'ending') return endingScreen();
  if (route === 'play') return app.ui.view === 'week' ? weekScreen() : app.ui.view === 'result' ? resultScreen() : playScreen();
  return startScreen();
}

app.route = () => allowed(location.hash.slice(1) || 'start');

app.go = (route) => {
  const target = allowed(route);
  if (location.hash !== '#' + target) history.pushState(null, '', '#' + target);
  app.render();
};

app.back = () => app.go(routeFor(app.game));

app.render = ({ keepFocus = false } = {}) => {
  const route = app.route();
  if (location.hash.slice(1) !== route) history.replaceState(null, '', '#' + route);
  const focusId = keepFocus ? document.activeElement?.id : null;
  current = build(route);
  document.title = `${current.title} | 노답 뉴비 키우기`;
  document.body.dataset.route = route;
  drawHeader(route);
  drawAlerts();
  const main = document.getElementById('main');
  main.replaceChildren(current.node);
  if (keepFocus) {
    if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
    return;
  }
  app.shownAt = performance.now();
  window.scrollTo(0, 0);
  main.querySelector('h1')?.focus({ preventScroll: true });
};

// ── 머리말과 알림 ───────────────────────────────────────────

async function openSave() {
  let box;
  const close = () => box.closest('dialog')?.querySelector('[data-value="close"]')?.click();
  box = saveBox(close);
  await ask({ title: '저장·불러오기', body: box, actions: [{ label: '닫기', value: 'close', focus: true }] });
}

function menuItems(route) {
  const g = app.game;
  const playing = g && g.phase !== 'assign';
  const item = (id, text, run) => h('button', { type: 'button', class: 'nav-item', id: `nav-${id}`, 'aria-current': route === id ? 'page' : null, onclick: run }, text);
  return [
    playing && item('log', '업무일지', () => app.go('log')),
    playing && item('people', '이력서철', () => app.go('people')),
    item('save', '저장·불러오기', openSave),
    item('help', '도움말', () => app.go('help'))
  ].filter(Boolean);
}

function drawHeader(route) {
  const g = app.game;
  // 결과와 주간보고는 이미 지나간 주를 보여 준다.
  const week = app.ui.view === 'situation' ? g?.week : g?.log.at(-1)?.week;
  const where = g && g.phase !== 'assign' && route !== 'start' && week ? h('p', { class: 'where' }, h('b', null, week), '/12주') : null;
  const save = g && route !== 'start' ? h('p', { class: `autosave${app.saved.ok ? '' : ' bad'}` }, app.saved.ok ? '자동 저장됨' : '저장 안 됨') : null;
  const mobile = h('button', { type: 'button', class: 'nav-item menu-btn', id: 'menu', onclick: async () => {
    const pick = await ask({ title: '메뉴', body: '', actions: [
      ...(g && g.phase !== 'assign' ? [{ label: '업무일지', value: 'log' }, { label: '이력서철', value: 'people' }] : []),
      { label: '저장·불러오기', value: 'save' }, { label: '도움말', value: 'help' }, { label: '닫기', value: null }
    ] });
    if (pick === 'save') openSave();
    else if (pick) app.go(pick);
  } }, '메뉴');
  document.getElementById('state').replaceChildren(...[where, save].filter(Boolean));
  document.getElementById('nav').replaceChildren(...menuItems(route), mobile);
}

function drawAlerts() {
  const box = document.getElementById('alerts');
  box.replaceChildren();
  if (app.kind !== 'real') {
    const [name, text] = app.kind === 'stub' ? ['임시 엔진(STUB) ', '화면 확인용 데모 자료입니다. 실제 시뮬레이션 결과가 아닙니다.'] : ['검증 전 엔진(미리보기) ', '엔진이 완성되기 전 사본입니다. 수치와 문장이 바뀔 수 있습니다.'];
    add(box, h('p', { class: 'alert stub', id: 'stub-banner' }, h('b', null, name), text));
  }
  const n = app.notice;
  if (!n) return;
  add(box, h('div', { class: `alert ${n.kind}`, role: n.kind === 'danger' ? 'alert' : 'status', id: `notice-${n.id}` },
    h('p', null, n.text),
    (n.actions ?? []).map((a) => h('button', { type: 'button', class: 'btn plain small', onclick: a.run }, a.label)),
    h('button', { type: 'button', class: 'link', onclick: () => { app.notice = null; drawAlerts(); document.getElementById('main').focus(); } }, '닫기')));
}

// ── 자판 ────────────────────────────────────────────────────

document.addEventListener('keydown', (e) => {
  if (e.repeat) { if (e.key === 'Enter') e.preventDefault(); return; } // 누르고 있는 글쇠는 한 번으로 친다
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
  const t = e.target;
  if (t.matches?.('input:not([type="radio"]), select, textarea')) return;
  if (/^[1-9]$/.test(e.key) && current?.form) {
    if (current.form.pickNumber(Number(e.key))) e.preventDefault();
    else announce(`${e.key}번은 지금 고를 수 없습니다.`);
  } else if (e.key === '?') {
    e.preventDefault();
    app.go('help');
  } else if (e.key === 'Escape' && SIDE.includes(app.route())) {
    app.back();
  } else if (e.key === 'Enter' && !t.closest?.('button, a, summary, input, [role="region"]')) {
    const next = document.getElementById('next');
    if (next) { e.preventDefault(); next.click(); }
  }
});

window.addEventListener('popstate', () => app.render());
window.addEventListener('beforeunload', (e) => { if (app.game && !app.saved.ok) e.preventDefault(); });
window.addEventListener('storage', (e) => {
  if (e.key !== app.store?.key('save') || !app.game) return;
  app.notice = { kind: 'warn', id: 'other-tab', text: '다른 창에서 같은 게임이 저장됐습니다. 두 창에서 함께 하면 나중에 저장한 쪽만 남습니다.', actions: [{ label: '그 기록 불러오기', run: () => location.reload() }] };
  drawAlerts();
});
document.getElementById('brand').addEventListener('click', (e) => { e.preventDefault(); app.go('start'); });
document.querySelector('.skip').addEventListener('click', (e) => { e.preventDefault(); const m = document.getElementById('main'); m.focus(); m.scrollIntoView(); });

// ── 켜기 ────────────────────────────────────────────────────

try {
  attachEngine(await loadEngine());
  await boot();
  app.render({ keepFocus: true });
  document.documentElement.dataset.ready = 'true';
} catch (error) {
  console.error(error);
  document.getElementById('main').replaceChildren(h('section', { class: 'doc fatal', role: 'alert' },
    h('h1', null, '게임을 열지 못했습니다'),
    h('p', null, '창을 새로 고쳐 보세요. 그래도 같으면 브라우저를 닫고 공개 게임 주소를 다시 열어 주세요. 저장된 기록은 지워지지 않았습니다.'),
    h('p', { class: 'muted' }, `원인: ${error.message}`),
    h('button', { type: 'button', class: 'btn primary', onclick: () => location.reload() }, '새로 고침'), sr('')));
}
