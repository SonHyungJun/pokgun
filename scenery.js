// 마을의 풍경: 포스터처럼 오른쪽 위에서 햇빛이 오고, 그늘과 그림자는 왼쪽 아래로 진다
import { ZONE as W, H, START, SPOTS, STAND, BOARD, EARTH, GAME, LANES, river, dist, nearest } from './map.js?v=22';

const TAU = Math.PI * 2, SHADE = '#0f3a3f'; // SHADE: 검은색 대신 쓰는 짙은 청록 그림자
export const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
export const mix = (a, b, t) => { const n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), p = n(a), q = n(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const poly = (c, fill, pts) => { c.fillStyle = fill; c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.closePath(); c.fill(); };
export const oval = (c, fill, x, y, rx, ry = rx, a = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const trace = (c, lines, dx = 0, dy = 0) => { c.beginPath(); for (const pts of lines) pts.forEach((p, i) => i ? c.lineTo(p.x + dx, p.y + dy) : c.moveTo(p.x + dx, p.y + dy)); };
// 붓 한 번: 양 끝이 가늘고 가운데가 도톰한 자국
export const dab = (c, x, y, l, w, a) => { const u = Math.cos(a) * l / 2, v = Math.sin(a) * l / 2, p = -Math.sin(a) * w, q = Math.cos(a) * w; c.moveTo(x - u, y - v); c.quadraticCurveTo(x + p, y + q, x + u, y + v); c.quadraticCurveTo(x - p * .7, y - q * .7, x - u, y - v); };
// 넓은 얼룩을 만드는 부드러운 잡음(0~1)
export const noise = seed => {
  const r = rnd(seed), N = 32, g = Array.from({ length: N * N }, r), at = (x, y) => g[(y & N - 1) * N + (x & N - 1)], s = t => t * t * (3 - 2 * t);
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j), a = at(i, j) + (at(i + 1, j) - at(i, j)) * u, b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u; return a + (b - a) * v; };
};
const rough = (r, pts, amp, depth = 4) => { // 곧은 능선을 바위처럼 거칠게
  for (let d = 0; d < depth; d++, amp /= 2) pts = pts.flatMap((p, i) => { const q = pts[i + 1]; return q ? [p, [(p[0] + q[0]) / 2 + (r() - .5) * amp, (p[1] + q[1]) / 2 + (r() - .5) * amp]] : [p]; });
  return pts;
};

// ── 하늘과 산 ──
export const cloud = (c, x, y, s, puffs) => {
  const shape = () => { c.beginPath(); for (const [a, b, r] of puffs) { c.moveTo(x + (a + r) * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } };
  c.save(); c.beginPath(); c.rect(x - 200 * s, y - 200 * s, 400 * s, 206 * s); c.clip(); // 아래는 평평하게
  shape(); c.fillStyle = '#d3bf98'; c.fill(); shape(); c.clip();
  for (const [col, d, k] of [['#e8d6b0', 5, .95], ['#f8e9c8', 11, .82]]) { c.fillStyle = col; c.beginPath(); for (const [a, b, r] of puffs) { const q = r * k * s, X = x + (a + d) * s, Y = y + (b - d) * s; c.moveTo(X + q, Y); c.arc(X, Y, q, 0, TAU); } c.fill(); }
  c.restore();
};
export const PUFF = [[-96, 2, 20], [-66, -8, 28], [-34, -26, 34], [2, -50, 42], [38, -30, 34], [70, -10, 26], [100, 2, 18]];
export const PUFF2 = [[-80, 4, 16], [-52, -10, 26], [-16, -22, 32], [24, -14, 28], [58, -4, 22], [88, 6, 13]];
// 한 봉우리. 꼭대기에서 내려오는 등줄기의 왼쪽은 그늘, 오른쪽은 햇빛
export const peak = (c, seed, [x, y], left, right, base, [dark, shade, lit, glow], marks, bend = .1) => {
  const r = rnd(seed), h = base - y, L = rough(r, [[left, base], [x - (x - left) * .45, y + h * .52], [x, y]], h * .1), R = rough(r, [[x, y], [x + (right - x) * .4, y + h * .42], [right, base]], h * .1);
  const spine = rough(r, [[x, y], [x - h * bend * .4, y + h * .35], [x + h * bend * .5, y + h * .65], [x - h * bend, base]], h * .12, 5);
  poly(c, shade, [...L, ...R]); poly(c, lit, [...R, ...[...spine].reverse()]);
  c.save(); c.beginPath(); for (const p of [...L, ...R]) c.lineTo(...p); c.clip();
  const side = (col, n, from, to, tilt, w) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const t = .06 + r() * .94, sx = spine[Math.floor(t * (spine.length - 1))], u = from + (to - from) * r(), reach = u < 0 ? (x - left) * t : (right - x) * t; dab(c, sx[0] + u * reach, sx[1] + Math.abs(u) * h * .05, h * (.05 + r() * .13), h * w * (.5 + r()), tilt + (r() - .5) * .3); } c.fill(); };
  side(dark, marks, -.95, -.05, 2.1, .012); side(mix(shade, lit, .28), marks * .6, -.9, -.1, 2.15, .008);
  side(glow, marks, .03, .85, 1.02, .013); side(shade, marks * .8, .02, .95, 1.0, .012);
  c.restore();
};
export const mist = (c, y, h, a, col = '190,214,204', w = W) => { const g = c.createLinearGradient(0, y - h, 0, y + h * .5); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.7, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, y - h, w, h * 1.5); };
export const ridge = (c, seed, pts, amp, [base, light, dark], n, tilt) => { // 붓 자국이 있는 초록 산자락
  const r = rnd(seed), top = rough(r, pts, amp), at = x => { const i = top.findIndex(p => p[0] >= x); return (top[i] || top.at(-1))[1]; };
  c.save(); c.beginPath(); for (const p of top) c.lineTo(...p); c.lineTo(top.at(-1)[0], 560); c.lineTo(top[0][0], 560); c.closePath(); c.fillStyle = base; c.fill(); c.clip();
  const x0 = top[0][0], x1 = top.at(-1)[0];
  for (const [col, k, w] of [[dark, 1, 5], [light, .8, 3.4]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * k; i++) { const x = x0 + r() * (x1 - x0), y = at(x) + 4 + r() * r() * 120; dab(c, x, y, 18 + r() * 34, w * (.6 + r()), tilt + (r() - .5) * .4); } c.fill(); }
  c.restore();
};
// 하늘은 산과 따로 그려서, 그 사이로 구름이 흐르게 한다
export const paintSky = c => {
  const r = rnd(7), sky = c.createLinearGradient(0, 0, 0, 440); for (const [t, v] of [[0, '#27677b'], [.5, '#4a8c9b'], [.82, '#9cc3bd'], [1, '#ecdcb4']]) sky.addColorStop(t, v);
  c.fillStyle = sky; c.fillRect(0, 0, W, 540);
  c.globalAlpha = .07; for (const col of ['#f8e3b8', '#174d60']) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 90; i++) dab(c, r() * W, r() * 330, 90 + r() * 160, 3 + r() * 6, (r() - .5) * .12); c.fill(); } c.globalAlpha = 1;
};
const mountains = c => {
  const far = ['#5b93a4', '#6b9fad', '#93b9b8', '#b4cdc0'];
  peak(c, 11, [100, 330], -60, 260, 460, far, 26); peak(c, 12, [262, 292], 110, 440, 460, far, 34); peak(c, 13, [845, 318], 690, 1000, 460, far, 30); peak(c, 14, [1010, 284], 860, 1190, 460, far, 34); peak(c, 15, [1170, 322], 1040, 1330, 460, far, 26);
  mist(c, 440, 110, .55);
  peak(c, 21, [428, 262], 200, 640, 490, ['#335f6e', '#3f7180', '#6f8f85', '#8fa68c'], 60); peak(c, 22, [800, 272], 610, 1010, 490, ['#335f6e', '#3f7180', '#718f82', '#93a88a'], 60);
  mist(c, 452, 120, .4);
  peak(c, 31, [600, 82], 235, 985, 505, ['#1f4453', '#2d5463', '#94785a', '#b99a70'], 190, .13); // 포스터의 뾰족한 산
  // 산비탈을 타고 오르는 풀빛: 왼쪽 비탈과 오른쪽 비탈의 결을 따라 눕힌다
  c.save(); for (const [s, n, l, d] of [[51, 150, '#4f7a5c', '#4b7050'], [52, 130, '#83924f', '#335c50']]) for (const e of [-1, 1]) { const q = rnd(s + e); c.fillStyle = e > 0 ? l : d; c.globalAlpha = .7; c.beginPath(); for (let i = 0; i < n; i++) { const t = q(), y = 508 - t * t * 175, half = (y - 82) * .84, x = 600 + e * (.04 + q() * .9) * half; dab(c, x, y, 16 + q() * 34, 2.5 + q() * 4, e > 0 ? .72 : 2.42); } c.fill(); } c.restore();
  mist(c, 478, 105, .5, '170,200,178');
  ridge(c, 61, [[-20, 392], [120, 405], [250, 446], [380, 470], [520, 484]], 26, ['#3f6b4a', '#75893f', '#28523f'], 190, .5);
  ridge(c, 62, [[690, 486], [830, 462], [960, 432], [1090, 398], [1220, 372]], 26, ['#35614a', '#6b8140', '#234b3d'], 200, 2.62);
  ridge(c, 63, [[330, 486], [430, 462], [540, 470], [640, 452], [760, 466], [900, 486]], 14, ['#4b7352', '#7b8f4b', '#325c47'], 130, .2);
  mist(c, 484, 60, .4, '184,206,166');
  const q = rnd(88); for (let x = -10; x < W + 10; x += 5 + q() * 9) { const u = x < 560 ? x / 560 : (x - 560) / 640, y = (x < 560 ? 470 - 80 * u * (1 - u) + 10 * u : 480 - 26 * u - 42 * u * (1 - u)) + 4, h = 7 + q() * 11; if (q() < .22) { x += 14; continue; } poly(c, '#2f5c4c', [[x - 4, y], [x, y - h], [x + 4, y]]); poly(c, '#5d8055', [[x + .4, y], [x, y - h], [x + 4, y]]); } // 멀리 보이는 숲
};

// ── 들판 ──
export const shore = (p, line, gap) => dist(line[nearest(line, p)], p) < gap;
export const spots = (x, y) => SPOTS.some(b => Math.abs(x - b.x) < b.w / 2 + 12 && y > b.y - b.h - 10 && y < b.y + 24);
export const horizon = c => { c.beginPath(); c.moveTo(0, 470); c.quadraticCurveTo(250, 430, 560, 480); c.quadraticCurveTo(850, 446, W, 454); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); };
export const blot = (c, x, y, R, up) => { c.save(); c.translate(x, y); c.scale(1, .42); const q = c.createRadialGradient(0, 0, 0, 0, 0, R); q.addColorStop(0, up ? 'rgba(178,176,74,.42)' : 'rgba(30,82,62,.4)'); q.addColorStop(1, up ? 'rgba(178,176,74,0)' : 'rgba(30,82,62,0)'); c.fillStyle = q; c.fillRect(-R, -R, R * 2, R * 2); c.restore(); };
export const SOIL = [[0, '#6f9067'], [.14, '#638348'], [.5, '#6a8440'], [1, '#768a39']];
export const meadow = (c, more) => { // more: 이웃 구역이 이어서 그릴 부분 { edge, blots }
 
  const r = rnd(41), n = noise(5), g = c.createLinearGradient(0, 440, 0, H); for (const [t, v] of SOIL) g.addColorStop(t, v);
  c.save(); (more?.edge || horizon)(c); c.fillStyle = g; c.fill(); c.clip();
  // 해가 드는 언덕과 그늘진 골짜기: 큰 얼룩
  for (let i = 0; i < 46; i++) { const x = r() * W, y = 490 + r() * (H - 470), R = 90 + r() * 170, up = i % 2; blot(c, x, y, R, up); }
  more?.blots(c);
  // 붓 자국: 잡음이 높은 곳은 밝은 풀, 낮은 곳은 짙은 풀이 모인다. 멀수록 작다
  const tone = { '#94a044': [], '#7f9441': [], '#41693d': [], '#2f5a40': [] }, keys = Object.keys(tone);
  for (let i = 0; i < 2600; i++) { const y = 470 + r() ** .85 * (H - 460), x = r() * W, v = n(x / 130, y / 70), k = v > .66 ? 0 : v > .53 ? 1 : v < .33 ? 3 : v < .45 ? 2 : -1; if (k >= 0) tone[keys[k]].push([x, y, .45 + (y - 460) / 1100]); }
  if (more) { const q = rnd(42); for (let i = 0; i < 2600; i++) { const y = 470 + q() ** .85 * (H - 460), x = W + 30 + q() * W, v = n(x / 130, y / 70), k = v > .66 ? 0 : v > .53 ? 1 : v < .33 ? 3 : v < .45 ? 2 : -1; if (k >= 0) tone[keys[k]].push([x, y, .45 + (y - 460) / 1100]); } }
  for (const k of keys) { c.fillStyle = k; c.globalAlpha = .5; c.beginPath(); for (const [x, y, s] of tone[k]) dab(c, x, y, (22 + r() * 46) * s, (2.4 + r() * 4.6) * s, -.12 + (n(x / 200, y / 200) - .5) * 1.1); c.fill(); }
  c.globalAlpha = 1; c.restore();
};
export const tuft = (c, x, y, s, r) => { for (const [col, d] of [['#2f5a3c', -1], ['#9aa748', 1]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 3; i++) dab(c, x + (i - 1) * 2.6 * s + d, y - 4 * s, (9 + r() * 5) * s, 1.3 * s, -Math.PI / 2 + (i - 1) * .38 + d * .12); c.fill(); } };
export const stone = (c, x, y, s) => { oval(c, SHADE + '66', x - 2 * s, y + 1.5 * s, 7 * s, 3 * s); oval(c, '#77796a', x, y - 1.5 * s, 6 * s, 4 * s); oval(c, '#b9b394', x + 1.4 * s, y - 2.8 * s, 3.8 * s, 2.2 * s); };
const PATHS = [[[735, 1222], [845, 1335], [BOARD.door.x + 20, BOARD.door.y]], [[790, 1105], [858, 985], [EARTH.door.x + 15, EARTH.door.y]], [[800, 1128], [890, 1122], [GAME.door.x + 15, GAME.door.y]]]; // 건물로 가는 흙길
const along = ([a, m, b], t) => { const f = j => (1 - t) ** 2 * a[j] + 2 * t * (1 - t) * m[j] + t * t * b[j]; return { x: f(0), y: f(1) }; };
const onPath = (p, gap) => PATHS.some(q => { for (let t = 0; t <= 1; t += .1) if (dist(along(q, t), p) < gap) return true; });
export const edges = (c, pts) => { // 길가와 물가의 풀과 돌, 무리 지어 핀 꽃
  const r = rnd(77), free = (x, y) => x > 0 && x < W && y > 500 && y < H && !spots(x, y) && !shore({ x, y }, pts, 33) && !onPath({ x, y }, 20);
  for (const [line, a, b] of [[pts, 34, 48], [river, 30, 42]]) for (let i = 6; i < line.length - 1; i++) { const p = line[i], q = line[i + 1], l = dist(p, q) || 1; for (const e of [-1, 1]) if (r() < .72) { const d = a + r() * (b - a), x = p.x - (q.y - p.y) / l * d * e, y = p.y + (q.x - p.x) / l * d * e; if (!free(x, y) || shore({ x, y }, river, 26)) continue; if (r() < .17) stone(c, x, y, .6 + r() * .7); else tuft(c, x, y, .7 + r() * .5, r); } }
  for (let i = 0; i < 34; i++) { const X = r() * W, Y = 540 + r() * (H - 560), col = ['#f8e3b8', '#fdd017', '#e98b6b'][i % 3]; for (let k = 0; k < 8; k++) { const x = X + (r() - .5) * 62, y = Y + (r() - .5) * 26; if (!free(x, y) || shore({ x, y }, river, 30)) continue; oval(c, '#2f5a3c', x - .8, y + 1.6, 2.2, 1.2); oval(c, col, x, y, 1.9); oval(c, '#fff6dc', x + .6, y - .6, .8); } }
  for (let i = 0; i < 90; i++) { const x = r() * W, y = 540 + r() * (H - 550); if (free(x, y) && !shore({ x, y }, river, 32)) tuft(c, x, y, .6 + r() * .5, r); }
};

// ── 강 ──
const water = c => {
  const run = (col, w, dx = 0, dy = 0) => { c.fillStyle = col; for (let i = 0; i < river.length; i++) { const p = river[i], q = river[i + 1] || p, R = w / 2 * Math.min(1, .16 + i / 48); for (let k = 0; k < 1; k += .25) { c.beginPath(); c.arc(p.x + (q.x - p.x) * k + dx, p.y + (q.y - p.y) * k + dy, R, 0, TAU); c.fill(); } } };
  run('#3f6540', 62); run('#a98f5f', 54, 1, 1); run('#d8c48f', 50, -1, -1); // 풀, 흙, 모래
  run('#1f5f73', 44, 0, 0); run('#8ec6c4', 42, -1, 1.5); run('#4f9fb0', 38, -.5, 1); run('#3a8aa0', 28, 1, 1); run('#2a7389', 16, 2, 1); // 물가는 밝고 가운데는 깊다
  const r = rnd(19);
  for (const [col, n, w, a] of [['#a9d8d2', 210, 1.5, .6], ['#1f6379', 120, 2, .45], ['#fff3cf', 70, 1.3, .9]]) {
    c.fillStyle = col; c.globalAlpha = a; c.beginPath();
    for (let i = 0; i < n; i++) { const k = 8 + Math.floor(r() * (river.length - 10)), p = river[k], q = river[k + 1], s = Math.min(1, .16 + k / 48), l = dist(p, q) || 1, d = (r() - .5) * 30 * s; dab(c, p.x - (q.y - p.y) / l * d, p.y + (q.x - p.x) / l * d, (7 + r() * 15) * s, w * s, Math.atan2(q.y - p.y, q.x - p.x) + (r() - .5) * .25); }
    c.fill();
  }
  c.globalAlpha = 1;
};

// ── 길 ──
const paths = c => {
  const r = rnd(23); c.lineCap = 'round';
  for (const [col, w, d] of [['#3f6540', 38, 1], ['#a08457', 33, 0], ['#c9ae78', 27, -1], ['#d9c28e', 13, -2]]) { c.beginPath(); for (const [a, m, b] of PATHS) { c.moveTo(a[0] - d, a[1] + d); c.quadraticCurveTo(m[0] - d, m[1] + d, b[0] - d, b[1] + d); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  for (const q of PATHS) for (let i = 0; i < 26; i++) { const p = along(q, r()); oval(c, i % 2 ? '#a88c5c' : '#ead7a6', p.x + (r() - .5) * 22, p.y + (r() - .5) * 20, 1 + r() * 1.6, .8 + r()); }
};
export const road = (c, pts, admin, east) => // east: 들판의 둥근 길까지 그린다
  {
  const e = pts.at(-1), r = rnd(31), lanes = east ? LANES : LANES.slice(0, 1), all = [pts, ...lanes]; c.lineJoin = c.lineCap = 'round';
  const lay = (col, w, dx, dy, k = 0) => { trace(c, all, dx, dy); c.strokeStyle = col; c.lineWidth = w; c.stroke(); if (!admin) oval(c, col, e.x + dx, e.y + dy, 17 + w / 2 + k, 7 + w / 2 + k); }; // 길 끝은 전망대
  c.globalAlpha = .5; lay(SHADE, 62, -6, 12); c.globalAlpha = 1;
  lay('#8d8368', 58, -1, 8); lay('#a89c7c', 58, 0, 5); lay('#e6d8b0', 58, 0, 0); lay('#b9ad8c', 51, 0, 1); lay('#6f7a7a', 48, 0, 0); lay('#8b918d', 45, 1, 1.5); // 턱의 옆면, 윗면, 안쪽 그늘, 아스팔트
  // 바퀴가 지나 반들거리는 두 줄과 가운데의 마른 자리
  const marks = [pts, LANES[0].slice(5, -4), ...lanes.slice(1)], side = d => { c.beginPath(); for (const q of marks) q.forEach((p, i) => { const a = q[i - 1] || p, b = q[i + 1] || p, l = dist(a, b) || 1; c[i ? 'lineTo' : 'moveTo'](p.x - (b.y - a.y) / l * d, p.y + (b.x - a.x) / l * d); }); };
  for (const [d, col, w, a] of [[-11, '#6d7678', 8, .32], [11, '#6d7678', 8, .32], [0, '#b3b3a4', 5, .35], [-19, '#a7aaa0', 4, .4], [19, '#a7aaa0', 4, .4]]) { side(d); c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = a; c.stroke(); }
  const grit = (pts, r) => { for (const [col, n] of [['#5f696b', 420], ['#bcbcae', 360]]) { c.fillStyle = col; c.globalAlpha = .4; c.beginPath(); for (let i = 0; i < n; i++) { const p = pts[Math.floor(r() * pts.length)], q = r() * TAU, d = r() * 21; dab(c, p.x + Math.cos(q) * d, p.y + Math.sin(q) * d, 3 + r() * 7, .9, r() * 3); } c.fill(); } };
  grit(pts, r); grit(LANES.flat(), rnd(32));
  c.globalAlpha = 1; trace(c, marks); c.setLineDash([18, 16]); c.strokeStyle = '#5f696b'; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = '#f8e3b8'; c.lineWidth = 3.4; c.stroke(); c.setLineDash([]);
};
// 들판으로 가는 길과 겹치는가. 길을 가리는 키 큰 나무도 센다
export const blocks = (t, lines) => lines.some(l => dist(l[nearest(l, t)], t) < 62 || [35, 62].some(h => shore({ x: t.x, y: t.y - h * t.s }, l, 27)));
const flag = c => { c.save(); c.translate(START.x - 5, START.y + 48); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#27343c' : '#f4efe0'; c.fillRect(-24 + i * 4.8, j * 5, 4.8, 5); } c.restore(); };

// ── 나무: 침엽수 3가지(0~2), 활엽수 3가지(3~5). 한 번 그려 둔 그림을 계속 쓴다 ──
const SIZE = 104, FOOT = 90, FINE = 4, sprites = new Map();
const PINE = [['#173f38', '#24573f', '#4c7a45', '#86984a'], ['#1b4640', '#2b6150', '#4f8159', '#8aa35c'], ['#1f4430', '#35603a', '#647f3c', '#a0a046']];
const LEAF = [['#1f4a33', '#356339', '#64853d', '#a3a944'], ['#24523c', '#3f7044', '#739243', '#b1b34e'], ['#3a5330', '#5f7434', '#92953a', '#c9b44c']];
const drawTree = (c, kind) => {
  const r = rnd(131 + kind * 17), pal = (kind < 3 ? PINE : LEAF)[kind % 3], [dark, mid, lit, glow] = pal;
  c.save(); c.globalAlpha = .42; oval(c, SHADE, -9, 1, 23, 6.5, -.06); c.globalAlpha = .5; oval(c, SHADE, -2, 0, 9, 3); c.restore();
  const trunk = (w, h) => { poly(c, '#4a3524', [[-w, 0], [-w * .7, -h], [w * .7, -h], [w * 1.1, 0]]); poly(c, '#8f6840', [[w * .15, 0], [w * .15, -h], [w * .7, -h], [w * 1.1, 0]]); };
  if (kind < 3) {
    const [tall, wide, rows] = [[70, 24, 5], [80, 17, 6], [60, 28, 4]][kind]; trunk(3, 14);
    for (let i = 0; i < rows; i++) { // 아래 가지부터 위로 겹쳐 쌓는다
      const t = i / rows, y = -8 - t * (tall - 8) * .92, w = wide * (1 - t * .8), h = tall / rows * 1.75, teeth = 5, low = [];
      for (let k = 0; k <= teeth * 2; k++) { const u = k / teeth - 1; low.push([u * w, y + (k % 2 ? -3.4 : 1.6) * (1 - t * .5) + (1 - u * u) * 3.4 + (r() - .5) * 1.4]); }
      poly(c, dark, [[0, y - h], ...low.map(([a, b]) => [a - .6, b + 1.6])]); poly(c, mid, [[0, y - h], ...low]);
      poly(c, lit, [[.5, y - h], ...low.filter(p => p[0] >= w * .12), [w * .1, y - 1]]);
      c.fillStyle = glow; c.beginPath(); for (let k = 0; k < 4; k++) { const u = .35 + r() * .5, v = r() * .6; dab(c, u * w * (1 - v * .7), y - v * h * .6 - 1, 5.5, 1.1, .75); } c.fill();
      c.fillStyle = dark; c.beginPath(); for (let k = 0; k < 4; k++) { const u = .2 + r() * .6, v = r() * .5; dab(c, -u * w * (1 - v), y - v * h * .6, 5.5, 1.1, 2.4); } c.fill();
    }
  } else {
    const puffs = [[[-10, -29, 14], [10, -28, 13], [-5, -42, 14], [8, -43, 12], [1, -34, 16]], [[-14, -25, 12], [13, -25, 12], [-9, -39, 13], [9, -38, 13], [0, -52, 12], [0, -34, 15]], [[0, -22, 10], [-3, -34, 12], [4, -36, 11], [0, -48, 11], [1, -60, 8]]][kind - 3]; trunk(3, 20);
    const blob = (col, k, d) => { c.fillStyle = col; c.beginPath(); for (const [x, y, q] of puffs) { c.moveTo(x + d + q * k, y - d); c.arc(x + d, y - d, q * k, 0, TAU); } c.fill(); };
    blob(dark, 1.06, -.8); blob(mid, .9, 1.4);
    c.save(); c.beginPath(); for (const [x, y, q] of puffs) { c.moveTo(x + q, y); c.arc(x, y, q * 1.04, 0, TAU); } c.clip();
    for (const [x, y, q] of puffs) oval(c, lit, x + q * .32, y - q * .36, q * .62, q * .52, -.5);
    for (const [col, n, sx] of [[glow, 5, 1], [lit, 4, .3], [dark, 5, -1]]) { c.fillStyle = col; c.beginPath(); for (const [x, y, q] of puffs) for (let i = 0; i < n; i++) dab(c, x + sx * q * (.25 + r() * .5) + (r() - .5) * 5, y - sx * q * (.25 + r() * .5) + (r() - .5) * 5, 3 + r() * 3.4, 1.5, r() * 3); c.fill(); }
    c.restore();
  }
};
const sprite = (kind, fine) => { const key = `${kind}/${fine}`; let s = sprites.get(key); if (!s) { s = document.createElement('canvas'); s.width = s.height = SIZE * fine; const c = s.getContext('2d'); c.scale(fine, fine); c.translate(SIZE / 2, FOOT); drawTree(c, kind); sprites.set(key, s); } return s; };
// fine: 그림의 배율. 매번 움직이는 나무는 화면 크기에 맞는 작은 그림을 써서 가볍게 그린다
export const tree = (c, { x, y, s, k, v, fine = FINE }) => { const kind = (k ? 0 : 3) + (v ?? Math.floor(s * 997)) % 3; c.drawImage(sprite(kind, fine), x - SIZE / 2 * s, y - FOOT * s, SIZE * s, SIZE * s); };

// 길, 강, 건물, 챔피언 자리를 피해 숲처럼 모아 심는다
export const plant = pts => {
  const r = rnd(97), trees = [], ok = t => {
    if (t.x < 0 || t.x > W || t.y < 522 || t.y > H - 8 || dist(pts[nearest(pts, t)], t) < 62 || dist(river[nearest(river, t)], t) < 50) return false;
    if (SPOTS.some(b => Math.abs(t.x - b.x) < b.w / 2 + 34 && t.y > b.y - b.h - 20 && t.y < b.y + 80) || (t.x > 700 && t.x < 1000 && Math.abs(t.y - 25 - (1222 + (t.x - 735) * .72)) < 75) || (t.x > 770 && t.x < 950 && t.y > 860 && t.y < 1130) || (t.x > 780 && t.x < 1010 && t.y > 1070 && t.y < 1180)) return false;
    if ([35, 62].some(h => shore({ x: t.x, y: t.y - h * t.s }, pts, 27))) return false; // 길을 가리지 않게
    return !Object.values(STAND).some(s => Math.abs(t.x - s.x) < 62 && t.y > s.y - 100 && t.y < s.y + 70) && !trees.some(o => Math.hypot(o.x - t.x, (o.y - t.y) * 1.5) < 27);
  };
  for (let i = 0; i < 90 && trees.length < 150; i++) { // 한 무리는 같은 종류가 많고, 가장자리로 갈수록 작다
    const X = r() * W, Y = 525 + r() * (H - 535), k = r() > .42, n = 3 + Math.floor(r() * 5);
    for (let j = 0; j < n; j++) { const d = j ? 20 + r() * 58 : 0, a = r() * TAU, y = Y + Math.sin(a) * d * .6, t = { x: X + Math.cos(a) * d, y, s: (1.18 - d / 190 + r() * .22) * (.72 + (y - 520) / H * .5), k: r() > .15 ? k : !k, v: Math.floor(r() * 3) }; if (ok(t)) trees.push(t); }
  }
  return trees.filter(t => !blocks(t, LANES)).sort((a, b) => a.y - b.y);
};

// 길로 드리운 나무 그늘, 나무, 오른쪽 위의 햇살
export const finish = (c, pts, trees, moving, x = 0) => {
  const roads = [pts, ...LANES]; c.fillStyle = SHADE; for (const t of trees) if (roads.some(l => dist(l[nearest(l, t)], t) < 78)) { c.globalAlpha = .13; for (const [a, b, q] of [[-24, 8, 20], [-36, 13, 14], [-14, 5, 15]]) { c.beginPath(); c.ellipse(t.x + a * t.s, t.y + b * t.s, q * t.s, q * .42 * t.s, -.2, 0, TAU); c.fill(); } } c.globalAlpha = 1;
  for (const t of trees) if (!moving.has(t)) tree(c, t);
  const g = c.createLinearGradient(W, 0, 0, H); g.addColorStop(0, 'rgba(255,226,150,.14)'); g.addColorStop(.5, 'rgba(255,226,150,0)'); g.addColorStop(1, 'rgba(12,52,62,.2)'); c.fillStyle = g; c.fillRect(x, 0, W, H);
};
// 마을 구역의 움직이지 않는 풍경 전체. 크기가 바뀔 때 한 번만 부른다
export const landscape = (c, pts, admin, trees, moving) => { // moving: 바람에 흔들려서 따로 그릴 나무
  mountains(c); meadow(c); water(c); paths(c); edges(c, pts); road(c, pts, admin); flag(c);
  finish(c, pts, trees, moving);
};
