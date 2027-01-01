// ── 라이더. dir: side(오른쪽) / up / down, a: 바퀴와 페달 각도, look: 레벨, 저지, 꾸미기 ──
// 햇빛은 위에서 오므로 등과 어깨가 밝고, 배와 다리 안쪽이 어둡다
const TAU = Math.PI * 2, INK = '#1b2b38', GOLD = '#fdd017', SHADE = '#0f3a3f';
const poly = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const box = (c, fill, x, y, w, h, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const oval = (c, fill, x, y, rx, ry = rx, a = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const line = (c, stroke, w, ...p) => { c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const limb = (c, col, x1, y1, r1, x2, y2, r2) => { // 한쪽이 가는 팔과 다리
  const l = Math.hypot(x2 - x1, y2 - y1) || 1, u = -(y2 - y1) / l, v = (x2 - x1) / l; c.fillStyle = col; c.beginPath(); c.arc(x1, y1, r1, 0, TAU); c.fill(); c.beginPath(); c.arc(x2, y2, r2, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x1 + u * r1, y1 + v * r1); c.lineTo(x2 + u * r2, y2 + v * r2); c.lineTo(x2 - u * r2, y2 - v * r2); c.lineTo(x1 - u * r1, y1 - v * r1); c.fill();
};
const SKIN = '#b9764e', SKIN_LIT = '#d9996c', SKIN_DARK = '#8d5236';
// 저지: [바탕, 그늘, 글자색, 밝은 면, 글자 테두리]. 위 세 가지는 지난주 챔피언만, 나머지는 회원이 레벨에 따라 고른다
export const SUIT = {
  yellow: [GOLD, '#d09c00', INK, '#ffe874', '#fff'], polka: ['#fdfdf8', '#cfc8ba', INK, '#ffffff', '#fff'], pink: ['#f08cb4', '#c4577f', INK, '#ffbcd4', '#fff'],
  red: ['#cf3a2b', '#93261b', '#fff', '#f07a68', '#5e150d'], orange: ['#ee7420', '#b44c0c', '#fff', '#ffab6b', '#6e2c04'], green: ['#1f9150', '#126236', '#fff', '#5cc587', '#0a3d21'],
  blue: ['#2f7fc0', '#1d5a8c', '#fff', '#5fa8de', '#14405f'], navy: ['#2c3c86', '#1b2659', '#fff', '#5f72c4', '#10173a'], purple: ['#8546b5', '#5b2a82', '#fff', '#b680dd', '#3a1757'],
  white: ['#e9edf1', '#aab7c2', INK, '#ffffff', '#fff'],
};
const FRAME = { red: ['#d63c28', '#ff9a86'], orange: ['#ee7a14', '#ffc27a'], green: ['#22a05a', '#8be0ae'], blue: ['#2f83cc', '#93cbf5'], navy: ['#2f4196', '#8796de'], purple: ['#8f4cc2', '#cfa3ee'], white: ['#e9e7dc', '#ffffff'] };
const RAINBOW = ['#e0432e', '#fdd017', '#3fb36b', '#3b8fe0', '#a25bd0', '#f08cb4'];
const number = (c, n, x, y, size, ink, edge, flip) => { // 등번호. 왼쪽을 볼 때도 글자는 뒤집히지 않게
  if (n == null) return; c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.font = `900 ${size}px "Arial Black",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = size / 5; c.strokeStyle = edge; c.strokeText(n, 0, 0); c.fillStyle = ink; c.fillText(n, 0, 0); c.restore();
};
const pennant = (c, x, y, a) => { line(c, '#e8e2d0', 1.4, x, y, x, y - 48); const w = Math.sin(a * 1.7) * 2; for (const [col, h] of [['#a8331f', 0], ['#dd5a42', 4]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - 48); c.quadraticCurveTo(x - 9, y - 51 + w, x - 19, y - 43 + w); c.quadraticCurveTo(x - 9, y - 40 - w - h, x, y - 36 - h); c.fill(); } oval(c, GOLD, x, y - 48.6, 1.4); };

const side = (c, a, look, flip, [suit, dark, ink, lit, edge], [frame, shine], [hat, hatLit]) => {
  const n = look.level, digits = String(n ?? '').length;
  const wheel = x => {
    c.strokeStyle = '#141f28'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, -10, 9.6, 0, TAU); c.stroke(); c.strokeStyle = '#a9b4b6'; c.lineWidth = .9; c.beginPath(); c.arc(x, -10, 8, 0, TAU); c.stroke(); c.strokeStyle = '#6f7d86'; c.lineWidth = .7; c.beginPath(); c.arc(x, -10, 10.3, -2.3, -.5); c.stroke();
    if (look.wheel) { for (let i = 0; i < 6; i++) { c.strokeStyle = RAINBOW[i]; c.lineWidth = 2; c.beginPath(); c.arc(x, -10, 7.2, a + i * TAU / 6, a + (i + 1) * TAU / 6); c.stroke(); const b = a + i * TAU / 6; line(c, RAINBOW[i], 1.3, x, -10, x + Math.cos(b) * 7, -10 + Math.sin(b) * 7); } }
    else { c.strokeStyle = '#c3ccca'; c.lineWidth = .45; c.beginPath(); for (let i = 0; i < 10; i++) { const b = a + i * TAU / 10; c.moveTo(x, -10); c.lineTo(x + Math.cos(b) * 8, -10 + Math.sin(b) * 8); } c.stroke(); }
    oval(c, '#53626b', x, -10, 1.6); oval(c, '#dfe6e2', x + .3, -10.4, .7);
  };
  const leg = (p, near) => { // 엉덩이와 페달 사이에서 무릎이 굽는 자리를 계산한다
    const fx = Math.cos(p) * 5, fy = -9 + Math.sin(p) * 5, hx = -6.5, hy = -27, ax = fx - 1.2, ay = fy - 2.6, d = Math.hypot(ax - hx, ay - hy), k = Math.sqrt(Math.max(0, 11.6 ** 2 - d * d / 4)), kx = (hx + ax) / 2 + (hy - ay) / d * -k, ky = (hy + ay) / 2 + (ax - hx) / d * -k;
    line(c, '#3d4a53', 1.7, 0, -9, fx, fy); const [s, l] = near ? [SKIN, SKIN_LIT] : [SKIN_DARK, SKIN_DARK];
    limb(c, s, kx, ky, 2.3, ax, ay, 1.4); if (near) { limb(c, l, kx + .7, ky, 1, ax + .6, ay, .5); }
    limb(c, near ? '#fff' : '#cfd3cc', ax + (kx - ax) * .22, ay + (ky - ay) * .22, 1.7, ax, ay, 1.5); // 양말
    c.fillStyle = near ? '#fbfaf2' : '#b9beb9'; c.beginPath(); c.moveTo(fx - 3.6, fy - 1.8); c.quadraticCurveTo(fx - .5, fy - 4, fx + 1.4, fy - 2); c.quadraticCurveTo(fx + 4.8, fy - 1.4, fx + 4.8, fy + .4); c.lineTo(fx - 3.4, fy + .6); c.fill(); line(c, INK, .9, fx - 3.2, fy + .8, fx + 4.4, fy + .7);
    limb(c, s, hx, hy, 3.7, kx, ky, 2.4); limb(c, near ? '#24333f' : '#16232d', hx, hy, 4.1, hx + (kx - hx) * .68, hy + (ky - hy) * .68, 3.1); if (near) line(c, '#4a5d6b', 1, hx + 1, hy - 2.6, hx + (kx - hx) * .66, hy + (ky - hy) * .66 - 2); // 반바지
  };
  if (look.flag) pennant(c, -18, -12, a);
  leg(a + Math.PI, false); limb(c, SKIN_DARK, 8, -38, 1.8, 14, -29.5, 1.3); wheel(-16); wheel(16);
  // 자전거: 두 톤의 프레임, 체인, 드롭바, 안장
  line(c, '#75838b', .6, 0, -6.3, -16, -8.6); line(c, '#75838b', .6, 0, -11.7, -16, -11.4);
  c.lineCap = 'round'; line(c, frame, 1.5, 0, -9, -16, -10, -8, -22); line(c, frame, 2.4, -8.6, -24, 0, -9, 11, -22); line(c, frame, 2.2, -7.6, -22, 11, -24.4); line(c, frame, 1.9, 10.6, -26, 12.4, -19, 16, -10); line(c, shine, .7, -6.6, -22.6, 10.4, -24.8); line(c, shine, .7, 1.4, -10.2, 10.6, -21.2); line(c, shine, .6, 13, -18, 15.6, -11.4);
  oval(c, '#27343d', 0, -9, 3); c.strokeStyle = '#a9b4b6'; c.lineWidth = .7; c.beginPath(); c.arc(0, -9, 2.5, 0, TAU); c.stroke();
  line(c, '#53626b', 1.4, -8.6, -24, -9.4, -26.4); c.fillStyle = INK; c.beginPath(); c.moveTo(-14, -27.8); c.quadraticCurveTo(-9, -28.6, -3, -26.8); c.quadraticCurveTo(-8, -25, -13, -25.6); c.fill();
  line(c, INK, 1.8, 10.6, -26, 15, -28.4); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(15, -28.4); c.quadraticCurveTo(20.4, -28.4, 19.4, -24.6); c.quadraticCurveTo(18.6, -21.8, 15.6, -22.4); c.stroke();
  leg(a, true);
  if (look.cape) { const w = Math.sin(a * .8) * 2.5; for (const [col, h] of [['#4c1f70', 0], ['#7d3cab', 5]]) { c.fillStyle = col; c.beginPath(); c.moveTo(6, -47); c.quadraticCurveTo(-14, -48, -33, -37 + w); c.lineTo(-30 - h * .2, -23 - w - h); c.quadraticCurveTo(-16, -28 - h, -5, -27 - h); c.fill(); } line(c, GOLD, 1.6, -33, -37 + w, -30, -23 - w); }
  // 몸통: 등이 둥글게 굽은 자세
  const body = () => { c.beginPath(); c.moveTo(-11.4, -27.6); c.bezierCurveTo(-13, -36, -7, -46.6, 5, -47); c.bezierCurveTo(10.4, -47, 11.6, -42.6, 9, -38.6); c.bezierCurveTo(6, -34, 1.6, -31, -.8, -26.6); c.quadraticCurveTo(-6, -24.4, -11.4, -27.6); };
  body(); c.fillStyle = suit; c.fill(); c.save(); body(); c.clip();
  c.fillStyle = dark; c.beginPath(); c.moveTo(12, -40); c.bezierCurveTo(5, -38, -1, -33, -5, -23); c.lineTo(12, -23); c.fill(); c.strokeStyle = lit; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-11.6, -30); c.bezierCurveTo(-12, -37, -6, -46, 6, -46.4); c.stroke();
  if (look.jersey === 'polka') for (const [x, y, r] of [[-9,-30,1.8],[-8,-38,1.8],[-2,-44,1.8],[6,-43,1.8],[4,-37,1.7],[-3,-28,1.7]]) oval(c, '#d8392b', x, y, r);
  c.strokeStyle = dark; c.lineWidth = .8; c.beginPath(); c.moveTo(-12, -30.6); c.quadraticCurveTo(-7, -28.6, -1, -29.6); c.stroke(); c.restore(); // 허리 주름
  number(c, n, -2.6, -36.4, digits > 2 ? 7 : digits > 1 ? 9 : 10.5, ink, edge, flip);
  // 팔: 소매, 팔꿈치, 장갑
  limb(c, SKIN, 9.4, -36, 2, 11.2, -31.6, 1.6); limb(c, SKIN, 11.2, -31.6, 1.6, 16, -29.4, 1.3); limb(c, SKIN_LIT, 11.6, -32.2, .7, 15.4, -30.2, .5); oval(c, INK, 17, -29, 2, 1.7, .4); limb(c, dark, 6.2, -42, 3, 9.2, -36.6, 2.5); limb(c, suit, 6.6, -42.6, 2.5, 9.6, -37.2, 1.9); if (look.jersey !== 'polka') limb(c, lit, 7.4, -43.2, 1, 10, -38.4, .7);
  // 머리: 목, 얼굴, 고글, 헬멧
  limb(c, SKIN_DARK, 7.6, -45, 2.2, 10.6, -47, 2); oval(c, SKIN, 12.2, -48.2, 5); oval(c, SKIN_LIT, 14, -47.2, 2.6, 2.2); poly(c, SKIN_LIT, 16.6,-49, 18.4,-46.8, 16.4,-46.2); line(c, SKIN_DARK, .8, 14.6, -44.8, 16.4, -45); line(c, INK, .7, 9.6, -50, 11.6, -43.6);
  c.fillStyle = INK; c.beginPath(); c.roundRect(12.2, -50.4, 6, 2.9, 1.3); c.fill(); line(c, '#7fc2c6', .8, 14.4, -49.6, 17, -49.6); line(c, INK, .8, 8.6, -49.6, 12.4, -49.4);
  const helm = () => { c.beginPath(); c.moveTo(3, -50.4); c.bezierCurveTo(3.6, -57.4, 11, -59.6, 16.4, -55.8); c.quadraticCurveTo(19.4, -53.6, 19, -50.8); c.quadraticCurveTo(11, -52.2, 3, -50.4); };
  helm(); c.fillStyle = hat; c.fill(); c.save(); helm(); c.clip(); c.strokeStyle = hatLit; c.lineWidth = 2; c.beginPath(); c.moveTo(5, -55); c.quadraticCurveTo(11, -59.4, 17, -55.4); c.stroke(); for (const [x, y] of [[5.4, -53.4], [9, -54.9], [13, -54.7]]) { c.fillStyle = INK; c.beginPath(); c.ellipse(x, y, 2.1, .8, -.25, 0, TAU); c.fill(); } c.restore();
};

const front = (c, up, a, look, [suit, dark, ink, lit, edge], [frame, shine], [hat, hatLit]) => {
  const n = look.level, digits = String(n ?? '').length, s = Math.sin(a) * 3.5; if (look.flag) pennant(c, up ? 8 : -8, -14, a);
  if (!up) { c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-12, -24.6); c.quadraticCurveTo(-13, -28, -9, -28); c.lineTo(9, -28); c.quadraticCurveTo(13, -28, 12, -24.6); c.stroke(); if (look.cape) poly(c, '#5b2784', -10,-42, 10,-42, 16,-20, -16,-20); }
  line(c, frame, 1.8, -3.4, -23, -3, -9); line(c, frame, 1.8, 3.4, -23, 3, -9); line(c, shine, .6, 3.8, -22, 3.4, -10); box(c, '#141f28', -2.4, -20.6, 4.8, 21.6, 2.4); line(c, '#5b6b74', .9, .9, -18.6, .9, -1.4); if (look.wheel) for (let i = 0; i < 6; i++) box(c, RAINBOW[(i + Math.floor(a)) % 6], -2, -18.4 + i * 3, 4, 2.4, .8);
  for (const e of [-1, 1]) { // 오르내리는 두 다리
    const q = e < 0 ? s : -s, fy = -7.4 + q; limb(c, SKIN, e * 6.4, -17 + q * .6, 2.5, e * 6.6, fy - 3, 1.5); limb(c, SKIN_LIT, e * 6.4 + .9, -16.6 + q * .6, 1, e * 6.6 + .5, fy - 3.4, .6); box(c, '#fff', e * 6.6 - 1.7, fy - 4.4, 3.4, 3.4, .8); box(c, '#f4f2e8', e * 6.6 - 2.2, fy - 1.6, 4.4, 3.6, 1.5); box(c, INK, e * 6.6 - 2.2, fy + 1.4, 4.4, 1, .4);
    limb(c, '#1c2a35', e * 5, -23.4, 4.2, e * 6.2, -18.6 + q * .6, 3.2); line(c, '#465967', .9, e * 5 + 2, -23, e * 6.2 + 1.7, -19 + q * .6);
  }
  if (up) oval(c, '#1c2a35', 0, -23, 8, 4.4);
  for (const e of [-1, 1]) { limb(c, SKIN, e * 12, -34, 1.9, e * 12.2, -28.6, 1.5); if (e > 0) limb(c, SKIN_LIT, 12.7, -33.6, .8, 12.8, -29, .6); oval(c, INK, e * 12, -27.4, 2, 1.8); limb(c, e > 0 ? suit : dark, e * 8.6, -40.6, 3.2, e * 12, -34.8, 2.4); }
  const body = () => { c.beginPath(); c.moveTo(-6, -45); c.quadraticCurveTo(-11.6, -44, -11, -39); c.quadraticCurveTo(-8.6, -32, -8.6, -24); c.quadraticCurveTo(0, -20.6, 8.6, -24); c.quadraticCurveTo(8.6, -32, 11, -39); c.quadraticCurveTo(11.6, -44, 6, -45); c.quadraticCurveTo(0, -46.6, -6, -45); };
  body(); c.fillStyle = suit; c.fill(); c.save(); body(); c.clip(); c.fillStyle = dark; c.beginPath(); c.moveTo(-13, -46); c.lineTo(-7.4, -44); c.quadraticCurveTo(-7, -32, -4.6, -21); c.lineTo(-13, -21); c.fill(); c.strokeStyle = lit; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-3, -45); c.quadraticCurveTo(9.6, -45, 9.8, -38); c.quadraticCurveTo(7.8, -31, 7.6, -26); c.stroke();
  if (look.jersey === 'polka') for (const [x, y] of [[-7,-40],[7,-40],[-6,-28],[6,-28],[0,-25],[0,-43]]) oval(c, '#d8392b', x, y, 1.8);
  c.strokeStyle = dark; c.lineWidth = .8; c.beginPath(); if (up) { c.moveTo(-8.6, -26.4); c.quadraticCurveTo(0, -24, 8.6, -26.4); } else { c.moveTo(0, -45); c.lineTo(0, -23); } c.stroke(); c.restore(); // 뒷주머니와 앞지퍼
  if (up) {
    if (look.cape) { const w = Math.sin(a * .8) * 1.5; poly(c, '#6a2f94', -10,-44, 10,-44, 15 + w,-15, 5,-17, -5 + w,-15, -15 + w,-17); poly(c, '#8b48bb', 4,-44, 10,-44, 15 + w,-15, 8,-16.4); line(c, '#4c1f70', 1.2, -4, -42, -6 + w, -17); line(c, GOLD, 1.8, -15 + w,-17, -5 + w,-15, 5,-17, 15 + w,-15); }
    number(c, n, 0, -33, digits > 2 ? 10 : digits > 1 ? 13 : 15, look.cape ? '#fff' : ink, look.cape ? '#3a1757' : edge, false);
  }
  box(c, SKIN_DARK, -2.4, -47, 4.8, 3, 1); oval(c, SKIN, 0, -49, 5.3); if (!up) { oval(c, SKIN_LIT, 1.4, -47.6, 3.2, 2.8); line(c, SKIN_DARK, 1, -1.4, -45.6, 1.6, -45.6); c.fillStyle = INK; c.beginPath(); c.roundRect(-4.8, -50.4, 9.6, 3, 1.4); c.fill(); line(c, '#7fc2c6', .8, 1, -49.6, 3.4, -49.6); }
  const helm = () => { c.beginPath(); if (up) c.ellipse(0, -51, 7, 7.2, 0, 0, TAU); else { c.moveTo(-7, -50.6); c.bezierCurveTo(-7, -60.6, 7, -60.6, 7, -50.6); c.quadraticCurveTo(0, -52.8, -7, -50.6); } };
  helm(); c.fillStyle = hat; c.fill(); c.save(); helm(); c.clip(); oval(c, hatLit, 3.4, -55.6, 3.2, 2.2, .5); for (const [x, t] of [[-3.8, .16], [0, 0], [3.8, -.16]]) { c.fillStyle = INK; c.beginPath(); c.ellipse(x, up ? -51.6 : -55, .9, up ? 4 : 2.3, t, 0, TAU); c.fill(); } c.restore(); if (up) { c.strokeStyle = SHADE + '88'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -51, 6.4, .6, 2.5); c.stroke(); }
};
export const rider = (c, dir, flip, a, look = {}) => {
  const suit = SUIT[look.jersey] || SUIT[look.shirt] || SUIT.red, frame = FRAME[look.bike] || FRAME.red, hat = FRAME[look.helmet] || FRAME.red, s = dir === 'side';
  c.save(); c.lineCap = c.lineJoin = 'round'; oval(c, SHADE + '40', -4, 1.4, s ? 28 : 14, 5.4); oval(c, SHADE + '66', -1, 1, s ? 24 : 9, 3); if (flip) c.scale(-1, 1);
  if (s) side(c, a, look, flip, suit, frame, hat); else front(c, dir === 'up', a, look, suit, frame, hat); c.restore();
};
