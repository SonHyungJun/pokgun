// 동쪽 구역의 풍경: 비어 있는 산과 들판. 마을과 맞닿는 x=1200에서는 마을과 같은 그림을 한 번 더 그려서 이음매를 없앤다
import { ZONE, W, H, SPOTS, LANES, dist, nearest } from './map.js?v=21';
import { rnd, poly, oval, dab, peak, mist, ridge, blot, meadow, edges, road, tuft, stone, spots, shore, blocks, finish } from './scenery.js?v=21';

const TAU = Math.PI * 2;
// 들판 끝의 높이. 마을의 끝(1200, 454)에서 이어진다
const skyline = x => { const u = (x - ZONE) / ZONE; return 454 + 26 * u + 16 * Math.sin(u * 5.2) - 34 * u * u; };
const edge = c => { c.beginPath(); for (let x = ZONE; x <= W; x += 20) c.lineTo(x, skyline(x)); c.lineTo(W, H); c.lineTo(ZONE, H); c.closePath(); };

const mountains = c => {
  const far = ['#5b93a4', '#6b9fad', '#93b9b8', '#b4cdc0'], mid = ['#335f6e', '#3f7180', '#6f8f85', '#8fa68c'];
  peak(c, 15, [1170, 322], 1040, 1330, 460, far, 26); peak(c, 111, [1385, 296], 1235, 1560, 460, far, 32); peak(c, 112, [1660, 270], 1490, 1850, 460, far, 34); peak(c, 113, [2240, 290], 2060, 2440, 460, far, 34);
  mist(c, 440, 110, .55, '190,214,204', W);
  peak(c, 121, [1500, 246], 1262, 1740, 490, mid, 64); peak(c, 122, [2300, 252], 2050, 2560, 490, ['#335f6e', '#3f7180', '#718f82', '#93a88a'], 60);
  mist(c, 452, 120, .4, '190,214,204', W);
  peak(c, 131, [2035, 196], 1700, 2370, 505, ['#26505c', '#35606b', '#8b7a5e', '#b0976f'], 170, .1); peak(c, 132, [1800, 262], 1560, 2010, 505, ['#2b5661', '#3b6770', '#86805f', '#a99a70'], 110, .12); // 어깨를 맞댄 두 봉우리
  for (const [s, n, l, d] of [[151, 120, '#4f7a5c', '#4b7050'], [152, 100, '#83924f', '#335c50']]) for (const e of [-1, 1]) for (const [px, py, reach] of [[2035, 196, [.5, .9]], [1800, 262, [.88, .3]]]) { const q = rnd(s + e + px); c.fillStyle = e > 0 ? l : d; c.globalAlpha = .7; c.beginPath(); for (let i = 0; i < n; i++) { const t = q(), y = 508 - t * t * 130, x = px + e * (.04 + q() * reach[(e + 1) / 2]) * (y - py) * 1.02; dab(c, x, y, 16 + q() * 34, 2.5 + q() * 4, e > 0 ? .72 : 2.42); } c.fill(); } c.globalAlpha = 1;
  mist(c, 478, 105, .5, '170,200,178', W);
  ridge(c, 161, [[1180, 379], [1220, 372], [1300, 368], [1410, 394], [1540, 436], [1700, 482]], 24, ['#35614a', '#6b8140', '#234b3d'], 230, 2.62);
  ridge(c, 62, [[690, 486], [830, 462], [960, 432], [1090, 398], [1220, 372]], 26, ['#35614a', '#6b8140', '#234b3d'], 200, 2.62); // 마을에서 넘어온 산자락
  ridge(c, 162, [[1960, 488], [2090, 456], [2220, 418], [2330, 396], [2420, 386]], 24, ['#3f6b4a', '#75893f', '#28523f'], 190, 2.62);
  ridge(c, 163, [[1480, 486], [1620, 462], [1760, 470], [1880, 450], [2010, 468], [2140, 488]], 14, ['#4b7352', '#7b8f4b', '#325c47'], 150, .2);
  mist(c, 484, 60, .4, '184,206,166', W);
  const q = rnd(188); for (let x = ZONE + 4; x < W + 10; x += 5 + q() * 9) { const y = skyline(x) + 4, h = 7 + q() * 11; if (q() < .22) { x += 14; continue; } poly(c, '#2f5c4c', [[x - 4, y], [x, y - h], [x + 4, y]]); poly(c, '#5d8055', [[x + .4, y], [x, y - h], [x + 4, y]]); }
};

// 완만한 언덕: 등성이는 햇빛을 받고 왼쪽 아래는 그늘로 스며든다
const hill = (c, seed, x, y, w, h) => {
  const r = rnd(seed), top = () => { c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * .5, y - h * .2, x - w * .35, y - h, x + w * .05, y - h); c.bezierCurveTo(x + w * .45, y - h, x + w * .6, y - h * .15, x + w, y); };
  c.save(); top(); c.closePath(); c.clip();
  const g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(166,172,78,.75)'); g.addColorStop(.5, 'rgba(140,156,68,.3)'); g.addColorStop(1, 'rgba(120,140,60,0)'); c.fillStyle = g; c.fillRect(x - w, y - h, w * 2, h);
  const s = c.createLinearGradient(x - w * .7, 0, x + w * .1, 0); s.addColorStop(0, 'rgba(30,82,62,0)'); s.addColorStop(.45, 'rgba(30,82,62,.34)'); s.addColorStop(1, 'rgba(30,82,62,0)'); c.fillStyle = s; c.fillRect(x - w, y - h, w * 2, h * .8);
  for (const [col, n, e] of [['#b9bb5c', 26, 1], ['#41693d', 22, -1]]) { c.fillStyle = col; c.globalAlpha = .5; c.beginPath(); for (let i = 0; i < n; i++) { const u = r(), v = r() * .55; dab(c, x + e * u * w * .55, y - h * (1 - u * u * .5) + v * h + 3, 20 + r() * 30, 2 + r() * 2.6, e * u * .3); } c.fill(); }
  c.restore();
};
const HILLS = [[171, 1480, 566, 190, 44], [172, 2290, 590, 170, 50], [173, 1830, 560, 210, 36], [174, 1840, 985, 250, 62], [175, 2085, 925, 150, 34], [176, 1640, 1420, 250, 58], [177, 2170, 1400, 230, 64]];
const blots = c => {
  const r = rnd(141); for (let i = 0; i < 46; i++) { const R = 90 + r() * 170, x = ZONE + R + r() * (ZONE - R), y = 490 + r() * (H - 470); blot(c, x, y, R, i % 2); }
  for (const h of HILLS) hill(c, ...h);
};
const plants = c => { // 길가의 풀과 돌, 들꽃
  const r = rnd(177), on = p => LANES.some(l => shore(p, l, 33)), free = (x, y) => x > ZONE + 12 && x < W && y > 500 && y < H && !spots(x, y) && !on({ x, y });
  for (const line of LANES) for (let i = 1; i < line.length - 1; i++) { const p = line[i], q = line[i + 1], l = dist(p, q) || 1; for (const e of [-1, 1]) if (r() < .72) { const d = 34 + r() * 14, x = p.x - (q.y - p.y) / l * d * e, y = p.y + (q.x - p.x) / l * d * e; if (!free(x, y)) continue; if (r() < .17) stone(c, x, y, .6 + r() * .7); else tuft(c, x, y, .7 + r() * .5, r); } }
  for (let i = 0; i < 52; i++) { const X = ZONE + r() * ZONE, Y = 540 + r() * (H - 560), col = ['#f8e3b8', '#fdd017', '#e98b6b'][i % 3]; for (let k = 0; k < 9; k++) { const x = X + (r() - .5) * 70, y = Y + (r() - .5) * 30; if (!free(x, y)) continue; oval(c, '#2f5a3c', x - .8, y + 1.6, 2.2, 1.2); oval(c, col, x, y, 1.9); oval(c, '#fff6dc', x + .6, y - .6, .8); } }
  for (let i = 0; i < 150; i++) { const x = ZONE + r() * ZONE, y = 540 + r() * (H - 550); if (free(x, y)) tuft(c, x, y, .6 + r() * .5, r); }
};

// 나무는 산자락, 지도 가장자리, 배너 자리 사이에만 모아 심고 가운데 들판은 비워 둔다
const GROVES = [[1290, 535, 6], [1370, 548, 5], [1690, 545, 7], [1985, 540, 7], [2280, 560, 7], [2345, 660, 7], [2360, 820, 6], [2350, 980, 7], [2355, 1130, 7], [2340, 1290, 8], [2270, 1420, 8], [2090, 1460, 6], [1900, 1455, 5], [1700, 1470, 6], [1480, 1450, 7], [1330, 1390, 7], [1290, 1240, 7], [1270, 1080, 6], [1275, 900, 7], [1265, 740, 6], [1500, 900, 3], [1735, 890, 3], [1735, 1090, 4], [2010, 1085, 4], [2150, 880, 3], [1480, 1010, 3], [1990, 1340, 4], [1560, 1330, 3]];
export const plantEast = () => {
  const r = rnd(197), trees = [], ok = t => t.x > ZONE + 42 && t.x < W - 4 && t.y > 522 && t.y < H - 8 && !blocks(t, LANES)
    && !SPOTS.some(b => Math.abs(t.x - b.x) < 128 && t.y > b.y - 185 && t.y < b.y + 110) && !trees.some(o => Math.hypot(o.x - t.x, (o.y - t.y) * 1.5) < 27);
  for (const [X, Y, n] of GROVES) { const k = r() > .42; for (let j = 0; j < n * 2; j++) { const d = j ? 18 + r() * 66 : 0, a = r() * TAU, y = Y + Math.sin(a) * d * .6, t = { x: X + Math.cos(a) * d, y, s: (1.18 - d / 190 + r() * .22) * (.72 + (y - 520) / H * .5), k: r() > .15 ? k : !k, v: Math.floor(r() * 3) }; if (ok(t)) trees.push(t); } }
  return trees.sort((a, b) => a.y - b.y);
};

// 한 번에 다 그리면 화면이 멈칫하므로 여러 번에 나눠 그린다. 부르는 쪽이 next()로 한 걸음씩 나아간다
export function* eastern(c, pts, admin, trees, moving) {
  yield; c.translate(-ZONE, 0);
  mountains(c); yield;
  meadow(c, { edge, blots }); yield;
  edges(c, pts); plants(c); yield;
  road(c, pts, admin, true); yield;
  finish(c, pts, trees.filter(t => t.x > ZONE - 70), moving, ZONE);
}
