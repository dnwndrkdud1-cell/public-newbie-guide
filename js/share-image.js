// 공유용 결과 이미지(1080 × 1350 PNG). 브라우저 안에서만 만들고 어디에도 보내지 않는다.
import { leadStandalone, newbieStandalone } from './art.js';
import { endingMood, growthStage, moodOf, STAMP_WORD } from './parts.js';

const W = 1080;
const H = 1350;
const NAVY = '#1F2A64';
const INK = '#0B0B0D';
const MUTED = '#585B64';
const FONT = 'NanumSquareNeo, "NanumSquare Neo", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const STAMP_COLOR = { success: '#1F2A64', partial: '#7A4B00', fail: '#B3261E' };

const image = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};
const svgImage = (svg) => image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));

/** 낱말 단위로 줄을 나누고, 긴 낱말은 글자 단위로 자른다. 넘치면 말줄임표로 끝낸다. */
function wrap(ctx, text, width, maxLines) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    let rest = word;
    const joined = line ? `${line} ${rest}` : rest;
    if (ctx.measureText(joined).width <= width) { line = joined; continue; }
    if (line) lines.push(line);
    while (ctx.measureText(rest).width > width) {
      let cut = rest.length;
      while (ctx.measureText(rest.slice(0, cut)).width > width) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    while (ctx.measureText(lines[maxLines - 1] + '…').width > width) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1);
    lines[maxLines - 1] += '…';
  }
  return lines;
}

export async function renderShareImage(game, summary) {
  await Promise.all(['400 24px', '700 24px', '800 56px'].map((f) => document.fonts.load(`${f} NanumSquareNeo`, '가나다ABC123')));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const card = summary.shareCard;
  const font = (weight, size) => { c.font = `${weight} ${size}px ${FONT}`; };
  const text = (value, x, y, { weight = 400, size = 26, color = INK, align = 'left' } = {}) => { font(weight, size); c.fillStyle = color; c.textAlign = align; c.fillText(value, x, y); };
  const paragraph = (value, x, y, width, lineHeight, maxLines, style) => {
    font(style.weight ?? 400, style.size);
    const lines = wrap(c, value, width, maxLines);
    lines.forEach((line, i) => text(line, x, y + i * lineHeight, style));
    return y + lines.length * lineHeight;
  };
  const rule = (y, x1 = 60, x2 = W - 60, width = 2) => { c.fillStyle = NAVY; c.fillRect(x1, y, x2 - x1, width); };

  c.textBaseline = 'alphabetic';
  c.fillStyle = '#F4EDDC';
  c.fillRect(0, 0, W, H);

  // 머리: 공식 로고(원본 파일 그대로)와 게임 이름
  const logo = await image(new URL('../assets/logo.svg', import.meta.url).href);
  c.drawImage(logo, 60, 34, 38, 38 * (83.4 / 73));
  text('세종AI연구센터', 112, 66, { weight: 800, size: 28, color: NAVY });
  text('노답 뉴비 키우기', W - 60, 66, { weight: 800, size: 28, color: NAVY, align: 'right' });

  c.fillStyle = '#FFFDF8';
  c.fillRect(60, 96, W - 120, H - 188);
  c.strokeStyle = NAVY;
  c.lineWidth = 3;
  c.strokeRect(60, 96, W - 120, H - 188);

  text('근 무 결 과 통 지 서', W / 2, 152, { weight: 800, size: 26, color: NAVY, align: 'center' });
  rule(176);

  let y = paragraph(card.headline, 100, 250, W - 200, 66, 2, { weight: 800, size: 54, color: NAVY });
  y = paragraph(card.subline, 100, y - 4, W - 200, 40, 3, { size: 27, color: INK });

  // 사람들
  const people = [leadStandalone({ stamina: summary.lead.stamina, mood: endingMood(summary) }),
    ...game.team.filter((m) => m.status === 'active').map((m) => newbieStandalone(m.nickname, { mood: moodOf(m), growth: growthStage(m), wilt: m.stats.burnout >= 70 }))];
  const floor = 640;
  const gap = Math.min(200, (W - 240) / people.length);
  const size = gap * 1.06;
  const left = W / 2 - (gap * people.length) / 2;
  const drawn = await Promise.all(people.map(svgImage));
  c.fillStyle = '#E2D2AC';
  c.fillRect(61.5, floor - 8, W - 123, 26);
  rule(floor - 10, 61, W - 61, 4);
  drawn.forEach((img, i) => c.drawImage(img, left + gap * i + (gap - size) / 2, floor - size * 1.35 * 0.965 - 8, size, size * 1.35));

  // 출근부
  const gx = 112;
  const cell = 68;
  const top = 700;
  text('출근부', 100, top, { weight: 800, size: 26, color: NAVY });
  text('도장이 흐린 날은 팀장 체력이 낮았던 날', W - 100, top, { size: 20, color: MUTED, align: 'right' });
  for (let w = 1; w <= 12; w++) text(String(w), gx + 40 + (w - 1) * cell + cell / 2, top + 40, { weight: 700, size: 20, color: MUTED, align: 'center' });
  ['월', '수', '금'].forEach((d, r) => {
    const cy = top + 56 + r * cell + cell / 2;
    text(d, gx + 8, cy + 8, { weight: 700, size: 22, color: MUTED, align: 'center' });
    for (let w = 1; w <= 12; w++) {
      const cx = gx + 40 + (w - 1) * cell + cell / 2;
      c.strokeStyle = '#D8CCAE';
      c.lineWidth = 1;
      c.strokeRect(cx - cell / 2, cy - cell / 2, cell, cell);
      const entry = game.log.find((l) => l.week === w && l.slot === r + 1);
      if (!entry) { text('·', cx, cy + 8, { size: 24, color: '#A79B7C', align: 'center' }); continue; }
      c.save();
      c.translate(cx, cy);
      c.rotate(((((entry.turn * 37) % 23) - 13) * Math.PI) / 180);
      c.globalAlpha = 0.45 + 0.55 * Math.min(1, Math.max(0, entry.after.stamina) / 70);
      const partial = entry.outcome === 'partial'; // 화면과 같이 완료는 원, 보완은 두 겹 원, 꼬임은 네모
      c.strokeStyle = STAMP_COLOR[entry.outcome];
      c.lineWidth = partial ? 2.2 : 3.4;
      c.beginPath();
      if (entry.outcome === 'fail') c.rect(-23, -23, 46, 46);
      else c.arc(0, 0, 26, 0, Math.PI * 2);
      if (partial) { c.moveTo(21.5, 0); c.arc(0, 0, 21.5, 0, Math.PI * 2); }
      c.stroke();
      text(STAMP_WORD[entry.outcome], 0, 6.5, { weight: 800, size: partial ? 17.5 : 20, color: STAMP_COLOR[entry.outcome], align: 'center' });
      c.restore();
    }
  });

  // 수치
  const sy = 1010;
  rule(sy - 40);
  const stats = card.stats.slice(0, 6);
  const cols = Math.min(3, stats.length);
  stats.forEach((s, i) => {
    const x = 100 + (i % cols) * ((W - 200) / cols);
    const yy = sy + Math.floor(i / cols) * 78;
    text(s.label, x, yy, { weight: 700, size: 21, color: MUTED });
    font(800, 34);
    text(wrap(c, s.value, (W - 200) / cols - 16, 1)[0], x, yy + 40, { weight: 800, size: 34, color: NAVY });
  });
  rule(1148);
  text('이 판의 한마디', 100, 1180, { weight: 700, size: 20, color: MUTED });
  paragraph(`“${card.quote}”`, 100, 1214, W - 200, 32, 2, { weight: 700, size: 24, color: INK });

  text(card.seedText, 60, H - 48, { weight: 700, size: 22, color: NAVY });
  text(card.disclaimer, 60, H - 20, { size: 18, color: MUTED });

  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('캔버스를 이미지로 바꾸지 못했습니다');
  return blob;
}
