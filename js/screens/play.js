// 3. 팀장 데스크(관리 턴) · 4. 사건 처리 · 결정 직후의 처리 결과
import { app, advance, afterResult, decide, lastSituation, saveMeta } from '../app.js';
import { art, h, sr } from '../lib/dom.js';
import { clock, lead as leadFigure, papers } from '../art.js';
import { approvalBox, artifactView, changeList, choiceForm, DAYS, figure, fmt, hud, levelOf, markVerdict, memo, rippleList, skipped, sober, stamp, STAMP_WORD } from '../parts.js';

const PRESSURE = { easy: '여유', normal: '보통', tight: '빠듯함', flood: '넘침' };

function dayHead(game, sub) {
  const { week, slotLabel } = game.current;
  return h('header', { class: 'screen-head' }, h('div', null, h('h1', { tabindex: '-1' }, `${week}주차 ${slotLabel}`), h('p', null, sub)));
}

/** 첫 결정에서만 나오는 안내. 닫으면 다시 나오지 않는다. */
function guide() {
  if (app.meta.guideDone || app.game.turn !== 1) return null;
  const box = h('aside', { class: 'guide', 'aria-label': '처음 하는 분께' },
    h('p', null, h('b', null, '① 상황을 보고 ② 번호에 동그라미 ③ 결재.'), h('span', { class: 'for-keys' }, ' 숫자키와 Enter로도 됩니다.'), ' 행동은 월요일마다 다시 찹니다.'),
    h('button', { type: 'button', class: 'link', onclick: () => { app.meta.guideDone = true; saveMeta(); box.remove(); document.getElementById('main').focus(); } }, '알겠습니다'));
  return box;
}

// ── 팀장 데스크 ─────────────────────────────────────────────

function desk(game) {
  const s = game.current;
  const views = app.api.describeTeam(game);
  const wanted = app.ui.memberId;
  let open = views.find((v) => v.memberId === wanted && v.status === 'active') ?? views.find((v) => v.memberId === s.clue?.memberId) ?? views[0];
  const memoBox = h('div', { class: 'doc memo-doc', id: 'memo' });
  const showMemo = () => memoBox.replaceChildren(memo(game, open));

  const mates = game.team.map((m) => {
    const v = views.find((x) => x.memberId === m.memberId);
    return h('button', {
      type: 'button', class: `mate${v.warning ? ` ${v.warning.level}` : ''}`, 'data-member': m.memberId, 'aria-pressed': String(m.memberId === open.memberId), 'aria-controls': 'memo',
      onclick: (e) => {
        open = v;
        app.ui.memberId = m.memberId;
        e.currentTarget.parentElement.querySelectorAll('.mate').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
        showMemo();
        if (memoBox.getBoundingClientRect().top > innerHeight - 80) memoBox.scrollIntoView({ block: 'center' }); // 좁은 화면에서는 메모가 아래에 있다
      }
    },
    h('span', { class: 'stand' }, figure(m), art(papers(m.stats.load / 11), 'pile')),
    h('span', { class: 'plate' }, h('b', null, m.alias), h('small', null, v.contextLabel),
      m.status === 'active' ? h('small', { class: 'vitals' }, h('span', { class: levelOf('load', m.stats.load) === 'ok' ? '' : 'hot' }, `부하 ${Math.round(m.stats.load)}`), h('span', { class: levelOf('burnout', m.stats.burnout) === 'ok' ? '' : 'hot' }, `소진 ${Math.round(m.stats.burnout)}`)) : h('small', { class: 'vitals' }, '자리 비움')));
  });
  const at = game.team.findIndex((m) => m.memberId === s.clue?.memberId);
  const hour = { 1: [9, 5], 2: [11, 40], 3: [16, 50] }[s.slot];
  showMemo();

  return [
    h('section', { class: `stage${game.team.length > 3 ? ' four' : ''}`, style: `--n:${game.team.length};--at:${Math.max(0, at)}`, 'aria-label': '사무실' },
      h('div', { class: 'board' },
        h('h2', null, '오늘의 업무'),
        h('dl', null,
          h('div', null, h('dt', null, '새로 온 일'), h('dd', null, `${fmt(s.workload.arriving)}건`)),
          h('div', null, h('dt', null, '밀린 일'), h('dd', null, `${fmt(s.workload.backlog)}건`)),
          h('div', null, h('dt', null, '처리 여력'), h('dd', null, `${fmt(s.workload.capacity)}건`)),
          h('div', { class: 'mine' }, h('dt', null, '팀장 근무'), h('dd', null, `${fmt(game.lead.hoursThisWeek)}시간`))), // 팀장 그림이 없는 휴대전화에서만 보인다
        h('p', { class: `pressure ${s.workload.pressure}` }, h('b', null, PRESSURE[s.workload.pressure]), sr(' '), s.workload.text)),
      s.clue && h('p', { class: 'clue' }, h('b', null, '관찰'), s.clue.text),
      h('div', { class: 'mates', role: 'group', 'aria-label': '팀원. 누르면 인물 메모가 열립니다' }, mates),
      h('div', { class: 'boss' }, art(clock(...hour), 'wall-clock'), art(leadFigure({ stamina: game.lead.stamina, label: '팀장' }), 'figure'), h('span', { class: 'plate' }, h('b', null, '팀장'), h('small', null, `이번 주 ${fmt(game.lead.hoursThisWeek)}시간`)))),
    memoBox,
    teamRules(game)
  ];
}

/** 지금 작동 중인 팀 조합. 손볼 수 있는 병목과 부딪힘을 먼저 보여 준다. */
function teamRules(game) {
  const { synergies, bottlenecks } = app.api.activeRules(game);
  const rows = [
    ...bottlenecks.map((r) => ['병목', 'bad', r]),
    ...synergies.filter((r) => r.tone === 'minus').map((r) => ['부딪힘', 'bad', r]),
    ...synergies.filter((r) => r.tone !== 'minus').map((r) => ['잘 맞음', 'good', r])
  ].map(([word, tone, r]) => h('li', null, h('b', { class: tone }, word), h('p', null, h('strong', null, r.title), ' ', r.text)));
  if (!rows.length) return null;
  return h('section', { class: 'doc rules', 'aria-label': '팀 조합' },
    h('h2', null, '팀 조합'),
    h('ul', null, rows.slice(0, 3)),
    rows.length > 3 && h('details', null, h('summary', null, `나머지 ${rows.length - 3}가지`), h('ul', null, rows.slice(3))));
}

// ── 사건 ────────────────────────────────────────────────────

function eventPaper(game) {
  const e = game.current.event;
  const member = game.team.find((m) => m.memberId === e.memberId);
  const mood = e.crisis || e.severity === 3 ? 'oops' : ['sure', 'worry', 'calm', 'spark'][(game.turn + e.severity) % 4];
  return h('article', { class: `doc event sev${e.severity}${e.crisis ? ' crisis' : ''}` },
    h('header', { class: 'event-head' },
      h('div', null,
        h('p', { class: 'event-kind' }, h('b', { class: `sev s${e.severity}` }, e.severityLabel), e.categoryLabel, e.crisis && h('b', { class: 'sev s3' }, '비상')),
        h('h2', null, e.title))),
    e.origin && h('p', { class: 'origin' }, h('b', null, `${Math.ceil(e.origin.turn / 3)}주차 ${DAYS[((e.origin.turn - 1) % 3) + 1]} 결정에서 돌아온 일 `), e.origin.text), // 같은 주의 결정일 수도 있다
    h('div', { class: 'says' }, figure(member, { mood }), h('blockquote', null, h('p', null, e.quote), h('footer', null, `${member.alias} · ${app.api.describeTeam(game).find((v) => v.memberId === member.memberId).contextLabel}`))),
    h('p', { class: 'event-text' }, e.text),
    e.artifact && artifactView(e.artifact, { turn: game.turn }));
}

// ── 화면 ────────────────────────────────────────────────────

export function playScreen() {
  const { game } = app;
  const s = game.current;
  const isEvent = s.type === 'event';
  const form = choiceForm({
    title: isEvent ? '어떻게 처리할까요?' : '이번에는 무엇을 할까요?', side: approvalBox(game, s.week),
    hint: isEvent && s.event.artifact ? `남은 행동 ${game.lead.ap}. 자료에서 의심되는 줄을 먼저 표시해 보셔도 됩니다.` : `남은 행동 ${game.lead.ap}. 남기면 주말에 체력으로 돌아옵니다.`,
    choices: app.api.getChoices(game), onSubmit: (c) => decide(c.id)
  });
  const [scene, ...notes] = isEvent
    ? [eventPaper(game), s.clue && s.clue.memberId !== s.event.memberId && h('p', { class: 'side-clue' }, h('b', null, '한편 '), s.clue.text)]
    : desk(game);
  return {
    title: `${s.week}주차 ${s.slotLabel}`, form,
    node: h('div', { class: `play ${isEvent ? 'is-event' : 'is-desk'}` },
      hud(game),
      h('div', { class: 'play-cols' },
        h('div', { class: 'scene' }, dayHead(game, isEvent ? s.workload.text : s.headline.replace(/^\d+주차 .요일[.:]\s*/, '')), scene), // 날짜는 제목에 있다
        h('div', { class: 'doc decide' }, guide(), form),
        h('div', { class: 'notes' }, notes)))
  };
}

// ── 처리 결과 ───────────────────────────────────────────────

const REACT = { success: 'spark', partial: 'worry', fail: 'oops' };

export function resultScreen() {
  const { game } = app;
  const last = game.log.at(-1);
  const situation = lastSituation();
  const member = game.team.find((m) => m.memberId === last.memberId);
  const artifact = situation?.event?.artifact ?? null;
  const verdict = artifact && markVerdict(artifact, last.turn);
  const row = (label, body, cls = '') => h('tr', { class: cls }, h('th', { scope: 'row' }, label), h('td', null, body));
  const over = game.ending?.type === 'failure';
  const more = last.changes.length > 6;
  const nextLabel = { week: '주간보고 보기', ending: '근무 결과 통지서 받기' }[afterResult(game)] ?? `${DAYS[last.slot + 1]}로 넘어가기`;

  return {
    title: `처리 결과 ${last.outcomeLabel}`, landing: true,
    node: h('div', { class: `play result ${last.outcome}` },
      hud(game),
      h('div', { class: 'play-cols' },
        h('div', { class: 'scene' },
          h('header', { class: 'screen-head' }, h('div', null, h('h1', { tabindex: '-1' }, `${last.week}주차 ${DAYS[last.slot]} 처리 결과`), h('p', null, situation?.event?.title ?? last.decision.label))),
          h('article', { class: 'doc outcome' },
            h('div', { class: 'outcome-top' },
              h('p', { class: 'punch' }, last.result),
              h('div', { class: 'big-stamp' }, stamp(last, { big: true }), last.outcomeLabel !== STAMP_WORD[last.outcome] && h('span', null, last.outcomeLabel))),
            over && h('p', { class: 'flag danger over' }, h('b', null, '오늘로 운영이 끝났습니다. '), game.ending.reason),
            h('table', { class: 'form' }, h('caption', { class: 'sr-only' }, '처리 경과'), h('tbody', null,
              row('상황', last.situation, 'quiet'),
              row('결정', [last.decision.label, h('small', { class: 'muted' }, ` 행동 ${last.decision.ap}`)], 'quiet'),
              last.violation && row('위반', skipped(last)),
              row('왜', [h('p', null, last.why), last.factors.length > 0 && h('ul', { class: 'factors' }, last.factors.map((f) => h('li', { class: f.effect >= 0 ? 'good' : 'bad' }, h('b', null, f.effect >= 0 ? '도움 ' : '부담 '), f.label)))]),
              last.safetyPath.length > 0 && row('안전 절차', h('ol', { class: 'path' }, last.safetyPath.map((p) => h('li', null, p)))),
              last.ripples.length > 0 && row('번진 일', rippleList(last)),
              row('다음 행동', h('p', { class: 'next-line' }, last.next)))))),
        h('aside', { class: 'doc after', 'aria-label': '달라진 것' },
          h('header', { class: 'panel-head' }, h('div', null, h('h2', null, '달라진 것'), h('p', { class: 'hint' }, '이 결정으로 바로 바뀐 값입니다.')), approvalBox(game, last.week, { landing: last.turn })),
          member && h('div', { class: 'react' }, figure(member, { mood: REACT[last.outcome] }), art(leadFigure({ stamina: last.after.stamina, mood: over || last.outcome === 'fail' ? sober(last.after.stamina) : null }), 'figure')),
          last.changes.length ? changeList(game, last.changes.slice(0, 6)) : h('p', { class: 'muted' }, '눈에 띄게 달라진 것은 없습니다. 그런 날도 있습니다.'),
          more && h('details', null, h('summary', null, `나머지 ${last.changes.length - 6}개`), changeList(game, last.changes.slice(6))),
          h('div', { class: 'confirm-bar' }, h('button', { type: 'button', class: 'btn primary big', id: 'next', onclick: advance }, nextLabel))),
        h('div', { class: 'notes' }, artifact && h('div', { class: 'doc answer' },
          h('p', { class: 'flaw' }, h('b', null, '정답 '), artifact.flaw.explain), verdict && h('p', { class: 'mark-verdict' }, verdict),
          artifactView(artifact, { turn: last.turn, reveal: true })))))
  };
}
