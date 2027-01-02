// 마을을 살아 있게 하는 움직임: 구름, 새, 물결, 흔들리는 나무, 바퀴 먼지, 날리는 잎
// 떠다니는 입자는 물결 22, 별빛 7, 잎 9, 먼지 14, 새 7로 모두 합쳐 60개를 넘지 않는다
import { W, ZONE, H, river } from './map.js?v=24';
import { cloud, tree, dab, PUFF, PUFF2 } from './scenery.js?v=24';

const TAU = Math.PI * 2, SKYLINE = 470; // 이보다 아래를 볼 때는 하늘을 그리지 않는다
const CLOUDS = [[395, 175, .5, PUFF2, 16], [22, 345, .85, PUFF2, 8], [1160, 335, .9, PUFF2, 8], [215, 285, 1.25, PUFF, 12], [965, 262, 1.45, PUFF, 12]].flatMap(([x, ...c]) => [[x, ...c], [x + ZONE, ...c]]); // x, y, 크기, 모양, 1초에 흐르는 거리
const pics = new Map();
const cloudPic = i => { let p = pics.get(i); if (!p) { const [, , s, puffs] = CLOUDS[i]; p = document.createElement('canvas'); p.width = 300 * s * 2; p.height = 110 * s * 2; const c = p.getContext('2d'); c.scale(2, 2); cloud(c, 150 * s, 100 * s, s, puffs); pics.set(i, p); } return p; };
export const wings = (c, x, y, s, a) => { const h = Math.sin(a) * 5 * s; c.moveTo(x - 9 * s, y - h); c.quadraticCurveTo(x - 4 * s, y - 3 * s - h * .5, x, y); c.quadraticCurveTo(x + 4 * s, y - 3 * s - h * .5, x + 9 * s, y - h); };

export const drawSky = (g, sky, t, cam, vw) => {
  if (cam.y > SKYLINE) return; if (cam.x < ZONE) g.drawImage(sky, 0, 0, ZONE, 540); if (cam.x + vw > ZONE) { g.save(); g.translate(ZONE * 2, 0); g.scale(-1, 1); g.drawImage(sky, 0, 0, ZONE, 540); g.restore(); } // 동쪽 하늘은 뒤집어 이음매를 맞춘다
  CLOUDS.forEach(([x, y, s, , v], i) => { const w = 150 * s, X = (x + t * v + w) % (W + w * 2) - w; if (X + w > cam.x && X - w < cam.x + vw) g.drawImage(cloudPic(i), X - w, y - 100 * s, w * 2, 110 * s); });
};
// 바람에 흔들려도 앞뒤가 어색하지 않은 나무: 바로 앞에 다른 나무가 없는 것만 고른다
export const windy = trees => new Set(trees.filter(t => !trees.some(o => o !== t && Math.abs(o.x - t.x) < 44 && o.y >= t.y && o.y - t.y < 84)));
// 바람은 왼쪽에서 오른쪽으로 물결처럼 지나간다. gust가 클 때 나무가 크게 눕는다
const CALM = .6; // 바람의 빠르기: 나무, 바람 줄기, 날리는 잎에 함께 쓴다
const gust = (x, t) => Math.max(0, Math.sin(t * .9 - x * .0045)) ** 2;
export const sway = (g, o, time, fine) => { const t = time * CALM, s = -gust(o.x, t) * .13 + Math.sin(t * 2.6 + o.x * .05 + o.y) * .035; g.save(); g.translate(o.x, o.y); g.transform(1, 0, s, 1, 0, 0); tree(g, { ...o, x: 0, y: 0, fine }); g.restore(); };
const SHADOWS = [[100, 640, 470], [720, 930, 560], [330, 1270, 500]].flatMap(([x, y, w]) => [[x, y, w], [x + ZONE, y, w]]);
let gloom = null; // 땅 위를 지나는 구름 그림자
const shadePic = () => { if (gloom) return gloom; gloom = document.createElement('canvas'); gloom.width = 256; gloom.height = 128; const c = gloom.getContext('2d'); for (const [x, y, r] of [[80, 70, 58], [128, 56, 56], [180, 72, 54]]) { const q = c.createRadialGradient(x, y, r * .35, x, y, r); q.addColorStop(0, 'rgba(10,46,58,.5)'); q.addColorStop(1, 'rgba(10,46,58,0)'); c.fillStyle = q; c.fillRect(0, 0, 256, 128); } return gloom; };
const star = (c, x, y, r) => { const q = r * .16; c.moveTo(x, y - r); c.lineTo(x + q, y - q); c.lineTo(x + r, y); c.lineTo(x + q, y + q); c.lineTo(x, y + r); c.lineTo(x - q, y + q); c.lineTo(x - r, y); c.lineTo(x - q, y - q); c.closePath(); };
const flow = (f, side) => { const k = Math.floor(f), p = river[k], q = river[k + 1], m = f - k, l = Math.hypot(q.x - p.x, q.y - p.y) || 1, w = Math.min(1, .16 + k / 48), d = side * 15 * w; return { x: p.x + (q.x - p.x) * m - (q.y - p.y) / l * d, y: p.y + (q.y - p.y) * m + (q.x - p.x) / l * d, w, a: Math.atan2(q.y - p.y, q.x - p.x) }; };

export const createLife = () => {
  const dust = []; let due = 0;
  return {
    move(me, dt, moved, face, flip) { // 달리는 동안 뒷바퀴에서 먼지가 인다
      for (const p of dust) p.t += dt; while (dust.length && dust[0].t > .9) dust.shift();
      due += moved; if (due > 15 && dust.length < 14) { due = 0; dust.push({ x: me.x + (face === 'side' ? (flip ? 22 : -22) : 0), y: me.y + (face === 'down' ? -6 : 1), t: 0, d: Math.random() * 6 - 3 }); }
    },
    clear() { dust.length = 0; },
    water(g, t, cam, vw, vh) { // 물결을 따라 흐르는 빛과 반짝이는 별빛
      const seen = p => p.x > cam.x - 30 && p.x < cam.x + vw + 30 && p.y > cam.y - 30 && p.y < cam.y + vh + 30;
      for (const [col, from] of [['#eafaf6', 0], ['#fff1c2', 1]]) { g.fillStyle = col; g.globalAlpha = .8; g.beginPath(); for (let i = from; i < 22; i += 2) { const u = (i / 22 + t * .035) % 1, p = flow(10 + u * (river.length - 13), Math.sin(i * 7.3)); if (seen(p)) dab(g, p.x, p.y, 34 * p.w, 3.2 * p.w, p.a); } g.fill(); }
      g.fillStyle = '#fff'; for (let i = 0; i < 7; i++) { const n = t * .7 + i / 7, k = Math.floor(n), v = Math.sin((n - k) * Math.PI), p = flow(14 + (i * 23 + k * 37) % (river.length - 17), Math.sin(k * 5 + i)); if (!seen(p)) continue; g.globalAlpha = v; g.beginPath(); star(g, p.x, p.y, 5 + 11 * v * p.w); g.fill(); }
      g.globalAlpha = 1;
    },
    clouds(g, t, cam, vw, vh) { g.globalAlpha = .62; for (const [x, y, w] of SHADOWS) { const X = (x + t * 38) % (W + w) - w; if (X < cam.x + vw && X + w > cam.x) g.drawImage(shadePic(), X, y - w * .2, w, w * .4); } g.globalAlpha = 1; },
    ground(g) { for (const p of dust) { const u = p.t / .9, r = 4 + u * 11; for (const [col, a, k] of [['#a58d5e', .45, 1.12], ['#f4e6bf', .85, 1]]) { g.globalAlpha = (1 - u) * a; g.fillStyle = col; g.beginPath(); g.ellipse(p.x + p.d * u * 4, p.y - u * 15, r * k, r * .78 * k, 0, 0, TAU); g.fill(); } } g.globalAlpha = 1; },
    air(g, t, cam, vw, vh) { // 화면을 가로지르는 새 떼, 바람 줄기, 날리는 잎
      const n = t / 63, trip = Math.floor(n), u = (n - trip) * 63 / 33, /* 33초 동안 천천히 지나가고 30초 쉰다 */ X = cam.x - 90 + u * (vw + 180), Y = cam.y + vh * [.34, .6, .2][trip % 3] - u * vh * .1 + Math.sin(t) * 8;
      if (u < 1) for (const [col, w, d, a] of [['#0f3a3f', 3, 46, .3], ['#fffaf0', 3.6, 0, 1]]) { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = a; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 7; i++) { const r = Math.ceil(i / 2), e = i % 2 ? 1 : -1; wings(g, X - r * 27 - d * .5, Y + d + e * r * 15 + Math.sin(t * 1.4 + i) * 4, 1.55 - r * .1, t * 4 + i * 1.3); } g.stroke(); }
      t *= CALM; g.strokeStyle = '#fffbe8'; g.lineWidth = 1.5; g.lineCap = 'round'; for (let i = 0; i < 2; i++) { const q = (t * .1 + i / 2) % 1, x = cam.x - 60 + q * (vw + 120), y = cam.y + vh * (.3 + i * .38) + Math.sin(q * 7 + i) * 12; g.globalAlpha = Math.sin(q * Math.PI) * .32; g.beginPath(); g.moveTo(x - 42, y + 2); g.bezierCurveTo(x - 22, y - 5, x - 2, y + 5, x + 19, y - 1); g.bezierCurveTo(x + 31, y - 5, x + 29, y - 13, x + 22, y - 10); g.stroke(); }
      g.globalAlpha = 1; for (let i = 0; i < 9; i++) { const q = (t * .1 + i / 9) % 1, x = cam.x + (i * 233 + t * 70) % (vw + 80) - 40, y = cam.y + q * (vh + 40) - 20; if (y < 500) continue; g.save(); g.translate(x, y + Math.sin(t * 2 + i) * 14); g.rotate(t * 2 + i); g.scale(1, .4 + Math.abs(Math.sin(t * 2.6 + i)) * .6); g.fillStyle = ['#f2c53d', '#e8894a', '#c3cf5a'][i % 3]; g.beginPath(); dab(g, 0, 0, 15, 5.4, 0); g.fill(); g.restore(); }
    },
  };
};
// 눌렀을 때와 도착할 때 건물이 말랑하게 튀는 정도 [가로, 세로]
export const squash = age => { if (age > .9) return null; const k = Math.sin(age * 17) * Math.exp(-age * 4.2) * .26; return [1 + k * .8, 1 - k]; };
// 건물이 튈 때 둘레로 퍼지는 고리와 별. w, h는 건물의 크기
export const burst = (g, age, w, h) => {
  const u = age / .8; if (u >= 1) return; const e = 1 - (1 - u) ** 3; g.globalAlpha = 1 - u; g.strokeStyle = '#fff3b0'; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.ellipse(0, -4, w * (.4 + e * .45), w * (.14 + e * .16), 0, 0, TAU); g.stroke();
  g.fillStyle = '#fdd017'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI * (1.04 + i * .131); star(g, Math.cos(a) * w * (.35 + e * .42), -h * .4 + Math.sin(a) * h * (.35 + e * .55), 13 * (1 - u * .6)); } g.fill(); g.globalAlpha = 1;
};
