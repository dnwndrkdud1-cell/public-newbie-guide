// 화면 조각을 만드는 작은 도우미. 엔진과 저장 파일에서 온 글자는 모두 textContent로 넣는다.

const PROPS = new Set(['value', 'checked', 'disabled', 'selected', 'open', 'hidden']);

/** h('p', { class: 'x', onclick }, '글', 자식) → 요소. html은 art.js가 만든 그림에만 쓴다. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'html') el.innerHTML = value;
    else if (key === 'class') el.className = value;
    else if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (PROPS.has(key)) el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  add(el, kids);
  return el;
}

export function add(el, kids) {
  for (const kid of [kids].flat(4)) {
    if (kid === null || kid === undefined || kid === false || kid === '') continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

/** 그림 한 장. svg 문자열은 art.js의 결과만 넘긴다. */
export const art = (svg, cls = '') => h('span', { class: `art-box ${cls}`.trim(), html: svg });
export const sr = (text) => h('span', { class: 'sr-only' }, text);

let liveTimer = 0;
/** 화면낭독기에 알린다. 같은 문장이 이어져도 다시 읽도록 비웠다가 넣는다. */
export function announce(text) {
  const live = document.getElementById('live');
  live.textContent = '';
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => { live.textContent = text; }, 60);
}

/** 급하게 두 번 누른 것의 두 번째인가. 새 화면이 나오자마자 같은 자리에 떨어진 누름은 그 화면을 보고 한 것이 아니다. */
export const bounced = (event, shownAt) => event?.detail > 1 && event.timeStamp - shownAt < 400;

/** 확인 창. 고른 단추의 value를 돌려주고, Esc나 닫기는 null이다. */
export function ask({ title, body, actions, wide = false }) {
  return new Promise((resolve) => {
    const from = document.activeElement;
    const shownAt = performance.now();
    const box = h('dialog', { class: wide ? 'dialog wide' : 'dialog', 'aria-labelledby': 'dialog-title' },
      h('h2', { id: 'dialog-title', tabindex: '-1' }, title),
      h('div', { class: 'dialog-body' }, body),
      h('div', { class: 'dialog-actions' }, actions.map((a) =>
        h('button', { type: 'button', class: `btn ${a.kind ?? 'plain'}`, 'data-value': a.value, onclick: (e) => bounced(e, shownAt) || done(a.value) }, a.label))));
    let finished = false;
    function done(value) {
      if (finished) return;
      finished = true;
      box.close();
      box.remove();
      if (from?.isConnected) from.focus();
      resolve(value);
    }
    box.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
    document.body.append(box);
    box.showModal();
    const first = actions.findIndex((a) => a.focus);
    box.querySelectorAll('.dialog-actions button')[Math.max(0, first)]?.focus();
    if (box.scrollHeight > box.clientHeight) { // 화면보다 긴 창은 맨 아래 단추가 아니라 제목부터 보인다
      box.querySelector('h2').focus();
      box.scrollTop = 0;
    }
  });
}

export function saveFile(name, data, type) {
  const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  const link = h('a', { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const safeName = (text) => String(text).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').slice(0, 40).trim() || '이름없음';
