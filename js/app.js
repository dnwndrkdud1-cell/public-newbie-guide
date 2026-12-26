// 게임 진행과 저장을 맡는 중심. 엔진 상태(game)는 읽기만 하고, 화면용 값(ui)은 따로 둔다.
import { createDiskCopy } from './lib/disk-copy.js';
import { createStorage } from './lib/storage.js';
import { announce, ask, bounced, h, safeName, saveFile } from './lib/dom.js';

const EMPTY_UI = { view: 'situation', turn: 0, marks: {}, found: 0, hidden: 0, memberId: null };

export const app = {
  api: null, kind: 'stub', source: null, store: null, disk: null,
  game: null,
  before: null,            // 방금 결정하기 직전 상태(결과 화면에서 자료를 다시 보여 줄 때 쓴다)
  ui: { ...EMPTY_UI },
  meta: { endings: [], guideDone: false },
  saved: { ok: true, reason: null, at: null },
  draft: null,             // 시작 화면에서 고르던 값
  notice: null,            // 화면 위에 띄우는 안내 { kind, text, actions }
  shownAt: 0,              // 지금 화면이 나온 때
  touched: false,          // 켠 뒤에 기록을 바꾼 적이 있는가
  settled: null,           // 켤 때 읽던 사본까지 다 맞춰 본 뒤에 끝나는 약속
  render() {},
  go() {}
};

export function attachEngine({ api, kind, source }) {
  Object.assign(app, { api, kind, source, store: createStorage(kind), disk: createDiskCopy(kind) });
  app.meta = app.store.readJson('meta', app.meta);
}

// ── 저장 ────────────────────────────────────────────────────

const REASONS = {
  full: '브라우저 저장 공간이 가득 찼습니다.',
  blocked: '이 브라우저가 저장을 막고 있습니다(시크릿 창이나 보안 설정).'
};

function persist() {
  const text = app.api.serialize(app.game);
  const at = Date.now();
  const result = app.store.save(text);
  if (result.ok) app.ui.savedAt = at;
  app.store.writeJson('ui', app.ui);
  app.disk.write({ at, text });
  const failedNow = !result.ok && app.saved.ok;
  app.saved = { ok: result.ok, reason: result.reason ?? null, at: result.ok ? new Date() : app.saved.at };
  if (failedNow) {
    app.notice = { kind: 'danger', id: 'save-failed', text: `자동 저장이 안 되고 있습니다. ${REASONS[result.reason]} 게임은 계속할 수 있지만 창을 닫으면 기록이 사라질 수 있습니다. 파일로 내보냈으면 다 받은 뒤에 닫아 주세요.`, actions: [{ label: '파일로 내보내기', run: exportSave }, { label: '저장 다시 시도', run: retrySave }] };
  } else if (result.ok && app.notice?.id === 'save-failed') app.notice = null;
}

export function retrySave() {
  app.saved.ok = true;
  persist();
  if (app.saved.ok) announce('저장했습니다.');
  app.render({ keepFocus: true });
}

/** 이미 읽었을 안내는 다음 행동과 함께 걷는다. 저장이 안 된다는 경고만 남긴다. */
const settleNotice = () => { if (app.notice?.id !== 'save-failed') app.notice = null; };

export const saveUi = () => app.store.writeJson('ui', app.ui);
export const saveMeta = () => app.store.writeJson('meta', app.meta);

function commit(game, view) {
  app.game = game;
  app.ui.view = view;
  app.ui.turn = game.log.length;
  app.touched = true;
  persist();
}

// ── 켤 때 ───────────────────────────────────────────────────

/** 켠다. 사본을 먼저 읽기 시작하되 잠깐만 기다리고, 늦게 온 사본이 본래 저장보다 새것이면 그때 이어 놓는다. */
export async function boot() {
  const reading = app.disk.read(); // 새 저장이 덮어쓰기 전의 사본을 읽도록 맨 먼저 부른다
  const { savedAt = 0 } = app.store.readJson('ui', {});
  const { current } = app.store.read();
  const early = await Promise.race([reading, new Promise((resolve) => setTimeout(resolve, 300, null))]);
  restore(early);
  app.settled = early ? Promise.resolve() : reading.then((late) => { if (late?.at >= savedAt && late.text !== current) catchUp(late); });
}

/** 갑자기 꺼지기 전의 더 새로운 기록이 뒤늦게 읽혔다. 그사이 기록을 바꿨으면 묻고 바꾼다. */
function catchUp(late) {
  const found = app.api.safeCall(app.api.deserialize, late.text);
  if (!found.ok) return;
  const where = `${whereText(found.value)} · 시드 ${found.value.seed}`;
  if (app.touched) {
    app.notice = { kind: 'info', id: 'late-copy', text: `갑자기 꺼지기 전의 기록이 남아 있습니다. ${where}`, actions: [{ label: '그 기록 불러오기', run: () => take(found.value, '그 기록을 불러오면', '갑자기 꺼지기 전의 기록을 불러왔습니다.') }] };
  } else {
    restore(late);
    app.notice = { kind: 'info', id: 'caught-up', text: `갑자기 꺼지기 전의 마지막 기록을 찾아 이어 놓았습니다. ${where}` };
  }
  app.render({ keepFocus: true });
}

/** 저장 기록을 읽는다. 본래 저장이 뒤처졌거나 깨졌으면 사본(disk)으로, 사본도 없으면 한 턴 전 기록으로 살린다. */
function restore(disk) {
  const { current, backup } = app.store.read();
  const ui = app.store.readJson('ui', EMPTY_UI);
  const latest = disk?.at >= (ui.savedAt ?? 0) ? disk.text : null; // 지운 뒤에 남은 옛 사본은 쓰지 않는다
  const texts = [...new Set([latest, current, backup].filter(Boolean))];
  if (!texts.length) return;
  const tried = texts.map((text) => ({ text, ...app.api.safeCall(app.api.deserialize, text) }));
  const good = tried.find((t) => t.ok);
  if (!good) {
    app.notice = {
      kind: 'danger', id: 'broken', text: `저장 기록을 읽지 못했습니다. ${tried[0].error.message} 내보낸 JSON 파일이 있다면 불러올 수 있습니다.`,
      actions: [{ label: '손상된 기록 내려받기', run: () => saveFile('노답뉴비_손상된기록.txt', current ?? tried[0].text, 'text/plain') }]
    };
    return;
  }
  app.game = good.value;
  if (good.text !== current) {
    app.store.repair(good.text);
    if (good.text === backup) app.notice = { kind: 'warn', id: 'recovered', text: '마지막 저장이 손상되어 그 직전 기록으로 되돌렸습니다. 한 번의 결정만 다시 하면 됩니다.' };
  }
  app.ui = ui.turn === app.game.log.length ? ui : { ...EMPTY_UI, turn: app.game.log.length, found: ui.found, hidden: ui.hidden, savedAt: ui.savedAt };
}

// ── 파일 ────────────────────────────────────────────────────

export function whereText(game) {
  if (!game) return '';
  if (game.phase === 'assign') return '팀 배치 중';
  if (game.phase === 'ended') return `${game.ending.title}(종료)`;
  return `${game.week}주차 ${game.current.slotLabel}`;
}

export function exportSave() {
  if (!app.game) return;
  const where = app.game.phase === 'ended' ? '종료' : app.game.phase === 'assign' ? '배치중' : `${app.game.week}주차`;
  saveFile(`노답뉴비_${safeName(app.game.seed)}_${where}.json`, app.api.serialize(app.game), 'application/json');
  announce('저장 파일을 내려받는 중입니다. 다 받은 뒤에 창을 닫아 주세요.'); // 다 받기 전에 브라우저를 끄면 크롬이 파일을 지운다
}

/** 지금 기록이 사라지는 일은 항상 먼저 묻는다. */
export async function confirmOverwrite(what) {
  if (!app.game) return true;
  const answer = await ask({
    title: '지금 기록을 덮어씁니다',
    body: [h('p', null, `지금 기록: ${whereText(app.game)} · 시드 ${app.game.seed}`), h('p', null, `${what} 이 기록은 자동저장에서 사라집니다. 남기려면 먼저 파일로 내보내세요.`)],
    actions: [
      { label: '취소', value: 'no', focus: true },
      { label: '파일로 내보내고 계속', value: 'export' },
      { label: '덮어쓰고 계속', value: 'yes', kind: 'danger' }
    ]
  });
  if (answer === 'export') exportSave();
  return answer === 'export' || answer === 'yes';
}

export async function importSave(file) {
  if (!file) return;
  const refuse = (why) => {
    app.notice = { kind: 'danger', id: 'import', text: `"${file.name}" 파일을 불러오지 않았습니다. ${why} 지금 기록은 그대로입니다.` };
    app.render({ keepFocus: true });
  };
  if (file.size > 5_000_000) return refuse('저장 파일이라기에는 너무 큽니다. 게임에서 내보낸 JSON 파일을 골라 주세요.');
  const text = await file.text().catch(() => null);
  if (text === null) return refuse('파일이 열리지 않습니다. 한 번 더 골라 보시고, 계속 같으면 이 PC에 복사한 뒤 골라 주세요.');
  const result = app.api.safeCall(app.api.deserialize, text.replace(/^\uFEFF/, ''));
  if (!result.ok) return refuse(result.error.message);
  await take(result.value, '불러오기를 하면', '저장 파일을 불러왔습니다.');
}

/** 다른 기록으로 바꾼다. */
async function take(game, what, said) {
  if (!(await confirmOverwrite(what))) return;
  app.ui = { ...EMPTY_UI };
  app.before = null;
  app.notice = { kind: 'info', id: 'import', text: `${said} ${whereText(game)} · 시드 ${game.seed}` };
  commit(game, 'situation');
  app.go(routeFor(game));
}

// ── 진행 ────────────────────────────────────────────────────

export const routeFor = (game) => (!game ? 'start' : game.phase === 'assign' ? 'team' : game.phase === 'ended' && app.ui.view === 'situation' ? 'ending' : 'play');

export async function startNew({ seed, difficulty, mode }) {
  const made = app.api.safeCall(app.api.createGame, seed, difficulty, mode);
  if (!made.ok) return made;
  if (!(await confirmOverwrite('새 게임을 시작하면'))) return { ok: false, cancelled: true };
  app.ui = { ...EMPTY_UI };
  app.before = null;
  app.notice = null;
  commit(made.value, 'situation');
  app.go('team');
  return made;
}

export function assign(assignments) {
  const done = app.api.safeCall(app.api.assignTeam, app.game, assignments);
  if (!done.ok) return done;
  settleNotice();
  commit(done.value, 'situation');
  app.go('play');
  return done;
}

export function decide(choiceId) {
  const before = app.game;
  const done = app.api.safeCall(app.api.step, before, choiceId);
  if (!done.ok) {
    app.notice = { kind: 'danger', id: 'step', text: done.error.message };
    return app.render({ keepFocus: true });
  }
  app.before = before;
  scoreMarks(before);
  settleNotice();
  commit(done.value, 'result');
  if (app.game.phase === 'ended' && !app.meta.endings.includes(app.game.ending.id)) {
    app.meta.endings = [...app.meta.endings, app.game.ending.id];
    saveMeta();
  }
  app.render();
  // 회고는 판을 몇 번 다시 돌려 계산해 0.5초쯤 멈춘다. 마지막 결과를 읽는 동안 미리 해 두면(엔진이 기억한다) 통지서가 바로 열린다.
  if (app.game.phase === 'ended') setTimeout(app.api.summary, 600, app.game);
}

/** 결과를 본 뒤 갈 곳. 금요일에는 주간보고다. 운영이 중간에 끝난 주에는 엔진이 주간보고를 쓰지 않아 바로 통지서로 간다. */
export function afterResult(game) {
  if (game.weeks.at(-1)?.week === game.log.at(-1).week) return 'week';
  return game.phase === 'ended' ? 'ending' : 'situation';
}

export function advance(event) {
  if (bounced(event, app.shownAt)) return;
  app.ui.view = app.ui.view === 'result' && afterResult(app.game) === 'week' ? 'week' : 'situation';
  app.before = null;
  saveUi();
  if (app.game.phase === 'ended' && app.ui.view === 'situation') return app.go('ending');
  app.render();
}

/** "하루만 다시"에서 갈라진 상태를 이어서 한다. */
export function restoreFrom(state) {
  app.ui = { ...EMPTY_UI };
  app.before = null;
  commit(state, 'result');
  app.go('play');
}

app.discard = () => {
  app.store.clear();
  app.disk.clear();
  app.touched = true;
  app.game = null;
  app.before = null;
  app.notice = null;
  app.ui = { ...EMPTY_UI, savedAt: Date.now() };
  app.draft = null;
  saveUi();
  app.go('start');
};

/** 지난 턴의 상황. 새로고침 뒤에는 엔진으로 다시 계산한다. */
export function lastSituation() {
  if (app.before) return app.before.current;
  const turn = app.game.log.at(-1).turn;
  const back = app.api.safeCall(app.api.stateAt, app.game, turn);
  return back.ok ? back.value.current : null;
}

// ── 원본 대조(화면에서만 쓰는 재미 기록. 점수에는 영향이 없다) ───

export function wrongRows(artifact) {
  const { differences } = app.api.inspectArtifact(artifact);
  return [...new Set(differences.map((d) => (d.type === 'missingRow' ? `o${d.row}` : `s${d.row}`)))];
}

function scoreMarks(state) {
  const artifact = state.current?.event?.artifact;
  if (!artifact) return;
  const wrong = wrongRows(artifact);
  const marks = app.ui.marks[state.turn] ?? [];
  app.ui.found += wrong.filter((row) => marks.includes(row)).length;
  app.ui.hidden += wrong.length;
}

export function toggleMark(turn, row) {
  const marks = new Set(app.ui.marks[turn] ?? []);
  if (marks.has(row)) marks.delete(row);
  else marks.add(row);
  app.ui.marks = { [turn]: [...marks] };
  saveUi();
  return marks.has(row);
}
