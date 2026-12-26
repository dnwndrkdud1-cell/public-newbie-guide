// 등장인물과 소품 그림. 뉴비는 닉네임(색 + 사무용품)대로 그린다.
// 사람의 성별·나이·외모를 그리지 않기 위한 선택이다. 모든 값은 이 파일 안의 표에서만 나온다.

const NAVY = '#1F2A64';
const PAPER = '#FFFDF8';
const TINT = '#E8EBF5';
const AMBER = '#E39A1F';
const SEAL = '#B3261E';
const LEAF = '#6FA352';

const COLORS = {
  '파란': '#5B87D6', '노란': '#F4C93F', '초록': '#62AB6C', '하얀': '#FFFFFF', '검은': '#434753',
  '보라': '#A08AD0', '분홍': '#F3AFC0', '주황': '#F09A4F', '하늘색': '#9BD0EF', '연두색': '#B7D86A',
  '남색': '#3C4C8F', '은색': '#CBD0D9', '베이지': '#E9D9BC', '회색': '#A9ADB6', '민트색': '#9BDCC8',
  '청록색': '#3D9A9C', '살구색': '#F8C8A2', '갈색': '#A67A55', '빨간': '#E0665C', '투명': '#EDF2F8'
};
const DARK = new Set(['검은', '남색', '청록색']);

const mix = (hex, target, amount) => {
  const n = parseInt(hex.slice(1), 16);
  const t = parseInt(target.slice(1), 16);
  const channel = (shift) => Math.round(((n >> shift) & 255) * (1 - amount) + ((t >> shift) & 255) * amount);
  return '#' + ((1 << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).slice(1);
};
const darker = (hex, amount = 0.2) => mix(hex, NAVY, amount);
const lighter = (hex, amount = 0.5) => mix(hex, '#FFFFFF', amount);

// 좌표계: 120 × 140, 책상 면은 y=132.
// face [x, y, 크기, 항상 밝은 면인지], top 새싹이 나는 자리, arms [왼팔, 오른팔] 어깨 위치
const ITEMS = {
  '클립': {
    face: [60, 92, 1, true], top: [82, 40], arms: [[27, 92], [93, 92]],
    draw: (c) => `<path d="M28 40h64v92H28z" fill="${PAPER}"/><path d="M40 118h40" stroke-width="2" opacity=".35"/>
      <path d="M44 66V32a13 13 0 0 1 26 0v28a8 8 0 0 1-16 0V36" fill="none" stroke-width="9.5"/>
      <path d="M44 66V32a13 13 0 0 1 26 0v28a8 8 0 0 1-16 0V36" fill="none" stroke="${c}" stroke-width="4.5"/>`
  },
  '형광펜': {
    face: [60, 78, 0.92], top: [60, 16], arms: [[37, 86], [83, 86]],
    draw: (c) => `<rect x="37" y="44" width="46" height="88" rx="6" fill="${c}"/><path d="M37 106h46v13H37z" fill="${PAPER}"/>
      <rect x="40" y="16" width="40" height="34" rx="5" fill="${darker(c)}"/><path d="M72 20v20" stroke-width="4"/>`
  },
  '메모지': {
    face: [58, 88, 1.05], top: [56, 46], arms: [[17, 90], [103, 86]],
    draw: (c) => `<path d="M18 46h84v66l-20 20H18z" fill="${c}"/><path d="M102 112H82v20z" fill="${lighter(c, 0.65)}"/>
      <path d="M20 57h80" stroke-width="2" opacity=".3"/>`
  },
  '스테이플러': {
    face: [50, 78, 0.95], top: [66, 58], arms: [[14, 98], [104, 92]],
    draw: (c) => `<rect x="12" y="122" width="96" height="10" rx="4" fill="${darker(c, 0.3)}"/><rect x="86" y="92" width="20" height="32" fill="${darker(c, 0.15)}"/>
      <path d="M18 97h86v9H26z" fill="#D8DCE4"/><path d="M108 99V84c0-15-12-26-28-26H36C20 58 10 70 10 86c0 8 4 13 10 13z" fill="${c}"/>
      <path d="M22 116v5h12v-5" fill="none" stroke-width="2.5"/>`
  },
  '계산기': {
    face: [60, 61, 0.86, true], top: [60, 32], arms: [[26, 84], [94, 84]],
    draw: (c) => `<rect x="26" y="32" width="68" height="100" rx="8" fill="${c}"/><rect x="33" y="41" width="54" height="41" rx="4" fill="${TINT}"/>
      ${[0, 1, 2].flatMap((r) => [0, 1, 2].map((k) => `<rect x="${35 + k * 18}" y="${90 + r * 13}" width="14" height="8" rx="2" stroke-width="2" fill="${r === 2 && k === 2 ? AMBER : PAPER}"/>`)).join('')}`
  },
  '탁상달력': {
    face: [60, 90, 1, true], top: [60, 36], arms: [[24, 92], [96, 92]],
    draw: (c) => `<path d="M16 120h88l4 12H12z" fill="${darker(c)}"/><rect x="24" y="42" width="72" height="80" rx="2" fill="${PAPER}"/>
      <path d="M24 42h72v19H24z" fill="${c}"/><path d="M36 35v13M52 35v13M68 35v13M84 35v13" stroke-width="4"/>`
  },
  '서류철': {
    face: [60, 86, 1], top: [76, 44], arms: [[18, 92], [102, 92]],
    draw: (c) => `<path d="M20 132V38h30l7 10h41v84z" fill="${darker(c)}"/><path d="M28 50l64-5v60H28z" fill="${PAPER}"/>
      <path d="M16 60h88l-4 72H20z" fill="${c}"/><rect x="40" y="110" width="40" height="13" fill="${PAPER}" stroke-width="2"/>`
  },
  '집게': {
    face: [60, 100, 1], top: [60, 20], arms: [[28, 96], [92, 96]],
    draw: (c) => `<path d="M46 62C28 40 38 20 60 20s32 20 14 42" fill="none" stroke-width="8.5"/><path d="M46 62C28 40 38 20 60 20s32 20 14 42" fill="none" stroke="#D8DCE4" stroke-width="3.5"/>
      <path d="M33 66h54l18 60c1 4-1 6-5 6H20c-4 0-6-2-5-6z" fill="${c}"/><rect x="30" y="58" width="60" height="12" rx="6" fill="${darker(c)}"/>`
  },
  '자': {
    face: [55, 58, 0.86], top: [60, 12], arms: [[39, 74], [81, 74]],
    draw: (c) => `<rect x="38" y="12" width="44" height="120" rx="3" fill="${c}"/>
      <path d="${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `M82 ${22 + i * 10}h${i % 5 === 0 ? -13 : -7}`).join('')}" stroke-width="2.2"/>`
  },
  '지우개': {
    face: [60, 105, 1], top: [60, 54], arms: [[18, 104], [102, 104]],
    draw: (c) => `<path d="M20 90V62a8 8 0 0 1 8-8h64a8 8 0 0 1 8 8v28z" fill="${PAPER}"/><rect x="17" y="78" width="86" height="54" rx="3" fill="${c}"/>
      <path d="M27 78v54M93 78v54" stroke-width="2.2" opacity=".5"/><path d="M107 129h.1M112 125h.1M109 131h.1" stroke-width="4"/>`
  },
  '머그컵': {
    face: [54, 94, 1], top: [54, 56], arms: [[23, 96], [86, 112]],
    draw: (c) => `<path d="M85 74h7a14 14 0 0 1 14 14v5a14 14 0 0 1-14 14h-7" fill="none" stroke-width="11"/><path d="M85 74h7a14 14 0 0 1 14 14v5a14 14 0 0 1-14 14h-7" fill="none" stroke="${c}" stroke-width="5"/>
      <path d="M23 58h62v60a14 14 0 0 1-14 14H37a14 14 0 0 1-14-14z" fill="${c}"/><ellipse cx="54" cy="58" rx="31" ry="7" fill="#7A5636"/>`
  },
  '텀블러': {
    face: [60, 76, 0.95], top: [48, 32], arms: [[38, 84], [82, 84]],
    draw: (c) => `<path d="M71 40l8-32" stroke-width="8"/><path d="M71 40l8-32" stroke="${PAPER}" stroke-width="3.5"/><path d="M35 44h50l-6 82a6 6 0 0 1-6 6H47a6 6 0 0 1-6-6z" fill="${c}"/>
      <path d="M39 102h42l-1.4 16H40.4z" fill="${PAPER}"/><rect x="31" y="32" width="58" height="13" rx="4" fill="${darker(c)}"/>`
  },
  '연필꽂이': {
    face: [60, 98, 1], top: [60, 30], arms: [[24, 96], [96, 96]],
    draw: (c) => `<path d="M34 66V32l6-13 6 13v34z" fill="${AMBER}"/><path d="M54 66V30h12v36z" fill="${TINT}"/><path d="M75 66V38l6-12 6 12v28z" fill="#D9776E"/>
      <path d="M22 62h76l-5 70H27z" fill="${c}"/><path d="M24 74h72" stroke-width="2.2" opacity=".45"/>`
  },
  '마우스패드': {
    face: [50, 88, 1], top: [50, 52], arms: [[13, 92], [104, 80]],
    draw: (c) => `<rect x="13" y="52" width="92" height="80" rx="9" fill="${c}"/><rect x="20" y="59" width="78" height="66" rx="5" fill="none" stroke-width="2" opacity=".35"/>
      <path d="M94 100c0-10 14-10 12-22" fill="none" stroke-width="2.5"/><rect x="82" y="100" width="24" height="32" rx="12" fill="${PAPER}"/><path d="M94 101v11" stroke-width="2.5"/>`
  },
  '명함꽂이': {
    face: [60, 107, 1], top: [66, 40], arms: [[18, 104], [102, 104]],
    draw: (c) => `<path d="M34 46l58-6 4 50H38z" fill="${lighter(NAVY, 0.72)}"/><path d="M28 50l58-4 4 46H32z" fill="${PAPER}"/><path d="M38 60l26-2M39 68l40-3" stroke-width="2.4" opacity=".5"/>
      <path d="M12 82h96l-6 50H18z" fill="${c}"/>`
  },
  '테이프': {
    face: [54, 76, 0.86, true], top: [54, 34], arms: [[13, 92], [100, 104]],
    draw: (c) => `<path d="M10 132v-18c0-8 6-14 14-14h58c12 0 18-8 22-18l8 4-4 46z" fill="${darker(c, 0.32)}"/><circle cx="54" cy="76" r="42" fill="${c}"/>
      <circle cx="54" cy="76" r="28" fill="${PAPER}"/><path d="M88 52l18 32" stroke-width="2.6"/>`
  },
  '봉투': {
    face: [60, 62, 0.98, true], top: [60, 28], arms: [[13, 104], [107, 104]],
    draw: (c) => `<path d="M12 76l48-38 48 38z" fill="${darker(c)}"/><rect x="23" y="28" width="74" height="76" fill="${PAPER}"/>
      <path d="M12 76l48 30 48-30v56H12z" fill="${c}"/><path d="M12 132l36-33M108 132L72 99" stroke-width="2.2" opacity=".5"/>`
  },
  '의자': {
    face: [60, 55, 1], top: [60, 24], arms: [[27, 60], [93, 60]],
    draw: (c) => `<path d="M60 84v34" stroke-width="8"/><path d="M34 126l26-9 26 9" fill="none" stroke-width="5"/><path d="M32 129h.1M60 129h.1M88 129h.1" stroke-width="9"/>
      <rect x="27" y="24" width="66" height="60" rx="14" fill="${c}"/><rect x="20" y="90" width="80" height="15" rx="7" fill="${darker(c)}"/>`
  }
};

/** '노란 머그컵' → { color, item }. 모르는 이름이면 하얀 메모지로 그린다. */
export function parseNickname(nickname) {
  const [first = '', ...rest] = String(nickname ?? '').trim().split(/\s+/);
  const item = rest.join(' ');
  return { color: COLORS[first] ? first : '하얀', item: ITEMS[item] ? item : '메모지' };
}

// ── 표정 ────────────────────────────────────────────────────

const EYES = {
  calm: '<path d="M-14 0h.1M14 0h.1" stroke-width="6.4"/>',
  sure: '<path d="M-19 2q5-7 10 0M9 2q5-7 10 0" fill="none"/>',
  worry: '<path d="M-14 1h.1M14 1h.1" stroke-width="6"/><path d="M-20-7l9-4M20-7l-9-4" fill="none" stroke-width="2.6"/>',
  tired: '<path d="M-19-1h10M9-1h10" fill="none"/><path d="M-18 5q4 3 8 0M10 5q4 3 8 0" fill="none" stroke-width="2"/>',
  out: '<path d="M-18-4l8 8M-10-4l-8 8M10-4l8 8M18-4l-8 8" fill="none"/>',
  spark: '<path d="M-14 0h.1M14 0h.1" stroke-width="8.6"/><path d="M-12.5-1.5h.1M15.5-1.5h.1" stroke="#fff" stroke-width="2.6" class="shine"/>',
  oops: '<circle cx="-14" cy="0" r="5.4" fill="#fff" stroke-width="2.4"/><circle cx="14" cy="0" r="5.4" fill="#fff" stroke-width="2.4"/><path d="M-14 0h.1M14 0h.1" stroke-width="3.6" class="pupil"/>'
};
const MOUTHS = {
  calm: '<path d="M-6 11q6 6 12 0" fill="none"/>',
  sure: '<path d="M-7 11q8 7 15-3" fill="none"/>',
  worry: '<path d="M-8 14q4-5 8 0t8 0" fill="none"/>',
  tired: '<path d="M-6 14h12" fill="none"/>',
  out: '<ellipse cx="0" cy="15" rx="4.5" ry="5.5" fill="none"/>',
  spark: '<path d="M-8 10q8 14 16 0z" fill="#fff"/>',
  oops: '<ellipse cx="0" cy="15" rx="3.6" ry="4.4" fill="none"/>'
};
export const MOODS = Object.keys(EYES);

function face([x, y, size, bright], mood, dark) {
  const ink = dark && !bright ? '#FFFFFF' : NAVY;
  const sweat = mood === 'worry' || mood === 'oops'
    ? `<path d="M25-13q-5 7 0 10q5-3 0-10z" fill="#9BD0EF" stroke="${NAVY}" stroke-width="1.8"/>` : '';
  const eyes = mood === 'oops' ? EYES.oops.replace('class="pupil"', `stroke="${NAVY}"`) : EYES[mood];
  return `<g transform="translate(${x} ${y}) scale(${size})" stroke="${ink}" stroke-width="3">${eyes}${MOUTHS[mood]}${sweat}</g>`;
}

function arms([[lx, ly], [rx, ry]], mood) {
  const left = {
    calm: 'q-10 5-8 18', sure: 'q-12 6-4 16', worry: 'q-13-4-6-18', tired: 'q-6 10-4 24', out: 'q-5 12-3 28', spark: 'q-12-6-13-22', oops: 'q-14-8-5-24'
  }[mood];
  const right = {
    calm: 'q10 5 8 18', sure: 'q13-2 12-21', worry: 'q13-4 6-18', tired: 'q6 10 4 24', out: 'q5 12 3 28', spark: 'q12-6 13-22', oops: 'q14-8 5-24'
  }[mood];
  return `<path d="M${lx} ${ly}${left}M${rx} ${ry}${right}" fill="none" stroke-width="3.4"/>`;
}

/** 머리 위 새싹. level 0~4, 시들면 고개를 숙인다. */
function sprout([x, y], level, wilt) {
  const leaf = (dx, dy, dir, size) =>
    `<path transform="translate(${dx} ${dy}) scale(${dir * size} ${size})" d="M0 0C3-10 15-12 20-4C14 3 6 4 0 0z" fill="${wilt ? '#B9A76A' : LEAF}" stroke-width="${(2.4 / size).toFixed(2)}"/>`;
  if (wilt) return `<g transform="translate(${x} ${y})"><path d="M0 0C0-14 6-18 14-14" fill="none" stroke-width="3"/>${`<g transform="rotate(70 14 -14)">${leaf(14, -14, 1, 0.7)}</g><g transform="rotate(20 6 -15)">${leaf(6, -15, -1, 0.55)}</g>`}</g>`;
  const height = [6, 9, 12, 17, 18][level];
  const parts = [`<path d="M0 0v${-height}" fill="none" stroke-width="3"/>`];
  if (level === 0) parts.push(leaf(0, -5, 1, 0.42));
  if (level === 1) parts.push(leaf(0, -8, 1, 0.62), leaf(0, -8, -1, 0.5));
  if (level === 2) parts.push(leaf(0, -11, 1, 0.86), leaf(0, -11, -1, 0.8));
  if (level >= 3) parts.push(leaf(0, -7, 1, 0.8), leaf(0, -7, -1, 0.8));
  if (level === 3) parts.push(leaf(0, -16, 1, 0.6), leaf(0, -16, -1, 0.6));
  if (level === 4) {
    const petals = [0, 72, 144, 216, 288].map((a) => `<circle r="5" cx="0" cy="-6.5" transform="rotate(${a})" fill="${AMBER}" stroke-width="2"/>`).join('');
    parts.push(`<g transform="translate(0 -22)">${petals}<circle r="3.6" fill="${PAPER}" stroke-width="2"/></g>`);
  }
  return `<g transform="translate(${x} ${y})">${parts.join('')}</g>`;
}

const svg = (inner, { viewBox = '0 -24 120 162', label = null, cls = 'art' } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" class="${cls}" ${label ? `role="img" aria-label="${label.replace(/[<>&"]/g, '')}"` : 'aria-hidden="true"'} focusable="false"><g stroke="${NAVY}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;

function newbieInner(nickname, { mood = 'calm', growth = 0, wilt = false } = {}) {
  const { color, item } = parseNickname(nickname);
  const def = ITEMS[item];
  const c = COLORS[color];
  return arms(def.arms, mood) + def.draw(c) + face(def.face, mood, DARK.has(color)) + sprout(def.top, growth, wilt);
}

export const newbie = (nickname, options = {}) => svg(newbieInner(nickname, options), options);

/** 자리를 비운 사람: 의자와 안내문만 남는다. */
export const emptySeat = (label) => svg(
  `<path d="M60 84v34" stroke-width="8"/><path d="M34 126l26-9 26 9" fill="none" stroke-width="5"/><path d="M32 129h.1M60 129h.1M88 129h.1" stroke-width="9"/>
   <rect x="27" y="24" width="66" height="60" rx="14" fill="#E3DAC3"/><rect x="20" y="90" width="80" height="15" rx="7" fill="#CFC3A4"/>
   <rect x="36" y="38" width="48" height="32" fill="${PAPER}" stroke-width="2.4"/><path d="M44 49h32M44 59h20" stroke-width="2.6"/>`, { label });

// ── 팀장(결재 도장) ─────────────────────────────────────────

const LEAD_MOOD = (stamina) => (stamina >= 65 ? 'calm' : stamina >= 45 ? 'worry' : stamina >= 20 ? 'tired' : 'out');

function leadInner({ stamina = 70, mood = null } = {}) {
  const m = mood ?? LEAD_MOOD(stamina);
  const bags = stamina < 65 ? '<path d="M-19 8q5 4 10 0M9 8q5 4 10 0" fill="none" stroke="#9AA5DC" stroke-width="2"/>' : '';
  const twig = stamina >= 65
    ? `<path d="M60 22V10" fill="none"/><path transform="translate(60 12) scale(.6)" d="M0 0C3-10 15-12 20-4C14 3 6 4 0 0z" fill="#B9A76A" stroke-width="4"/>`
    : `<path d="M60 22c0-8 4-10 9-13M61 14l-7-6" fill="none"/>`;
  return `${arms([[33, 74], [87, 74]], m === 'out' ? 'out' : m === 'tired' ? 'tired' : m === 'worry' ? 'calm' : m)}
    ${twig}<path d="M44 80c2 14-6 20-14 25h60c-8-5-16-11-14-25z" fill="#2A3884"/><ellipse cx="60" cy="56" rx="36" ry="34" fill="#2A3884"/>
    <rect x="20" y="104" width="80" height="18" rx="3" fill="#2A3884"/><path d="M20 107h80v6H20z" fill="${AMBER}" stroke-width="2"/>
    <rect x="25" y="122" width="70" height="10" fill="${SEAL}"/>
    <g transform="translate(60 56)" stroke="#fff" stroke-width="3">${(m === 'oops' ? EYES.oops.replace('class="pupil"', `stroke="${NAVY}"`) : EYES[m])}${MOUTHS[m]}</g><g transform="translate(60 56)">${bags}</g>`;
}
export const lead = (options = {}) => svg(leadInner(options), options);

// ── 책상 소품 ───────────────────────────────────────────────

/** 커피 = 팀장 체력 */
export function coffee(level) {
  const top = 40 - Math.round((Math.max(0, Math.min(100, level)) / 100) * 28);
  const fill = level < 25 ? SEAL : level < 50 ? AMBER : '#7A5636';
  return svg(`<path d="M38 16h5a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6h-5" fill="none" stroke-width="2.6"/><path d="M8 10h30v28a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="${PAPER}" stroke-width="2.6"/>
    <path d="M10.4 ${top}h25.2v${42 - top - 1.6}H12.4z" fill="${fill}" stroke="none"/><path d="M8 10h30v28a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5z" fill="none" stroke-width="2.6"/>`, { viewBox: '0 0 52 48', cls: 'art art-coffee' });
}

/** 서류탑. count가 많을수록 높고, 많이 쌓이면 삐뚤어진다. */
export function papers(count, { max = 14 } = {}) {
  const sheets = Math.max(0, Math.min(max, Math.round(count)));
  const rows = [];
  for (let i = 0; i < sheets; i++) {
    const lean = sheets > 7 ? Math.sin(i * 1.7) * 4 + (i - 3) * 0.7 : Math.sin(i * 1.7) * 2;
    rows.push(`<rect x="${(9 + lean).toFixed(1)}" y="${126 - i * 8}" width="62" height="6.4" fill="${i % 4 === 3 ? '#F6D58F' : PAPER}" stroke-width="2.2"/>`);
  }
  return svg(rows.join(''), { viewBox: '0 0 84 140', cls: 'art art-papers' });
}

/** 벽시계 */
export function clock(hour, minute) {
  const h = ((hour % 12) + minute / 60) * 30;
  return svg(`<circle cx="40" cy="40" r="36" fill="${PAPER}" stroke-width="4"/><path d="M40 9v5M40 66v5M9 40h5M66 40h5" stroke-width="3"/>
    <path d="M40 40V22" transform="rotate(${h.toFixed(1)} 40 40)" stroke-width="5"/><path d="M40 40V14" transform="rotate(${minute * 6} 40 40)" stroke-width="3.4"/><circle cx="40" cy="40" r="3" fill="${SEAL}" stroke="none"/>`,
  { viewBox: '0 0 80 80', cls: 'art art-clock' });
}

/** 번호에 치는 손글씨 동그라미 */
export const handCircle = () =>
  '<svg viewBox="0 0 44 44" class="hand-circle" aria-hidden="true" focusable="false"><path d="M31 6C20 1 5 8 4 22c-1 12 9 19 20 18 11-1 18-10 16-21C38 9 28 3 17 5" fill="none" stroke="#B3261E" stroke-width="2.8" stroke-linecap="round"/></svg>';

/** 시작 화면: 17시 59분 */
export function heroScene(cast) {
  const at = (inner, x, y, s, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
  const stack = (x, y, n, seed) => Array.from({ length: n }, (_, i) =>
    `<rect x="${(x + Math.sin(i * 1.9 + seed) * 5).toFixed(1)}" y="${y - i * 9}" width="78" height="7.4" fill="${(i + seed) % 5 === 3 ? '#F6D58F' : PAPER}" stroke-width="2.4"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400" class="art hero-art" role="img" aria-label="오후 5시 59분. 퇴근하려는 팀장 도장을 사무용품 뉴비 셋이 부르고 있다." focusable="false">
    <g stroke="${NAVY}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M0 330h720" stroke-width="4"/><path d="M0 332h720v68H0z" fill="#E2D2AC" stroke="none"/><path d="M0 346h720" stroke-width="2" opacity=".25"/>
      <g transform="translate(322 20) scale(1.18)"><circle cx="40" cy="40" r="36" fill="${PAPER}" stroke-width="4"/><path d="M40 9v5M40 66v5M9 40h5M66 40h5" stroke-width="3"/>
        <path d="M40 40V22" transform="rotate(179.5 40 40)" stroke-width="5"/><path d="M40 40V14" transform="rotate(354 40 40)" stroke-width="3.4"/><circle cx="40" cy="40" r="3" fill="${SEAL}" stroke="none"/></g>
      <g transform="translate(614 104)"><path d="M0 226V0h94v226" fill="#EFE5CC"/><path d="M12 226V14h70v212" fill="${PAPER}"/><circle cx="72" cy="120" r="4" fill="${AMBER}"/><path d="M28 34h38v18H28z" fill="${NAVY}"/></g>
      ${stack(8, 322, 21, 1)}
      ${at(newbieInner(cast[0], { mood: 'spark', growth: 1 }), 90, 152, 1.36)}
      ${at(newbieInner(cast[1], { mood: 'sure', growth: 0 }), 229, 158, 1.32)}
      ${at(newbieInner(cast[2], { mood: 'worry', growth: 1 }), 366, 164, 1.27)}
      ${at(leadInner({ stamina: 40, mood: 'oops' }), 490, 152, 1.36)}
      <g transform="translate(636 282)"><path d="M12 12V6a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v6" fill="none"/><rect x="0" y="12" width="48" height="36" rx="4" fill="#A67A55"/><path d="M0 28h48" stroke-width="2.4"/><rect x="20" y="24" width="8" height="9" fill="${AMBER}" stroke-width="2"/></g>
    </g></svg>`;
}

/** 캔버스 공유 이미지에 넣을 수 있는 독립 SVG 문자열 */
export const newbieStandalone = (nickname, options) => svg(newbieInner(nickname, options)).replace('<svg ', '<svg width="480" height="648" ');
export const leadStandalone = (options) => svg(leadInner(options)).replace('<svg ', '<svg width="480" height="648" ');

export const ITEM_NAMES = Object.keys(ITEMS);
export const COLOR_NAMES = Object.keys(COLORS);
