// 엔진 오류. message는 화면에 그대로 보여 줄 수 있는 한국어 문장이다.

const MESSAGES = {
  INVALID_SEED: '시드는 정수이거나 1~64자 문자열이어야 합니다.',
  INVALID_DIFFICULTY: '없는 난이도입니다.',
  INVALID_MODE: '없는 모드입니다.',
  INVALID_STATE: '게임 상태를 읽을 수 없습니다. 엔진이 만든 상태를 그대로 넘겨 주세요.',
  WRONG_PHASE: '지금 단계에서는 할 수 없는 일입니다.',
  GAME_OVER: '이미 끝난 게임입니다.',
  INVALID_ASSIGNMENT: '배정 목록의 형태가 올바르지 않습니다.',
  TEAM_SIZE: '배정 인원수가 맞지 않습니다.',
  UNKNOWN_CANDIDATE: '없는 후보입니다.',
  UNKNOWN_CONTEXT: '없는 업무입니다.',
  CANDIDATE_NOT_OFFERED: '이번 판에서 배정할 수 없는 후보입니다.',
  DUPLICATE_CANDIDATE: '같은 후보를 두 번 배정할 수 없습니다.',
  CONTEXT_CAPACITY: '한 업무에는 최대 2명까지 배정할 수 있습니다.',
  UNKNOWN_CHOICE: '이번 턴에 없는 선택입니다.',
  INSUFFICIENT_AP: '이번 주 행동 포인트가 부족합니다.',
  CHOICE_UNAVAILABLE: '지금은 고를 수 없는 선택입니다.',
  INVALID_TURN: '되돌아갈 수 없는 턴입니다.',
  UNKNOWN_POLICY: '없는 자동 전략입니다.',
  INVALID_ARTIFACT: '합성 자료의 형태가 올바르지 않습니다.',
  REVIEW_REQUIRED: '검수를 먼저 해야 합니다.',
  APPROVAL_REQUIRED: '승인을 먼저 받아야 합니다.',
  REAPPROVAL_REQUIRED: '승인 뒤에 내용이 바뀌었습니다. 다시 승인받아야 합니다.',
  CORRUPT_SAVE: '저장 파일이 손상되었거나 수정되어 불러올 수 없습니다.',
  UNSUPPORTED_SCHEMA: '이 엔진이 지원하지 않는 버전의 저장 파일입니다.'
};

export const ERROR_CODES = Object.freeze(Object.keys(MESSAGES));

export class EngineError extends Error {
  constructor(code, details = null, message = null) {
    super(message ?? MESSAGES[code] ?? code);
    this.name = 'EngineError';
    this.code = code;
    this.details = details;
  }
}

export function fail(code, details = null, message = null) {
  throw new EngineError(code, details, message);
}

/** 예외 대신 결과 객체가 편한 화면 코드를 위한 감싸개. 엔진 오류가 아닌 예외는 그대로 던진다. */
export function safeCall(fn, ...args) {
  try {
    return { ok: true, value: fn(...args) };
  } catch (error) {
    if (!(error instanceof EngineError)) throw error;
    return { ok: false, error: { code: error.code, message: error.message, details: error.details } };
  }
}
