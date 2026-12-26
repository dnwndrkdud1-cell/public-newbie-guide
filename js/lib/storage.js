// 브라우저 저장소. 막혀 있거나 가득 차도 게임은 계속되고, 실패는 숨기지 않고 돌려준다.

export function createStorage(area, backend = pickBackend()) {
  const key = (name) => `nodap.v1.${area}.${name}`;
  const get = (name) => {
    try { return backend?.getItem(key(name)) ?? null; } catch { return null; }
  };
  const set = (name, value) => {
    try {
      if (!backend) return { ok: false, reason: 'blocked' };
      if (value === null) backend.removeItem(key(name));
      else backend.setItem(key(name), value);
      return { ok: true };
    } catch (error) {
      return { ok: false, reason: error?.name === 'QuotaExceededError' ? 'full' : 'blocked' };
    }
  };

  return {
    key,
    /** 새 저장을 쓰기 전에 직전 저장을 한 벌 남긴다. 저장 중에 꺼져도 한 턴 전으로 돌아갈 수 있다. */
    save(text) {
      const before = get('save');
      if (before && before !== text) {
        const kept = set('backup', before);
        if (!kept.ok) set('backup', null); // 자리가 모자라면 새 저장이 먼저다
      }
      const result = set('save', text);
      return result.ok && get('save') !== text ? { ok: false, reason: 'blocked' } : result;
    },
    read: () => ({ current: get('save'), backup: get('backup') }),
    /** 다른 글로 되살린 직후에 부른다. 깨진 글을 그대로 두면 다음 저장 때 멀쩡한 예비본을 밀어낸다. */
    repair: (text) => set('save', text),
    clear() { set('save', null); set('backup', null); },
    readJson(name, fallback) {
      try { return { ...fallback, ...JSON.parse(get(name) ?? '{}') }; } catch { return { ...fallback }; }
    },
    writeJson: (name, value) => set(name, JSON.stringify(value))
  };
}

function pickBackend() {
  try {
    const probe = 'nodap.probe';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch (error) {
    // 가득 찬 저장소는 읽기는 되므로 그대로 쓰고, 막힌 저장소만 포기한다.
    if (error?.name === 'QuotaExceededError') return localStorage;
    return null;
  }
}
