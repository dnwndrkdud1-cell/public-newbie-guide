// 저장과 불러오기, 상태 검사.

import { DIFFICULTIES, LIMITS, MODES, TOTAL_TURNS } from '../data/balance.js';
import { ENDING_BY_ID } from '../data/endings.js';
import { ENGINE_VERSION, SAVE_FORMAT, SCHEMA_VERSION } from './version.js';
import { requireState } from './engine.js';
import { resimulate } from './replay.js';
import { fingerprint } from './rng.js';
import { deepFreeze } from './util.js';
import { EngineError, fail } from './errors.js';

export function serialize(input) {
  const state = requireState(input);
  const body = JSON.stringify(state);
  return JSON.stringify({ format: SAVE_FORMAT, schemaVersion: SCHEMA_VERSION, engineVersion: ENGINE_VERSION, checksum: fingerprint(body), state });
}

export function deserialize(text) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    fail('CORRUPT_SAVE', { reason: 'JSON 형식이 아님' });
  }
  if (file === null || typeof file !== 'object' || file.format !== SAVE_FORMAT || file.state === null || typeof file.state !== 'object') {
    fail('CORRUPT_SAVE', { reason: '이 게임의 저장 파일이 아님' });
  }
  if (file.schemaVersion !== SCHEMA_VERSION || file.state.schemaVersion !== SCHEMA_VERSION) {
    fail('UNSUPPORTED_SCHEMA', { found: file.schemaVersion ?? null, supported: SCHEMA_VERSION });
  }
  const body = JSON.stringify(file.state);
  if (fingerprint(body) !== file.checksum) fail('CORRUPT_SAVE', { reason: '체크섬 불일치' });
  const { ok, problems } = validateState(file.state);
  if (!ok) fail('CORRUPT_SAVE', { reason: '상태 검사 실패', problems });

  // 같은 엔진이면 처음부터 다시 돌려 기록과 상태가 맞는지 본다. 체크섬까지 고친 파일도 여기서 걸린다.
  if (file.state.engineVersion === ENGINE_VERSION) {
    let again;
    try {
      again = resimulate(deepFreeze(JSON.parse(body)));
    } catch (error) {
      if (!(error instanceof EngineError)) throw error;
      fail('CORRUPT_SAVE', { reason: '기록을 다시 돌릴 수 없음', code: error.code });
    }
    if (JSON.stringify(again) !== body) fail('CORRUPT_SAVE', { reason: '기록과 상태가 다름' });
    return again;
  }
  return deepFreeze(file.state);
}

/** 상태의 모양과 범위를 검사한다. 문제를 모두 모아 돌려준다. */
export function validateState(state) {
  const problems = [];
  const check = (ok, text) => {
    if (!ok) problems.push(text);
  };
  const inRange = (value, max, name) => check(typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max, `${name} 범위 벗어남: ${value}`);
  try {
    check(state.schemaVersion === SCHEMA_VERSION, '스키마 버전');
    check(typeof state.seed === 'string' && state.seed.length >= 1 && state.seed.length <= 64, '시드');
    const D = DIFFICULTIES.find((d) => d.id === state.difficulty);
    const M = MODES.find((m) => m.id === state.mode);
    check(D, '난이도');
    check(M, '모드');
    check(['assign', 'decision', 'ended'].includes(state.phase), '단계');
    check(Number.isInteger(state.turn) && state.turn >= 0 && state.turn <= TOTAL_TURNS, '턴');
    if (state.turn > 0) {
      check(state.week === Math.ceil(state.turn / 3), '주차');
      check(state.slot === ((state.turn - 1) % 3) + 1, '요일');
    }
    check(state.deck.length === 10 && new Set(state.deck).size === 10, '덱 10장');
    check(state.offered.every((id) => state.deck.includes(id)), '배정 후보');

    inRange(state.lead.stamina, 100, '팀장 체력');
    inRange(state.lead.ap, D ? D.ap : 12, '행동 포인트');
    inRange(state.lead.hoursThisWeek, 100, '이번 주 시간');
    for (const [key, value] of Object.entries(state.dept)) inRange(value, LIMITS[key] ?? 100, key);
    for (const m of state.team) {
      for (const [key, value] of Object.entries(m.stats)) inRange(value, 100, `${m.memberId}.${key}`);
      for (const key of ['habit', 'insight', 'fit']) inRange(m[key], 100, `${m.memberId}.${key}`);
      check((m.status === 'left') === (m.leftTurn !== null), `${m.memberId} 상태`);
    }
    for (const [key, value] of Object.entries(state.work)) check(Number.isInteger(value) && value >= 0, `work.${key}: ${value}`);
    for (const [key, value] of Object.entries(state.kinds)) inRange(value.fix, 1, `kinds.${key}`);
    check(state.work.escaped + state.work.caught === state.work.errors, '오류 합계');
    check(state.dept.backlog === Math.round(state.dept.backlog), '미처리는 정수');

    check(state.history.length === state.log.length, '기록 길이');
    check(state.history.every((h, i) => h.turn === i + 1 && h.choiceId === state.log[i].decision.choiceId), '기록 순서');
    check(state.phase === 'assign' ? state.team.length === 0 : state.team.length >= 1, '팀');
    check((state.phase === 'decision') === (state.current !== null), '현재 상황');
    check((state.phase === 'ended') === (state.ending !== null), '엔딩');
    if (state.ending) check(state.ending.id in ENDING_BY_ID, '엔딩 ID');
    for (const i of state.issues) check((i.status === 'open') === (i.closedTurn === null), `${i.id} 상태`);

    const walk = (value, path) => {
      if (value === undefined || typeof value === 'function' || (typeof value === 'number' && !Number.isFinite(value))) problems.push(`허용되지 않는 값: ${path}`);
      else if (value !== null && typeof value === 'object') for (const key of Object.keys(value)) walk(value[key], `${path}.${key}`);
    };
    walk(state, 'state');
  } catch (error) {
    problems.push(`상태의 모양이 다름: ${error.message}`);
  }
  return { ok: problems.length === 0, problems };
}
