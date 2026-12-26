// 여러 화면이 같이 쓰는 조각: 상태줄, 도장, 결재란, 인물 메모, 이력서, 원본 대조표, 선택지
import { app, toggleMark, wrongRows } from './app.js';
import { art, ask, h, sr } from './lib/dom.js';
import { coffee, emptySeat, handCircle, newbie } from './art.js';

export const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('ko-KR');
export const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
export const DAYS = ['', '월요일', '수요일', '금요일'];

// 계약서 8장의 숫자. 엔진이 값으로 내보내지 않아 여기에 적고, 엔진과 같은지는 tests/suites/rules.mjs가 확인한다.
export const WIN_SCORE = 65; // 12주를 채우고 종합 점수가 이만큼이면 승리
export const CRITICAL_LIMIT = 3; // 끝내지 못한 중대사고가 이만큼 쌓이면 운영이 끝난다
const GROWTH_KEYS = ['practice', 'review', 'security', 'efficacy', 'feedback', 'help'];

// ── 수치의 경고 수준 ────────────────────────────────────────

export function levelOf(key, value) {
  const m = app.api.METRICS[key];
  if (!m || (!m.watch && !m.danger)) return 'ok';
  const bad = m.better === 'high' ? (limit) => value <= limit : (limit) => value >= limit;
  return bad(m.danger) ? 'danger' : bad(m.watch) ? 'watch' : 'ok';
}
const LEVEL_WORD = { ok: '', watch: '주의', danger: '위험' };

// ── 상태줄 ──────────────────────────────────────────────────

function criticalStrip({ work, phase }) {
  const left = CRITICAL_LIMIT - work.criticalOpen;
  if (!work.criticalOpen) return null;
  return h('p', { class: `flag critical${left < 2 ? ' danger' : ''}` },
    h('b', null, `중대사고 ${work.criticalOpen}${left < 0 ? '' : `/${CRITICAL_LIMIT}`}건`),
    left <= 0 ? ' 운영이 멈췄습니다.' : phase !== 'ended' && [ // 다른 까닭으로 끝난 뒤에는 건수만 남긴다
      left > 1 ? ` ${CRITICAL_LIMIT}건이 되면 운영이 멈춥니다.` : ' 하나만 더 쌓이면 운영이 멈춥니다.',
      h('span', null, ' 비상 사건을 안전하게 마무리하거나 나간 자료를 다시 검토하면 줄어듭니다.')]);
}

export function hud(game) {
  const { lead, dept } = game;
  const cell = (key, label, value, { unit = '', max = 100, extra = null, icon = null } = {}) => {
    const level = levelOf(key, value);
    const m = app.api.METRICS[key];
    return h('div', { class: `hud-cell ${level}`, 'data-metric': key, title: m?.help },
      icon && art(icon, 'hud-icon'),
      h('dt', null, label),
      h('dd', null, h('b', null, fmt(Math.round(value))), unit && h('small', null, unit), LEVEL_WORD[level] && h('em', null, LEVEL_WORD[level])),
      h('span', { class: 'meter', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(2, Math.min(100, (value / max) * 100))}%` })),
      extra);
  };
  const pips = Array.from({ length: lead.apMax }, (_, i) => h('i', { class: i < lead.ap ? 'on' : '' }));
  return [h('dl', { class: 'hud', 'aria-label': '팀장과 부서 상태' },
    cell('stamina', '팀장 체력', lead.stamina, { icon: coffee(lead.stamina) }),
    h('div', { class: 'hud-cell', 'data-metric': 'ap', title: '월요일마다 다시 채워집니다. 남기면 주말에 체력이 회복됩니다.' },
      h('dt', null, '이번 주 행동'), h('dd', null, h('b', null, lead.ap), h('small', null, `/${lead.apMax}`)),
      h('span', { class: 'pips', 'aria-hidden': 'true' }, pips)),
    cell('backlog', '미처리', dept.backlog, { unit: '건', max: 40 }),
    cell('trust', '팀 신뢰', dept.trust),
    cell('accuracy', '정확성', dept.accuracy),
    cell('timeliness', '납기', dept.timeliness),
    cell('complaintRisk', '민원 위험', dept.complaintRisk),
    cell('breachRisk', '위반 위기', dept.breachRisk)), criticalStrip(game)];
}

// ── 도장과 결재란 ───────────────────────────────────────────

export const STAMP_WORD = { success: '완료', partial: '보완', fail: '꼬임' };

/** 결정 하나가 도장 하나. 팀장 체력이 낮을수록 잉크가 흐리다. */
export function stamp(entry, { big = false } = {}) {
  const ink = 0.45 + 0.55 * Math.min(1, Math.max(0, entry.after.stamina) / 70);
  const tilt = ((entry.turn * 37) % 23) - 13;
  return h('span', { class: `stamp ${entry.outcome}${big ? ' big' : ''}`, style: `--press:${Math.round(ink * 100)}%;--tilt:${tilt}deg` }, STAMP_WORD[entry.outcome]);
}

/** 체력이 남았어도 일이 꼬이거나 운영이 끝난 날에는 웃지 않는다. */
export const sober = (stamina) => (stamina >= 65 ? 'worry' : null);
/** 결말에 어울리는 팀장 얼굴 */
export const endingMood = ({ ending, lead }) => (ending?.type === 'victory' ? 'spark' : ending?.type === 'failure' ? sober(lead.stamina) : null);

/** 이번 주 결재란: 월·수·금 세 칸 */
export function approvalBox(game, week, { landing = null } = {}) {
  const cells = [1, 2, 3].map((slot) => {
    const entry = game.log.find((l) => l.week === week && l.slot === slot);
    const now = game.phase === 'decision' && game.week === week && game.slot === slot && !entry;
    return h('td', { class: now ? 'now' : '' },
      entry ? stamp(entry) : now ? h('span', { class: 'waiting' }, '결정 전') : sr('아직'),
      entry && landing === entry.turn && h('span', { class: 'landing', 'aria-hidden': 'true' }));
  });
  return h('table', { class: 'approval' },
    h('caption', { class: 'sr-only' }, `${week}주차 결재란`),
    h('tbody', null,
      h('tr', null, h('th', { rowspan: '2', scope: 'rowgroup', class: 'side' }, '결재'), ['월', '수', '금'].map((d) => h('th', { scope: 'col' }, d))),
      h('tr', null, cells)));
}

/** 출근부: 12주 × 월수금. 6주씩 두 장이라 좁은 화면에서도 옆으로 밀지 않고 다 보인다. */
export function attendance(game) {
  const half = (weeks) => h('table', { class: 'attendance' },
    h('caption', { class: 'sr-only' }, `${weeks[0]}~${weeks.at(-1)}주차 도장`),
    h('thead', null, h('tr', null, h('td', null), weeks.map((w) => h('th', { scope: 'col' }, w, sr('주차'))))),
    h('tbody', null, [1, 2, 3].map((slot) => h('tr', null, h('th', { scope: 'row' }, DAYS[slot][0]), weeks.map((w) => {
      const entry = game.log.find((l) => l.week === w && l.slot === slot);
      return h('td', { class: w % 4 === 0 ? 'month-end' : '' }, entry ? stamp(entry) : [h('span', { class: 'none', 'aria-hidden': 'true' }, '·'), sr('기록 없음')]);
    })))));
  return h('section', { class: 'doc attendance-doc', 'aria-labelledby': 'attendance-title' },
    h('h2', { id: 'attendance-title' }, '출근부', h('small', null, '도장이 흐린 날은 팀장 체력이 낮았던 날입니다.')),
    h('div', { class: 'halves' }, half([1, 2, 3, 4, 5, 6]), half([7, 8, 9, 10, 11, 12])));
}

/** 건너뛴 단계. 엔진은 오류 코드로 알려 주므로 화면에서는 우리말로 바꾼다. */
const SKIPPED = { REVIEW_REQUIRED: '검수를 건너뛰었습니다.', APPROVAL_REQUIRED: '승인을 받지 않고 보냈습니다.', REAPPROVAL_REQUIRED: '승인 뒤에 바뀐 내용을 다시 승인받지 않고 보냈습니다.' };
export const skipped = (entry) => entry.violation && h('strong', { class: 'violation' }, SKIPPED[entry.violation] ?? '정해진 순서를 건너뛰었습니다.');

// ── 사람 ────────────────────────────────────────────────────

/** 겉으로 드러난 성장만 다섯 단계로. 정확한 수치는 보여 주지 않는다. */
export function growthStage(member) {
  const gained = GROWTH_KEYS.reduce((a, k) => a + member.stats[k] - member.startStats[k], 0) / GROWTH_KEYS.length;
  return gained < 2 ? 0 : gained < 6 ? 1 : gained < 11 ? 2 : gained < 17 ? 3 : 4;
}
const STAGE_WORD = ['새싹 준비 중', '첫 잎', '자라는 중', '무성함', '꽃 피움'];

export function moodOf(member) {
  const { burnout, load, efficacy } = member.stats;
  if (burnout >= 82) return 'out';
  if (burnout >= 58) return 'tired';
  if (load >= 78 || efficacy < 34) return 'worry';
  if (efficacy >= 68) return 'sure';
  return 'calm';
}

export function figure(member, { mood = null, label = null } = {}) {
  if (member.status !== 'active') return art(emptySeat(label ?? `${member.alias} 자리 비움`), 'figure');
  return art(newbie(member.nickname, { mood: mood ?? moodOf(member), growth: growthStage(member), wilt: member.stats.burnout >= 70, label }), 'figure');
}

/** 숨은 능력은 아는 만큼 범위로만 보인다. */
export function memo(game, view, { full = false } = {}) {
  const member = game.team.find((t) => t.memberId === view.memberId);
  const row = (key) => {
    const s = view.stats[key];
    const level = s.known ? levelOf(key, s.value) : 'ok';
    return h('tr', { class: level },
      h('th', { scope: 'row', title: app.api.METRICS[key].help }, s.label),
      h('td', { class: 'range-cell' }, h('span', { class: `range${s.known ? ' known' : ''}`, 'aria-hidden': 'true' }, h('i', { style: `left:${s.min}%;width:${Math.max(2.5, s.max - s.min)}%` }))),
      h('td', { class: 'num' }, s.known ? s.value : `${s.min}~${s.max}`, LEVEL_WORD[level] && h('em', null, LEVEL_WORD[level])));
  };
  const seen = view.observations.slice().reverse();
  return h('section', { class: 'memo', 'aria-label': `${view.alias} 인물 메모` },
    h('header', null,
      h('h3', null, view.alias, h('small', null, `${view.nickname} · ${view.contextLabel}`)),
      h('p', null, `파악 정도: ${view.insightLabel} · 성장: ${STAGE_WORD[growthStage(member)]}`)),
    view.warning && h('p', { class: `flag ${view.warning.level}` }, h('b', null, view.warning.level === 'danger' ? '위험 ' : '주의 '), view.warning.text),
    h('div', { class: 'memo-cols' },
      h('table', { class: 'stats' }, h('caption', { class: 'sr-only' }, '팀장이 아는 만큼의 능력 추정'), h('tbody', null, ['load', 'burnout', ...GROWTH_KEYS].map(row))),
      h('div', { class: 'seen' },
        h('h4', null, '직접 본 것'),
        view.habitNote && h('p', { class: 'habit' }, view.habitNote),
        seen.length ? h('ul', null, seen.slice(0, full ? 5 : 3).map((o) => h('li', null, h('small', null, `${o.week}주차`), o.text))) : h('p', { class: 'muted' }, '아직 없습니다. 면담하거나 일하는 순서를 지켜보면 칸이 좁아집니다.'))));
}

const EVIDENCE = { project: '프로젝트', course: '과정', record: '기록' };

export function resume(c, { assigned = false, extra = null } = {}) {
  const list = (items) => h('ul', null, items.map((t) => h('li', null, t)));
  return h('article', { class: 'doc resume', 'aria-label': `${c.alias} 이력서` },
    h('header', { class: 'resume-head' },
      h('div', { class: 'photo' }, art(newbie(c.nickname, { mood: 'calm', growth: 0, viewBox: '0 0 120 138' })), h('small', null, '사진 대신 사무용품')),
      h('div', null,
        h('h3', { class: 'spaced' }, '이력서'),
        h('p', { class: 'who' }, h('b', null, c.alias), ` ${c.nickname}`),
        h('p', null, `${c.profileLabel} · ${c.experienceLabel}`),
        h('p', null, `희망 업무: ${c.wish}`)),
      assigned && h('span', { class: 'stamp big fail assigned' }, '배정')),
    h('table', { class: 'form' }, h('tbody', null,
      h('tr', null, h('th', { scope: 'row' }, '자기소개'), h('td', null, c.intro)),
      h('tr', null, h('th', { scope: 'row' }, '증빙'), h('td', null, h('ul', null, c.evidence.map((e) => h('li', null, h('small', { class: 'tag' }, EVIDENCE[e.type]), h('b', null, e.title), h('br'), e.detail))))),
      h('tr', null, h('th', { scope: 'row' }, '숙련도', h('small', null, '자기평가')), h('td', null, h('ul', { class: 'skills' }, c.skills.map((s) => h('li', null,
        h('span', null, s.label), h('span', { class: 'dots', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= s.level ? 'on' : '' }))), h('small', null, `${s.level}/5 ${s.note}`)))))),
      h('tr', null, h('th', { scope: 'row' }, '장점'), h('td', null, list(c.strengths))),
      h('tr', null, h('th', { scope: 'row' }, '보완할 점'), h('td', null, list(c.weaknesses))),
      h('tr', null, h('th', { scope: 'row' }, '근무 습관'), h('td', null, list(c.habitClues))),
      h('tr', null, h('th', { scope: 'row' }, '학력'), h('td', null, c.education.text, h('small', { class: 'muted' }, ' · 점수에 반영하지 않음'))))),
    extra,
    h('p', { class: 'muted small' }, c.notice));
}

const RIPPLE = { issue: '남은 문제', synergy: '팀 조합', bottleneck: '병목', escalation: '번짐', people: '사람', discovery: '발견' };
/** 이 결정이 멀리 미친 일. 예전 결정에서 온 것이면 몇 주차의 결정인지 붙인다. */
export const rippleList = (entry) => h('ul', { class: 'ripples' }, entry.ripples.map((r) => h('li', null, h('b', null, r.ruleId === 'R10' ? '중대사고' : RIPPLE[r.type] ?? '영향'), r.text,
  r.originTurn && r.originTurn !== entry.turn && h('small', { class: 'muted' }, ` ${Math.ceil(r.originTurn / 3)}주차 결정에서`))));

/** 결정 하나로 달라진 수치 */
export function changeList(game, changes) {
  const who = (scope) => (scope === 'lead' ? '팀장' : scope === 'dept' ? '부서' : game.team.find((m) => m.memberId === scope)?.alias ?? '');
  return h('ul', { class: 'changes' }, changes.map((c) => h('li', { class: c.good ? 'good' : 'bad' },
    h('span', null, c.scope === 'lead' && c.label.startsWith('팀장') ? '' : `${who(c.scope)} `, c.label), h('b', null, signed(c.delta)), h('small', null, c.good ? '나아짐' : '나빠짐'))));
}

// ── 원본 대조표 ─────────────────────────────────────────────

const STAGE_LABEL = { draft: '초안', reviewed: '검수 끝', approved: '승인됨' };
const show = (v) => (v === null || v === '' ? h('span', { class: 'blank' }, '(빈칸)') : typeof v === 'number' ? v.toLocaleString('ko-KR') : v);

/**
 * 결정 전(reveal=false)에는 의심되는 줄을 직접 표시하고, 결과 화면에서 정답을 보여 준다.
 * 줄 수가 같은 표는 어느 쪽을 눌러도 같은 줄로 본다.
 */
export function artifactView(artifact, { turn, reveal = false }) {
  const paired = artifact.original.length === artifact.submitted.length;
  const wrong = reveal ? wrongRows(artifact) : [];
  const marks = () => app.ui.marks[turn] ?? [];
  const rowKey = (side, r) => (paired ? `s${r}` : `${side}${r}`);

  const table = (side, title, note, rows) => h('table', { class: `sheet ${side === 'o' ? 'original' : 'submitted'}`, 'data-side': side },
    h('caption', null, title, h('small', null, note)),
    h('thead', null, h('tr', null, h('th', { scope: 'col', class: 'mark' }, reveal ? '판정' : '의심'), artifact.columns.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', null, rows.map((row, r) => {
      const key = rowKey(side, r);
      const bad = wrong.includes(key);
      const marked = marks().includes(key);
      const mark = reveal
        ? h('span', { class: 'verdict' }, bad ? (paired ? '다름' : side === 'o' ? '빠짐' : '추가') : '')
        : h('button', { type: 'button', class: 'mark-btn', 'aria-pressed': String(marked), 'data-row': key, 'aria-label': `${r + 1}번째 줄이 의심됨`, onclick: () => press(key) });
      return h('tr', { class: [bad && 'wrong', marked && 'marked'].filter(Boolean).join(' '), 'data-key': key, onclick: reveal ? null : (e) => { if (!e.target.closest('button')) press(key); } }, h('td', { class: 'mark' }, mark), row.map((v) => h('td', { class: typeof v === 'number' ? 'num' : '' }, show(v))));
    })));

  function press(key) {
    const on = toggleMark(turn, key);
    box.querySelectorAll(`[data-key="${key}"]`).forEach((tr) => {
      tr.classList.toggle('marked', on);
      tr.querySelector('.mark-btn')?.setAttribute('aria-pressed', String(on));
    });
  }

  // 좁은 화면에서는 두 표를 같은 자리에서 번갈아 본다. 깜빡이면 다른 곳이 눈에 띈다.
  const flip = (side) => {
    box.dataset.show = side;
    box.querySelectorAll('.flip button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.side === side)));
  };
  const checks = h('ul', { class: 'checks', 'aria-label': '자동 대조' }, artifact.checks.map((c) => h('li', { class: c.same ? 'same' : 'diff' },
    h('b', null, c.label), c.same ? `${c.submitted} 같음` : `${c.original} → ${c.submitted} 다름`)));
  const box = h('section', { class: `artifact${reveal ? ' revealed' : ''}`, 'data-show': 's', 'aria-label': '합성 자료 대조' },
    h('header', null, h('h3', null, artifact.title), h('small', null, `합성 자료 · ${reveal && artifact.pipeline.needsReapproval ? '승인 뒤 내용이 바뀜' : STAGE_LABEL[artifact.pipeline.stage]}`)),
    h('div', { class: 'flip', role: 'group', 'aria-label': '번갈아 보기' },
      h('button', { type: 'button', 'data-side': 's', 'aria-pressed': 'true', onclick: () => flip('s') }, '제출본'),
      h('button', { type: 'button', 'data-side': 'o', 'aria-pressed': 'false', onclick: () => flip('o') }, '근거 원본')),
    h('div', { class: 'sheets' }, table('s', '제출본', '뉴비가 낸 자료', artifact.submitted), table('o', '근거 원본', '맞춰 볼 자료', artifact.original)),
    reveal ? checks : h('details', { class: 'auto-check' }, h('summary', null, '자동 대조 결과 보기'), checks));
  return box;
}

/** 결과 화면에서 내 눈이 얼마나 맞았는지. 표시하지 않았다고 나무라지 않는다. */
export function markVerdict(artifact, turn) {
  const wrong = wrongRows(artifact);
  const marks = app.ui.marks[turn] ?? [];
  if (!marks.length) return null;
  const hits = wrong.filter((w) => marks.includes(w)).length;
  const missed = wrong.length - hits;
  const extra = marks.length - hits;
  if (!hits) return '이번에는 다른 줄이었습니다. 의심하는 습관은 그대로 두셔도 됩니다.';
  if (missed) return `${extra ? `의심한 ${marks.length}줄 가운데 ${hits}줄이` : `의심한 ${hits}줄이`} 맞았습니다. 달라진 줄이 ${missed}개 더 있었습니다.`;
  if (extra) return `달라진 줄을 모두 찾았습니다. 함께 의심한 ${extra}줄은 직업병입니다.`;
  return `의심한 ${hits}줄이 모두 맞았습니다. 팀장님 눈은 아직 퇴근하지 않았습니다.`;
}

// ── 선택지 ──────────────────────────────────────────────────

const GROUP_ORDER = ['people', 'teach', 'system', 'work', 'rest', 'shortcut'];
const SAFETY = { unsafe: '안전하지 않음', safe: '안전 절차', neutral: null };

/** 번호에 동그라미를 치고 결재하는 선택 양식. 숫자키로 고르고 Enter로 결재한다. */
export function choiceForm({ title, hint, side, choices, onSubmit }) {
  const main = choices.filter((c) => c.featured);
  const groups = GROUP_ORDER.map((g) => choices.filter((c) => !c.featured && c.group === g)).filter((g) => g.length);
  const rest = groups.flat();
  const ordered = [...main, ...rest];

  const row = (c, i) => h('label', { class: `choice${c.available ? '' : ' blocked'}${c.safety === 'unsafe' ? ' unsafe' : ''}`, 'data-choice': c.id },
    h('input', { type: 'radio', name: 'choice', value: c.id, disabled: !c.available, onchange: pick }),
    h('span', { class: 'no', 'aria-hidden': 'true' }, i + 1, h('span', { html: handCircle() })),
    h('span', { class: 'label' }, c.label, c.targetAlias && c.kind === 'manage' && ['\u2060', face(c)], c.recommended && [' ', h('em', { class: 'pick' }, '추천')], SAFETY[c.safety] && [' ', h('em', { class: `safety ${c.safety}` }, SAFETY[c.safety])]),
    h('span', { class: 'ap' }, '행동 ', h('b', null, c.cost.ap)),
    h('span', { class: 'hours' }, c.cost.hours > 0 ? `${fmt(c.cost.hours)}시간` : '바로'),
    h('span', { class: `odds ${c.odds}` }, sr('전망 '), c.oddsLabel),
    c.available
      ? h('span', { class: 'trade' }, h('span', { class: 'gain' }, sr('얻는 것 '), c.gain), h('span', { class: 'risk' }, sr('치르는 것 '), c.risk))
      : h('span', { class: 'trade why-blocked' }, c.blockedReason));
  // 이름 옆의 작은 그림: 책상 위의 누구 이야기인지 바로 이어진다. 앞의 \u2060은 그림만 다음 줄로 떨어지지 않게 한다.
  const face = (c) => {
    const member = app.game.team.find((m) => m.memberId === c.targetId);
    return member && art(newbie(member.nickname, { mood: 'calm', growth: 0, viewBox: '0 0 120 138' }), 'face');
  };

  const button = h('button', { type: 'submit', class: 'btn primary', id: 'confirm', disabled: true }, '결재하고 진행');
  const chosen = h('p', { class: 'chosen', id: 'chosen' }, '번호를 하나 골라 주세요.');
  const form = h('form', { class: 'choices', onsubmit: submit },
    h('header', { class: 'panel-head' }, h('div', null, h('h2', { id: 'choice-title' }, title), h('p', { class: 'hint', id: 'choice-hint' }, hint)), side),
    h('fieldset', { 'aria-labelledby': 'choice-title', 'aria-describedby': 'choice-hint' },
      main.map((c, i) => row(c, i)),
      rest.length > 0 && h('details', { class: 'more' }, h('summary', null, `다른 방법 ${rest.length}가지 더 보기`),
        groups.map((g) => [h('h3', { class: 'group' }, g[0].groupLabel), g.map((c) => row(c, ordered.indexOf(c)))]))),
    h('div', { class: 'confirm-bar' }, chosen, button));

  const selected = () => ordered.find((c) => c.id === form.querySelector('input:checked')?.value);

  function pick() {
    const c = selected();
    button.disabled = !c;
    chosen.replaceChildren(...[h('b', null, `${ordered.indexOf(c) + 1}번 `), c.label, c.safety === 'unsafe' && h('strong', null, ' 안전하지 않은 선택')].filter(Boolean));
  }

  async function submit(event) {
    event.preventDefault();
    const c = selected();
    if (!c) return;
    if (c.safety === 'unsafe') {
      const answer = await ask({
        title: '확인 없이 넘기는 선택입니다',
        body: [h('p', { class: 'quote-line' }, c.label), h('p', null, `치르는 것: ${c.risk}`), h('p', null, '문제가 생기면 몇 주 뒤에 다시 돌아올 수 있습니다.')],
        actions: [{ label: '다시 고르기', value: 'back', kind: 'primary', focus: true }, { label: '그래도 결재', value: 'go', kind: 'danger' }]
      });
      if (answer !== 'go') return;
    }
    onSubmit(c);
  }

  /** 숫자키: 해당 번호를 고른다. 접혀 있던 목록이면 펼친다. */
  form.pickNumber = (n) => {
    const c = ordered[n - 1];
    const input = c?.available && form.querySelector(`input[value="${CSS.escape(c.id)}"]`);
    if (!input) return false;
    const fold = input.closest('details');
    if (fold) fold.open = true;
    input.checked = true;
    input.focus();
    input.closest('.choice').scrollIntoView({ block: 'nearest' });
    pick();
    return true;
  };
  return form;
}
