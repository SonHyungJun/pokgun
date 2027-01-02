// 마을의 건물, 전광판, 지구본. 멈춰 있는 부분(still)은 한 번만 그려 두고, 움직이는 부분(live)만 매번 그린다
// 빛은 오른쪽 위에서 온다: 오른쪽 면은 밝고, 왼쪽 옆면과 처마 밑은 그늘이다
import { rnd } from './scenery.js?v=23';
import { globe } from './earth.js?v=23';

const TAU = Math.PI * 2, SHADE = '#0f3a3f', INK = '#1b2b38', CREAM = '#f8e3b8', GOLD = '#fdd017', TEAL = '#1f5f73', RED = '#c8452f';
const poly = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
const box = (c, fill, x, y, w, h, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const oval = (c, fill, x, y, rx, ry = rx) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
const line = (c, stroke, w, ...p) => { c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const heart = (c, fill, x, y, s) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.3, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s); c.fill(); };
const across = (c, x0, x1, ...cols) => { const g = c.createLinearGradient(x0, 0, x1, 0); cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v)); return g; };
const down = (c, y0, y1, ...cols) => { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v)); return g; };
const veil = (c, a, f) => { c.save(); c.globalAlpha = a; f(); c.restore(); };

// ── 함께 쓰는 부품 ──
const ground = (c, w, x = 0) => { veil(c, .34, () => oval(c, SHADE, x - 15, 3, w, 14)); veil(c, .4, () => oval(c, SHADE, x - 6, 1, w * .93, 7)); };
const plaster = (c, seed, x, y, w, h, col) => { // 벽의 붓 자국
  const r = rnd(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalAlpha = .22; c.fillStyle = col;
  for (let i = 0; i < w * h / 130; i++) { c.beginPath(); c.ellipse(x + r() * w, y + r() * h, 3 + r() * 8, .7 + r() * 1.1, (r() - .5) * .3, 0, TAU); c.fill(); } c.restore();
};
// 앞면과 왼쪽 옆면이 있는 벽. x~x+w가 앞면, d는 옆면의 폭
const walls = (c, x, y, w, d, [side, dark, mid, lit], seed) => {
  poly(c, side, x - d, y + 5, x, y, x, 0, x - d, -5); box(c, across(c, x, x + w, dark, mid, lit), x, y, w, -y); plaster(c, seed, x, y, w, -y, '#fffdf0'); plaster(c, seed + 3, x, y, w * .6, -y, dark);
  poly(c, '#7d745c', x - d - 2, -9, x, -6, x, 1, x - d - 2, -4); box(c, across(c, x, x + w, '#a1967a', '#cfc3a0'), x, -6, w + 2, 7, 1); line(c, '#e9dfbd', 1, x, -6, x + w + 2, -6); // 돌 기단
};
const eave = (c, x, y, w, d, h = 9) => veil(c, .38, () => { box(c, SHADE, x, y, w, h); poly(c, SHADE, x - d, y + 4, x, y, x, y + h, x - d, y + h + 4); });
// 기와를 줄줄이 얹은 지붕 면. p는 왼쪽 아래, 오른쪽 아래, 오른쪽 위, 왼쪽 위
const tiles = (c, seed, p, [dark, mid, lit], rows) => {
  const r = rnd(seed), [[ax, ay], [bx, by], [cx, cy], [dx, dy]] = p; c.save(); c.beginPath(); p.forEach(q => c.lineTo(...q)); c.closePath(); c.fillStyle = across(c, ax, bx, dark, mid, lit); c.fill(); c.clip();
  for (let i = 0; i < rows; i++) {
    const t = (i + 1) / rows, xl = dx + (ax - dx) * t, xr = cx + (bx - cx) * t, yl = dy + (ay - dy) * t, yr = cy + (by - cy) * t, h = (ay - dy) / rows, n = Math.round((xr - xl) / 8.5), w = (xr - xl) / n;
    for (let k = -1; k <= n; k++) { const x = xl + (k + (i % 2) / 2) * w, y = yl + (yr - yl) * k / n, q = r(); c.globalAlpha = .5; if (q > .76 || q < .2) { c.fillStyle = q < .2 ? dark : lit; c.beginPath(); c.roundRect(x, y - h, w, h, [0, 0, 3, 3]); c.fill(); } c.globalAlpha = .55; c.strokeStyle = dark; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x, y - 2); c.quadraticCurveTo(x + w / 2, y + 1.6, x + w, y - 2); c.stroke(); }
  }
  c.restore(); line(c, lit, 2, dx, dy, cx, cy); line(c, dark, 3.4, ax, ay + 1, bx, by + 1); line(c, lit, 1, ax + (bx - ax) * .4, ay - .8, bx, by - .8);
};
const win = (c, x, y, w, h, pot) => {
  box(c, '#7a5a38', x - 3, y - 3, w + 6, h + 6, 2); box(c, '#fff1cf', x - 2, y - 3, w + 5, h + 4.6, 2); box(c, INK, x - .5, y - .5, w + 1, h + 1, 1);
  box(c, down(c, y, y + h, '#ffd98a', '#fff0b8'), x, y, w, h); poly(c, '#fffbe6aa', x + w * .55, y, x + w * .85, y, x + w * .35, y + h, x + w * .05, y + h); veil(c, .28, () => box(c, SHADE, x, y, w, 3.4));
  line(c, '#f3dfb4', 1.7, x + w / 2, y, x + w / 2, y + h); line(c, '#f3dfb4', 1.7, x, y + h * .45, x + w, y + h * .45);
  if (!pot) { box(c, '#e9d7ab', x - 4, y + h + 1.6, w + 9, 3, 1); return; }
  box(c, '#7a4a2c', x - 3, y + h + 1, w + 6, 6, 1); box(c, '#a8683e', x, y + h + 1, w + 3, 2, 1); for (let i = 0; i < 6; i++) { const q = x - 1 + i * (w + 2) / 5; oval(c, '#3f7044', q, y + h, 2.7, 2.4); oval(c, [RED, GOLD, '#f3a184'][i % 3], q + .8, y + h - 1.8, 1.6); }
};
const door = (c, x, y, w, h, [dark, mid]) => {
  box(c, '#b9ad8c', x - 6, -4, w + 12, 5, 1); box(c, '#efe4c2', x - 6, -4, w + 12, 1.6, 1); box(c, '#f6e4b8', x - 3.4, y - 3.4, w + 6.8, h - 1, [5, 5, 0, 0]); box(c, INK, x - .8, y - .8, w + 1.6, h - 2.4, [4, 4, 0, 0]);
  box(c, across(c, x, x + w, dark, mid), x, y, w, h - 4, [3, 3, 0, 0]); box(c, down(c, y, y + h, '#ffd98a', '#fff3c4'), x + 3, y + 3, w - 6, h * .46, 2); line(c, dark, 1.4, x + w / 2, y, x + w / 2, y + h - 4); veil(c, .3, () => box(c, SHADE, x, y, w, 3.5)); oval(c, GOLD, x + w / 2 + 3, y + h * .64, 1.5);
};
const awning = (c, x, y, w, h, n, a, b) => { // 줄무늬 차양과 그 그늘
  veil(c, .35, () => box(c, SHADE, x - 1, y + h, w - 4, 8)); const k = w / n;
  for (let i = 0; i < n; i++) { const [lit, dark] = i % 2 ? b : a, X = x + i * k; poly(c, across(c, x, x + w, dark, lit, lit), X + 1.4, y, X + k + 1.4, y, X + k, y + h, X, y + h); c.fillStyle = dark; c.beginPath(); c.arc(X + k / 2, y + h - .3, k / 2, 0, Math.PI); c.fill(); }
  box(c, '#fff6dc', x + 1, y - 1.4, w, 2.2, 1);
};
const bush = (c, x, y, s) => { veil(c, .4, () => oval(c, SHADE, x - 4 * s, y + 1, 12 * s, 3.4 * s)); for (const [a, b, r, col] of [[-6, -5, 6, '#24523c'], [5, -5, 6.4, '#2f6240'], [0, -9, 7, '#3f7044'], [3, -10, 4.6, '#6f9043'], [7, -7, 3.2, '#86a04a'], [4, -12, 2, '#b1b34e']]) oval(c, col, x + a * s, y + b * s, r * s, r * .86 * s); };
const barrel = (c, x, y) => { veil(c, .4, () => oval(c, SHADE, x - 4, y, 9, 3)); box(c, across(c, x - 7, x + 7, '#5b3a22', '#8a5a35', '#b98250'), x - 7, y - 17, 14, 17, 3); for (const q of [-14, -5]) box(c, across(c, x - 7, x + 7, '#3a4247', '#8d9896'), x - 7.4, y + q, 14.8, 2); oval(c, '#6b4528', x, y - 17, 6.6, 2.2); };
const lamp = (c, x, y, h) => { veil(c, .4, () => oval(c, SHADE, x - 4, y, 7, 2)); box(c, across(c, x - 1.5, x + 1.5, '#16232d', '#4a5b66'), x - 1.4, y - h, 2.8, h); box(c, INK, x - 4, y - 2.5, 8, 3, 1); veil(c, .28, () => oval(c, '#ffe28a', x, y - h - 4, 10)); poly(c, '#ffe9a3', x - 3.4, y - h - 8, x + 3.4, y - h - 8, x + 2.4, y - h, x - 2.4, y - h); poly(c, INK, x - 5, y - h - 8, x, y - h - 12, x + 5, y - h - 8); };

const tuftRow = c => { for (const [x, s] of [[-54, 1], [-40, .7], [-22, .8], [24, .9]]) for (const [col, d] of [['#2f5a3c', 0], ['#9aa748', 1.4]]) for (const a of [-3, 0, 3]) line(c, col, 1.5 * s, x + d + a * .5, 4, x + d + a * 1.3, 4 - (a ? 7 : 10) * s); };

// ── 멈춰 있는 부분 ──
export const still = {
  cert(c) { // 카메라 간판과 도장이 있는 인증센터
    ground(c, 84); walls(c, -48, -62, 114, 20, ['#a48b5e', '#dcc290', '#f1dcae', '#fff0cd'], 201);
    poly(c, '#123f4e', -78,-55, -51,-59, -36,-95, -44,-92); for (let i = 1; i < 5; i++) { const t = i / 5; line(c, '#0d3140', 1, -44 - 34 * t, -92 + 37 * t, -36 - 15 * t, -95 + 36 * t); }
    eave(c, -48, -62, 114, 20); tiles(c, 211, [[-54, -59], [76, -59], [58, -95], [-37, -95]], ['#184f61', '#2b7389', '#57a0ad'], 5);
    awning(c, -46, -55, 110, 10, 11, ['#fdd017', '#d0a00c'], ['#fff8e6', '#d9c8a0']);
    win(c, -36, -36, 20, 17, true); win(c, 40, -36, 18, 17, true); door(c, -3, -36, 28, 36, ['#1a4d5e', '#2f7f96']);
    // 벽에 붙은 금빛 인증 도장
    for (const x of [-32, 32]) { line(c, INK, 3, x * .45 + 8, -95, x * .45 + 8, -104); }
    veil(c, .35, () => box(c, SHADE, -19, -124, 46, 32, 6)); box(c, across(c, -15, 32, '#121f29', '#263a48', '#46606e'), -15, -126, 47, 32, 6); box(c, '#5b7582', -11, -126, 41, 2, 1); box(c, '#263a48', -3, -132, 20, 8, 3); box(c, '#6b8591', 1, -132, 14, 1.8, 1);
    box(c, '#c9ae78', -15, -114, 47, 3); oval(c, '#0e1920', 7.5, -109, 13.4); oval(c, '#e9dab3', 8, -109.6, 12); oval(c, '#16323f', 8, -109.6, 9.6); oval(c, TEAL, 8, -109.6, 7.6); oval(c, '#4b9ab2', 9.4, -111, 5); oval(c, '#bfe6e6', 11.4, -113, 2.3); oval(c, '#0e2a35', 7, -108.6, 2.4); oval(c, RED, 26, -120, 2.5); oval(c, '#ffb09a', 26.7, -120.8, .9);
    bush(c, -58, 5, .85); bush(c, 72, 3, .9);
    veil(c, .4, () => oval(c, SHADE, -28, 7, 10, 2.6)); poly(c, '#6b4528', -33,7, -29,-14, -13,-14, -11,7); poly(c, '#fff3d2', -30.4,4, -27,-12, -15,-12, -13.4,4); oval(c, GOLD, -21.8, -5, 5.2); line(c, INK, 1.8, -24.4, -5, -22.4, -3, -19, -7.4); // 확인 표시 입간판
  },
  plaza(c) { // 돌을 깐 둥근 광장과 분수
    veil(c, .42, () => oval(c, SHADE, -8, -30, 95, 45)); oval(c, '#8f8462', 0, -33, 91, 43); oval(c, '#d8caa2', 0, -38, 90, 42); oval(c, '#b8aa82', 0, -39.5, 82, 37); oval(c, '#ecdeb8', 0, -40, 80, 36);
    const r = rnd(301); c.save(); c.beginPath(); c.ellipse(0, -40, 80, 36, 0, 0, TAU); c.clip(); // 동심원으로 깐 돌
    for (let k = 4; k > 0; k--) { const R = 20 * k, n = 8 + k * 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * .2, b = (i + 1) / n * TAU + k * .2, q = r(); c.fillStyle = q < .25 ? '#d9c799' : q < .5 ? '#f6ebca' : q < .62 ? '#cdb98a' : '#e9dab3'; c.beginPath(); c.moveTo(0, -40); c.ellipse(0, -40, R, R * .45, 0, a, b); c.closePath(); c.fill(); c.strokeStyle = '#a8986f'; c.lineWidth = .8; c.stroke(); } }
    const g = c.createLinearGradient(80, -76, -80, -4); g.addColorStop(0, 'rgba(255,240,190,.35)'); g.addColorStop(.5, 'rgba(255,240,190,0)'); g.addColorStop(1, 'rgba(15,58,63,.3)'); c.fillStyle = g; c.fillRect(-90, -80, 180, 90); c.restore();
    for (const x of [-74, 74]) { veil(c, .4, () => oval(c, SHADE, x - 6, -35, 10, 3)); box(c, '#b9ad8c', x - 5, -40, 10, 5, 1); box(c, across(c, x - 2.4, x + 2.4, '#5b3a22', '#a8703f'), x - 2.2, -100, 4.4, 62); oval(c, '#c79a10', x, -102, 3.6); oval(c, '#ffe884', x + 1, -103, 1.5); }
    for (const x of [-52, 52]) { veil(c, .35, () => oval(c, SHADE, x - 4, -17, 13, 3)); box(c, '#5b3a22', x - 9, -22, 3, 5); box(c, '#5b3a22', x + 6, -22, 3, 5); box(c, '#8a5a35', x - 11, -25, 22, 3.4, 1); box(c, '#c08a54', x - 11, -25, 22, 1.3, 1); } // 앉아 쉬는 자리
    veil(c, .4, () => oval(c, SHADE, -7, -29, 39, 15)); oval(c, '#8f8462', 0, -30, 37, 15.5); c.fillStyle = across(c, -37, 37, '#a99a75', '#d8c79e', '#fbefcf'); c.beginPath(); c.ellipse(0, -30, 37, 15.5, 0, 0, Math.PI); c.lineTo(-37, -37); c.lineTo(37, -37); c.fill(); oval(c, '#fbf0d2', 0, -37, 37, 15); oval(c, '#9a8b66', 0, -37, 32, 12); oval(c, '#1f6379', 0, -36, 31, 11); oval(c, '#3f93a8', 2, -35.4, 27, 9); oval(c, '#7fc2c6', 7, -34, 17, 5);
    box(c, across(c, -6, 6, '#a99a75', '#e4d4aa', '#fff3d2'), -5.5, -62, 11, 27, 3); oval(c, '#a99a75', 0, -59, 17, 6); oval(c, '#fbf0d2', 0, -61.5, 17, 5.6); oval(c, '#4f9fb0', 0, -61.5, 13.5, 3.8);
  },
  rank(c) { // 기둥이 늘어선 랭킹 전당
    ground(c, 80); poly(c, '#14242f', -72,-74, -54,-79, -54,0, -72,-6); box(c, across(c, -54, 60, '#1d313f', '#2b4757', '#416576'), -54, -80, 114, 80); plaster(c, 321, -54, -80, 114, 80, '#6f94a0');
    win(c, -5, -70, 17, 20); box(c, RED, -31, -72, 11, 27, [0, 0, 5, 5]); box(c, '#e8725a', -23, -72, 3, 26); box(c, RED, 27, -72, 11, 27, [0, 0, 5, 5]); box(c, '#e8725a', 35, -72, 3, 26); for (const x of [-25.5, 32.5]) oval(c, GOLD, x, -60, 3.2);
    eave(c, -54, -80, 114, 18, 11);
    for (const x of [-50, -18, 16, 48]) { veil(c, .4, () => box(c, SHADE, x - 4, -76, 6, 74)); box(c, across(c, x, x + 9, '#b9a273', '#f3e2b6', '#fff6da'), x, -76, 9, 74); line(c, '#cdb988', .9, x + 3, -72, x + 3, -8); line(c, '#cdb988', .9, x + 6, -72, x + 6, -8); box(c, '#fff3cf', x - 2, -79, 13, 4, 1); box(c, '#d8c696', x - 2, -5, 13, 5, 1); }
    poly(c, '#6e2217', -82,-75, -62,-81, 1,-113, -8,-110); poly(c, across(c, -64, 70, '#9a3222', '#c8452f', '#ea7a5e'), -64,-80, 1,-114, 70,-80); poly(c, '#7d2618', -47,-83, 1,-107, 52,-83); poly(c, across(c, -47, 52, '#d9c08c', '#f8e6bb'), -42,-84, 1,-105, 47,-84); line(c, '#ffb7a0', 1.6, 1, -113, 69, -80.6); box(c, across(c, -66, 72, '#b9a273', '#fff3cf'), -66, -82, 138, 5, 1);
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const a = .5 + i * .5; c.save(); c.translate(1 + e * Math.sin(a) * 8, -92 + Math.cos(a) * 7); c.rotate(e * (1.2 - a)); oval(c, i > 2 ? '#8a9b3c' : '#5f7a35', 0, 0, 3, 1.4); c.restore(); } // 월계관
    veil(c, .4, () => oval(c, SHADE, -9, 3, 70, 6)); for (const [x, y, w, a, b, d] of [[-66, -26, 43, '#a89468', '#dcc896', '#f4e6bd'], [23, -19, 43, '#a89468', '#e2cf9e', '#fbeecb'], [-23, -38, 46, '#c4b080', '#f0dfb2', '#fff8e0']]) { box(c, across(c, x, x + w, a, b), x, y, w, -y + 2, 1); box(c, d, x - 1, y - 2, w + 2, 5, 1); veil(c, .2, () => box(c, SHADE, x, y + 3, w, 2)); }
    // 금빛 트로피
    box(c, across(c, -11, 12, '#6b4528', '#a8703f'), -10, -119, 22, 7, 1); box(c, '#9a7408', -7, -122, 16, 4, 1); c.strokeStyle = '#c79a10'; c.lineWidth = 4; c.beginPath(); c.arc(-10, -136, 7, 1.4, 4.9); c.moveTo(14, -143); c.arc(12, -136, 7, -1.7, 1.7); c.stroke(); c.strokeStyle = '#ffe884'; c.lineWidth = 1.2; c.beginPath(); c.arc(12.6, -136.6, 7.4, -1.6, .8); c.stroke();
    box(c, across(c, -3, 5, '#a87c08', '#fdd017'), -2, -128, 6, 8); c.fillStyle = across(c, -12, 14, '#b98a0a', '#fdd017', '#ffef9e'); c.beginPath(); c.moveTo(-12, -148); c.lineTo(14, -148); c.quadraticCurveTo(14, -127, 1, -125); c.quadraticCurveTo(-12, -127, -12, -148); c.fill(); oval(c, '#8f6a05', 1, -148, 13, 2.8); oval(c, '#ffe884', 1, -148.8, 13, 2.2); oval(c, '#a87c08', 1, -148.4, 10.6, 1.5); heart(c, '#c79a10', 1, -138, 4);
  },
  admin(c) { // 열쇠 간판이 걸린 통나무집
    ground(c, 64); box(c, across(c, 22, 38, '#6d6a5c', '#a39c84', '#cfc6a6'), 23, -88, 15, 40, 1); for (const [x, y, w] of [[24, -84, 6], [32, -79, 5], [25, -73, 7], [33, -68, 4]]) box(c, '#837c68', x, y, w, 3.4, 1); box(c, '#ddd3b2', 21, -90, 19, 4, 1); oval(c, INK, 30.5, -90, 6, 1.4);
    poly(c, '#4a2f1b', -60,-41, -42,-46, -42,0, -60,-5); for (let y = -38; y < 0; y += 9) line(c, '#33200f', 1.4, -60, y - 1, -42, y - 2);
    for (let i = 0; i < 5; i++) { const y = -46 + i * 9.2; box(c, across(c, -46, 50, '#7a4c2a', '#a87345', '#d09a63'), -46, y, 96, 9.4, 4.6); line(c, '#e0b07a', 1, -30, y + 2, 47, y + 2); line(c, '#6b4224', 1.5, -44, y + 9, 48, y + 9); oval(c, '#c99a68', -44, y + 4.7, 4, 4.5); oval(c, '#8a5a35', -44, y + 4.7, 2.2, 2.6); oval(c, '#ecc592', 49, y + 4.7, 4, 4.5); oval(c, '#b07c4c', 49, y + 4.7, 2.2, 2.6); }
    eave(c, -46, -46, 96, 14, 8); poly(c, '#2f1f13', -70,-37, -57,-41, 2,-84, -8,-81); poly(c, across(c, -60, 64, '#4a3120', '#6d4c33', '#96704c'), -60,-41, 2,-85, 64,-41, 52,-41, 2,-75, -48,-41); c.save(); c.beginPath(); c.moveTo(-50, -41); c.lineTo(2, -76); c.lineTo(54, -41); c.clip(); for (let i = 0; i < 9; i++) box(c, across(c, -50, 54, '#8a5a35', '#b98250'), -50 + i * 11.6, -78, 10.6, 38); veil(c, .35, () => poly(c, SHADE, -60,-41, 2,-84, 64,-41, 60,-36, 2,-74, -56,-36)); c.restore(); line(c, '#c79a6a', 1.4, 2, -84.6, 63, -41.6);
    veil(c, .4, () => oval(c, SHADE, .5, -55, 12)); oval(c, '#5b3a22', 2, -56, 12); oval(c, '#f3dfb4', 2.4, -56.4, 10); c.strokeStyle = '#c79a10'; c.lineWidth = 2.8; c.lineCap = 'butt'; c.beginPath(); c.arc(-2, -56.4, 3.4, 0, TAU); c.moveTo(1.4, -56.4); c.lineTo(10, -56.4); c.moveTo(6, -56.4); c.lineTo(6, -52); c.moveTo(9, -56.4); c.lineTo(9, -52.6); c.stroke();
    win(c, -34, -32, 15, 14, true); win(c, 26, -32, 15, 14, true); door(c, -8, -33, 22, 33, ['#5b3a22', '#96653b']); lamp(c, -54, 6, 24); barrel(c, 59, 4);
    veil(c, .4, () => oval(c, SHADE, -31, 4, 13, 3)); for (const [x, y] of [[-37, 0], [-30, 0], [-23, 0], [-33.5, -5.6], [-26.5, -5.6]]) { oval(c, '#6b4528', x, y, 3.8); oval(c, '#e0b480', x + .4, y - .3, 2.8); oval(c, '#b98250', x + .4, y - .3, 1.3); } // 장작
  },
  game(c) { // 전구 간판을 단 미니게임 가게
    ground(c, 74); walls(c, -44, -56, 104, 18, ['#a48b5e', '#dcc290', '#f1dcae', '#fff0cd'], 401); poly(c, '#7d745c', -66,-56, -44,-60, -44,-54, -66,-50); box(c, across(c, -46, 63, '#b9ad8c', '#fff3cf'), -46, -61, 109, 6, 1);
    eave(c, -44, -55, 104, 18, 6); awning(c, -46, -52, 110, 12, 11, ['#4bab72', '#2b7048'], ['#fff8e6', '#d9c8a0']); win(c, -35, -33, 20, 16); win(c, 34, -33, 20, 16); door(c, -4, -34, 26, 34, ['#8f2f1f', '#c8452f']);
    for (const x of [-34, 48]) box(c, INK, x, -66, 5, 8); veil(c, .35, () => box(c, SHADE, -62, -106, 122, 46, 7)); box(c, across(c, -58, 64, '#121f29', '#2b4050', '#4a6371'), -58, -110, 122, 48, 7); box(c, across(c, -53, 59, '#dfae08', '#fdd017', '#ffe66e'), -53, -105, 112, 38, 4);
    c.lineCap = c.lineJoin = 'round'; for (const x of [-30, 36]) { c.strokeStyle = INK; c.lineWidth = 2.4; for (const d of [-9, 9]) { c.beginPath(); c.arc(x + d, -78, 6, 0, TAU); c.stroke(); } line(c, INK, 2.2, x - 9, -78, x - 3, -88, x + 7, -88, x, -78, x - 9, -78); line(c, INK, 2.2, x + 9, -78, x + 6, -90); line(c, TEAL, 4.6, x - 4, -91, x + 2, -96); line(c, TEAL, 2.4, x + 2, -96, x + 7, -90); oval(c, RED, x + 5, -99.5, 3.2); }
    line(c, RED, 2.8, -11, -78, 17, -78); poly(c, RED, -16,-78, -8,-83, -8,-73); poly(c, RED, 22,-78, 14,-83, 14,-73);
    bush(c, -55, 5, .8); bush(c, 66, 3, .8);
  },
  photo(c) { // Weekly Photo 전광판. 사진 자리는 -119,-215에서 238x150
    veil(c, .32, () => oval(c, SHADE, -20, 5, 130, 13)); for (const x of [-92, 92]) { veil(c, .4, () => oval(c, SHADE, x - 7, 2, 15, 4.5)); box(c, across(c, x - 7, x + 7, '#4f3119', '#8a5a35', '#bd8652'), x - 7, -56, 14, 58, 2); poly(c, '#8d866f', x - 13,4, x - 9,-9, x + 10,-9, x + 14,4); poly(c, '#c9bf9d', x,4, x + 1,-9, x + 10,-9, x + 14,4); }
    veil(c, .3, () => box(c, SHADE, -98, -50, 192, 9)); box(c, '#4a2d18', -138, -227, 272, 184, 8); box(c, across(c, -134, 136, '#6b4326', '#96653b', '#c38d58'), -134, -232, 270, 182, 7);
    const r = rnd(501); c.save(); c.globalAlpha = .4; for (let i = 0; i < 90; i++) { const top = i % 2, x = -130 + r() * 250, y = top ? (r() < .5 ? -230 + r() * 9 : -60 + r() * 9) : -225 + r() * 165; if (top) line(c, r() < .5 ? '#5b3a22' : '#e0b07a', .9, x, y, Math.min(134, x + 10 + r() * 26), y); else { const q = r() < .5 ? -131 + r() * 6 : 127 + r() * 7; line(c, r() < .5 ? '#5b3a22' : '#e0b07a', .9, q, y, q, Math.min(-52, y + 14)); } } c.restore();
    line(c, '#e3b680', 1.6, -128, -231, 132, -231); box(c, '#a98f5f', -125, -221, 250, 162, 3); box(c, CREAM, -123, -220, 248, 160, 3); box(c, INK, -120, -216, 240, 152, 2);
    for (const [x, y] of [[-129, -226], [130, -226], [-129, -55], [130, -55]]) { oval(c, '#9a7408', x - .5, y + .6, 3.4); oval(c, GOLD, x, y, 2.8); oval(c, '#fff3b0', x + .8, y - .8, 1); }
    for (const x of [-70, 0, 70]) { line(c, INK, 2.4, x, -231, x, -240, x + 7, -243); poly(c, across(c, x, x + 18, '#16232d', '#4a5b66'), x + 5,-246, x + 14,-243, x + 14,-236, x + 1,-238); oval(c, '#ffe9a3', x + 7.5, -237, 5, 1.6); }
    bush(c, -112, 6, 1); bush(c, 112, 5, .9);
  },
  earth(c) { // 지구본 받침
    ground(c, 72); box(c, across(c, -62, 62, '#8f8462', '#cfc3a0'), -62, -12, 124, 14, 3); box(c, '#e9dfbd', -60, -13, 122, 4, 2); box(c, across(c, -50, 50, '#b19f73', '#e6d3a4', '#fff0cd'), -50, -44, 100, 32, 3); plaster(c, 601, -50, -40, 100, 28, '#fffdf0'); box(c, '#fff6da', -53, -47, 107, 6, 2); box(c, '#9a7408', -45, -39, 90, 23, 3); box(c, INK, -43.5, -37.5, 87, 20, 2);
    box(c, across(c, -7, 7, '#7a5a10', '#fdd017'), -6, -56, 12, 10, 2); oval(c, '#c79a10', 0, -47, 14, 3); bush(c, -58, 6, .7); bush(c, 60, 5, .7);
  },
  sign(c) { // '건설 중' 표지판: 나무 기둥, 줄무늬 가로대, 쌓아 둔 흙과 삽
    veil(c, .34, () => oval(c, SHADE, -12, 3, 58, 9)); for (const x of [-34, 34]) { veil(c, .4, () => oval(c, SHADE, x - 5, 1, 9, 3)); box(c, across(c, x - 4, x + 4, '#4f3119', '#8a5a35', '#bd8652'), x - 4, -74, 8, 75, 2); }
    veil(c, .3, () => box(c, SHADE, -50, -76, 98, 42, 5)); box(c, '#4a2d18', -50, -80, 100, 42, 5); box(c, across(c, -48, 51, '#dfae08', '#fdd017', '#ffe66e'), -48, -82, 99, 41, 4); c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(-44.5, -78.5, 92, 34, 3); c.stroke();
    for (const [x, y] of [[-41, -75], [44, -75], [-41, -48], [44, -48]]) { oval(c, '#9a7408', x, y, 1.7); oval(c, '#fff3b0', x + .4, y - .4, .8); }
    c.save(); c.beginPath(); c.roundRect(-46, -29, 92, 12, 2); c.clip(); box(c, CREAM, -46, -29, 92, 12); for (let x = -58; x < 50; x += 20) poly(c, RED, x, -17, x + 10, -17, x + 20, -29, x + 10, -29); c.globalAlpha = .25; box(c, SHADE, -46, -20, 92, 3); c.restore();
    poly(c, '#6b5433', 30,5, 40,-7, 52,-12, 64,-5, 74,5); poly(c, '#a88c5c', 44,5, 50,-11, 53,-12, 64,-5, 74,5); poly(c, '#c9ae78', 56,-9, 64,-5, 70,2, 60,-1); line(c, '#8a5a35', 2.6, 50, -8, 60, -36); line(c, '#c08a54', 1, 50.8, -8, 60.8, -36); line(c, '#5b3a22', 3, 56, -37, 64.5, -34.5); tuftRow(c);
  },
  banner(c, { colors: [dark, mid, lit] }) { // 미니게임 배너: 나무 기둥 두 개에 걸린 간판. 색만 게임마다 바뀐다
    veil(c, .34, () => oval(c, SHADE, -14, 3, 72, 10)); for (const x of [-50, 50]) { veil(c, .4, () => oval(c, SHADE, x - 6, 1, 11, 3.6)); box(c, across(c, x - 5, x + 5, '#4f3119', '#8a5a35', '#bd8652'), x - 5, -104, 10, 105, 2); oval(c, '#c79a10', x, -106, 5); oval(c, '#ffe884', x + 1.4, -107.4, 2); }
    box(c, across(c, -62, 64, '#5b3a22', '#96653b', '#c38d58'), -62, -99, 124, 7, 2); for (const x of [-34, 34]) line(c, INK, 2, x, -92, x, -84);
    veil(c, .32, () => box(c, SHADE, -62, -80, 120, 62, 7)); box(c, '#4a2d18', -61, -85, 122, 62, 7); box(c, across(c, -58, 62, dark, mid, lit), -58, -87, 120, 61, 6); c.strokeStyle = CREAM; c.lineWidth = 2; c.beginPath(); c.roundRect(-53, -82, 110, 51, 4); c.stroke(); tuftRow(c);
  },
};

// ── 움직이는 부분과 글자 ──
export const live = {
  cert() {},
  plaza(c, t) {
    c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-74, -98); c.quadraticCurveTo(0, -68, 74, -98); c.stroke();
    for (let i = 1; i < 11; i++) { const u = i / 11, x = -74 + 148 * u, y = -98 + 60 * u * (1 - u), s = Math.sin(t * 3 + i) * 1.8, [a, b] = [['#8f2f1f', '#dd5a42'], ['#c79a10', '#ffdf4a'], ['#174a5a', '#3a8aa0']][i % 3]; poly(c, a, x - 5.4, y, x + 5.4, y, x + s, y + 13); poly(c, b, x, y, x + 5.4, y, x + s, y + 13); }
    for (let i = 0; i < 3; i++) { const u = (t * .45 + i / 3) % 1; c.globalAlpha = (1 - u) * .8; c.strokeStyle = '#dff3f0'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -35.6, 8 + u * 20, 2.6 + u * 6.4, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < 10; i++) { const u = (t * .8 + i / 10) % 1, a = i % 2 ? 1 : -1; oval(c, i % 3 ? '#cfeaf0' : '#fff', a * u * (18 + i % 3 * 4), -65 - Math.sin(u * Math.PI) * 12 + u * 28, 1.5 + (i % 3) * .4); }
    heart(c, '#8f2a1c', -1.4, -80, 14.6); heart(c, '#dd4f38', 0, -81.5, 14); oval(c, '#f58a72', 6.4, -87, 4.6, 3.6); oval(c, '#ffffffcc', 8, -88.6, 2.4, 1.7);
  },
  rank(c, t) {
    c.fillStyle = INK; c.textAlign = 'center'; c.font = '21px "Black Han Sans",sans-serif'; c.fillText('1', 0, -11); c.font = '15px "Black Han Sans",sans-serif'; c.fillText('2', -44.5, -6); c.fillText('3', 44.5, -2);
    const k = Math.max(0, Math.sin(t * 2)) * 6; if (k) poly(c, '#fffbe6', 8, -144 - k, 9.2, -145.2, 8 + k, -144, 9.2, -142.8, 8, -144 + k, 6.8, -142.8, 8 - k, -144, 6.8, -145.2);
  },
  admin(c, t) { for (let i = 0; i < 4; i++) { const u = (t * .28 + i / 4) % 1; c.globalAlpha = Math.min(1, u * 6) * (1 - u) * .6; oval(c, i % 2 ? '#f6e6c4' : '#dfd6c0', 30 - u * 12 + Math.sin(u * 6 + i) * 4, -92 - u * 32, 3.5 + u * 8); } c.globalAlpha = 1; },
  game(c, t) { const n = 13; for (let i = 0; i < n * 2; i++) { const on = (i + Math.floor(t * 2.5)) % 3 === 0; oval(c, on ? '#fffbe0' : '#b98a2a', -53 + (i % n) * 112 / (n - 1), i < n ? -107.6 : -64.4, on ? 1.9 : 1.4); } },
  photo(c, now, next, mix) { // now와 next는 미리 줄여 둔 사진, mix는 겹쳐 넘어가는 정도(0~1)
    if (now) { c.drawImage(now, -119, -215, 238, 150); if (next && mix > 0) { c.globalAlpha = mix; c.drawImage(next, -119, -215, 238, 150); c.globalAlpha = 1; } return; }
    poly(c, '#5b8fa0', -119,-215, 119,-215, 119,-65, -119,-65); poly(c, '#33525f', -119,-65, -30,-168, 50,-65); poly(c, '#8b765b', -30,-168, 50,-65, -14,-65); oval(c, GOLD, 78, -184, 13);
    c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.font = '21px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText('멋진 사진을 기다립니다', 0, -84);
  },
  sign(c) { c.fillStyle = INK; c.textAlign = 'center'; c.font = '25px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText('건설 중', 1.5, -52.5); },
  banner(c, { icon }) { c.fillStyle = CREAM; c.textAlign = 'center'; c.font = '36px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText(icon, 2, -43); },
  earth(c, text) { c.fillStyle = GOLD; c.textAlign = 'center'; c.font = '17px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText(text, 0, -21.5); },
};

// 한 번 그린 그림을 화면 배율에 맞춰 보관한다. 배율이나 지구본의 자리가 바뀔 때만 다시 그린다
const kept = new Map(), ROOM = { photo: [158, 256, 22], earth: [100, 168, 20], plaza: [106, 112, 20] };
export const building = (c, id, scale, at, spot) => {
  const [half, up, low] = ROOM[id] || [108, 156, 20], k = Math.min(3, scale), key = `${k}/${at ? `${at.lon},${at.lat}` : ''}`; let s = kept.get(id);
  if (s?.key !== key) {
    const pic = document.createElement('canvas'); pic.width = Math.ceil(half * 2 * k); pic.height = Math.ceil((up + low) * k); const g = pic.getContext('2d'); g.scale(k, k); g.translate(half, up); g.lineCap = 'butt'; (still[id] || still.banner)(g, spot);
    if (at) { // 놋쇠 고리에 걸린 지구본
      g.lineCap = 'round'; for (const [col, w, d] of [['#6b4a10', 7, 0], ['#c79a10', 5, 0], ['#ffe884', 1.4, 1.2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(d, -104 - d, 56, -1, 2.3); g.stroke(); }
      globe(g, 0, -104, 48, at, true); const v = g.createRadialGradient(18, -122, 8, 0, -104, 50); v.addColorStop(0, 'rgba(255,246,214,.3)'); v.addColorStop(.45, 'rgba(255,246,214,0)'); v.addColorStop(1, 'rgba(8,38,50,.55)'); oval(g, v, 0, -104, 48); for (const e of [[29, -152], [-37, -62]]) oval(g, '#fdd017', ...e, 4);
    }
    kept.set(id, s = { key, pic });
  }
  c.drawImage(s.pic, -half, -up, half * 2, up + low);
};
