export const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

/** 소수 둘째 자리까지. 상태에 긴 소수가 쌓이지 않게 한다. */
export const round2 = (x) => Math.round(x * 100) / 100;
export const round1 = (x) => Math.round(x * 10) / 10;

export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const mean = (list) => (list.length ? sum(list) / list.length : 0);

/** 분모가 0일 때 정해진 값을 주는 퍼센트(소수 1자리) */
export const percent = (part, whole, ifEmpty) => (whole > 0 ? round1((part / whole) * 100) : ifEmpty);

export function deepFreeze(value) {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const key of Object.keys(value)) deepFreeze(value[key]);
  return value;
}

// ── 한국어 조사 ─────────────────────────────────────────────
// 별칭이 '뉴비017'처럼 숫자로 끝나므로 숫자를 읽는 소리까지 따져야 조사가 맞는다.

const DIGIT_BATCHIM = { 0: 'ㅇ', 1: 'ㄹ', 2: '', 3: 'ㅁ', 4: '', 5: '', 6: 'ㄱ', 7: 'ㄹ', 8: 'ㄹ', 9: '' };

function finalSound(word) {
  const last = word[word.length - 1];
  if (last in DIGIT_BATCHIM) return DIGIT_BATCHIM[last];
  const code = word.charCodeAt(word.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const index = (code - 0xac00) % 28;
    return index === 0 ? '' : index === 8 ? 'ㄹ' : 'x';
  }
  return '';
}

/** josa('뉴비017', '이/가') → '뉴비017이' */
export function josa(word, pair) {
  const [withFinal, without] = pair.split('/');
  const sound = finalSound(word);
  if (withFinal === '으로') return word + (sound === '' || sound === 'ㄹ' ? '로' : '으로');
  return word + (sound === '' ? without : withFinal);
}

/** 닫는 따옴표 뒤에 붙일 조사만. particle('팀장 직접 처리', '이었습니다/였습니다') → '였습니다' */
export function particle(word, pair) {
  const spoken = word.replace(/[^가-힣0-9]+$/, '');   // 끝의 문장부호는 읽지 않는다
  return josa(spoken, pair).slice(spoken.length);
}

/** '{n:이/가} {desk}에서' 형태의 틀을 채운다. 값이 없는 자리는 오류로 드러낸다. */
export function fill(template, values) {
  return template.replace(/\{([^{}:]+)(?::([^{}]+))?\}/g, (_, key, pair) => {
    const value = values[key];
    if (value === undefined || value === null) throw new Error(`문장 틀에 값이 없습니다: {${key}} in "${template}"`);
    return pair ? josa(String(value), pair) : String(value);
  });
}
