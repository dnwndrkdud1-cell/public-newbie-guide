// 열쇠(key) 기반 난수.
//
// 순서대로 뽑는 난수기를 쓰면 결정 하나가 바뀔 때 이후 모든 운이 밀려서 "같은 운에서 결정만 바꾼"
// 비교가 불가능하다. 그래서 상태를 두지 않고 (시드, 턴, 용도)를 해시해서 그 자리의 운을 정한다.
// 정수 연산만 쓰므로 Node와 브라우저에서 값이 같다.

export function hash32(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** 0 이상 1 미만 */
export function rand(...keys) {
  return hash32(keys.join('|')) / 4294967296;
}

/** min 이상 max 이하 정수 */
export function randInt(min, max, ...keys) {
  return min + Math.floor(rand(...keys) * (max - min + 1));
}

export function pick(list, ...keys) {
  return list[Math.floor(rand(...keys) * list.length)];
}

/** 원본을 건드리지 않는 Fisher-Yates */
export function shuffled(list, ...keys) {
  const out = list.slice();
  const base = keys.join('|');
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand(base, i) * (i + 1));
    const t = out[i];
    out[i] = out[j];
    out[j] = t;
  }
  return out;
}

/** 기댓값이 x인 정수. 2.3이면 70%는 2, 30%는 3 */
export function stochasticRound(x, ...keys) {
  return Math.floor(x + rand(...keys));
}

/** 저장 체크섬과 합성 자료 지문에 쓰는 16자리 문자열. 보안용이 아니라 변경 감지용이다. */
export function fingerprint(text) {
  const a = hash32('a' + text).toString(16).padStart(8, '0');
  const b = hash32(text + 'b').toString(16).padStart(8, '0');
  return a + b;
}
