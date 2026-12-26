// 문장 돌려 쓰기. 같은 종류의 소식을 다시 전할 때는 준비한 문장을 다 쓸 때까지 다른 문장을 쓴다.

import { rand } from './rng.js';

/** key 종류의 다음 문장. 첫 문장은 시드로 정하고 그 뒤로는 차례대로 쓴다. */
export function nextLine(d, key, list) {
  const used = d.internal.told[key] ?? 0;
  d.internal.told = { ...d.internal.told, [key]: used + 1 };
  return list[(Math.floor(rand(d.seed, 'line', key) * list.length) + used) % list.length];
}
