// 안전거리 유지 게임의 배경. 겹마다 이어 붙일 수 있는 긴 그림을 한 번만 그려 두고, 가까울수록 빠르게 흘려보낸다
// 모든 그림의 y는 도로 가운데 선(0)이 기준이고 위쪽이 음수다
import { rnd, mix, poly, oval, dab, cloud, peak, mist, tuft, stone, tree, PUFF, PUFF2 } from './scenery.js?v=20';
import { wings } from './life.js?v=20';

const TAU = Math.PI * 2, SHADE = '#0f3a3f', INK = '#1b2b38', CREAM = '#f8e3b8';
const box = (c, fill, x, y, w, h, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const line = (c, stroke, w, ...p) => { c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const wave = (x, T, list) => list.reduce((s, [n, a, p]) => s + Math.sin(x / T * TAU * n + p) * a, 0); // T마다 되풀이되는 능선

// ── 겹 그림. [길이, 위, 아래, 배율, 그리기]. 양 끝이 이어지도록 옆 칸까지 세 번 그린다 ──
const range = (c, T, seed, top, floor, [base, light, dark], n, reach, tilt) => {
  const r = rnd(seed), at = x => -top - wave(x, T, [[1, reach * .5, seed], [2, reach * .32, seed * 2], [5, reach * .1, seed * 3]]);
  c.save(); c.beginPath(); c.moveTo(0, floor); for (let x = 0; x <= T; x += 4) c.lineTo(x, at(x)); c.lineTo(T, floor); c.closePath(); c.fillStyle = base; c.fill(); c.clip();
  for (const [col, k, w] of [[dark, 1, 2.6], [light, .9, 1.9]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * k; i++) { const x = r() * T, y = at(x) + 2 + r() * r() * (top + 12), l = 9 + r() * 18, a = tilt + (r() - .5) * .5, q = w * (.6 + r()); for (const d of [-T, 0, T]) if (x + d > -30 && x + d < T + 30) dab(c, x + d, y, l, q, a); } c.fill(); }
  c.restore();
};
const LAYER = {
  clouds: [900, 150, 0, 2, c => { cloud(c, 150, -72, .5, PUFF); cloud(c, 390, -104, .32, PUFF2); cloud(c, 610, -56, .58, PUFF); cloud(c, 800, -98, .36, PUFF2); }],
  gloom: [700, 150, 0, 1.5, c => { const r = rnd(9); for (const [col, y] of [['#6d7f86', -112], ['#54666e', -126], ['#43545d', -140]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const x = i * 700 / 16, q = 26 + r() * 22; c.moveTo(x + q * 1.5, y); c.ellipse(x, y, q * 1.5, q * .6, 0, 0, TAU); } c.fill(); c.fillRect(-100, -170, 900, 170 + y); } }],
  far: [760, 160, 6, 2, c => {
    const pale = ['#6397a5', '#73a2ad', '#9dbfba', '#bdd2c0'], blue = ['#3c6876', '#4a7886', '#7d9b8c', '#a0b594'];
    peak(c, 11, [70, -58], -40, 170, 0, pale, 24); peak(c, 12, [190, -74], 80, 300, 0, pale, 28); peak(c, 13, [560, -70], 450, 670, 0, pale, 28); peak(c, 14, [690, -56], 600, 790, 0, pale, 24);
    peak(c, 21, [300, -62], 200, 420, 4, blue, 34); peak(c, 22, [490, -66], 390, 600, 4, blue, 34); peak(c, 31, [396, -138], 250, 560, 6, ['#25505f', '#34606f', '#9a7f60', '#c2a479'], 120, .13); mist(c, -4, 46, .75, '196,218,204', 760);
  }],
  hills: [620, 66, 6, 2, c => { range(c, 620, 3, 34, 6, ['#5f8a68', '#86a266', '#47735c'], 150, 13, -.35); mist(c, 0, 34, .5, '180,206,170', 620); range(c, 620, 7, 20, 6, ['#4b7848', '#839745', '#30593f'], 190, 9, .3); }],
  town: [420, 60, 4, 2.5, c => { // 교차로 앞의 마을
    for (const [x, w, h, wall, roof] of [[14, 40, 26, '#f1dcae', '#c8452f'], [60, 30, 36, '#dcc290', '#1f5f73'], [98, 46, 22, '#fff0cd', '#8a5a35'], [156, 28, 42, '#e6cf9f', '#c8452f'], [214, 44, 24, '#f1dcae', '#2f7389'], [268, 32, 34, '#fff0cd', '#a33724'], [310, 42, 22, '#dcc290', '#6d4c33'], [364, 34, 38, '#f1dcae', '#1f5f73']]) {
      box(c, mix(wall, SHADE, .3), x, -h, w * .3, h); box(c, wall, x + w * .3, -h, w * .7, h); poly(c, mix(roof, SHADE, .35), [[x - 3, -h], [x + w * .3, -h - 11], [x + w * .34, -h]]); poly(c, roof, [[x + w * .24, -h], [x + w * .3, -h - 11], [x + w * .84, -h - 11], [x + w + 3, -h]]);
      for (let i = 0; i < 2; i++) for (let y = -h + 6; y < -8; y += 11) box(c, '#ffe09a', x + w * (.42 + i * .28), y, 5, 6, .6);
    }
  }],
  forest: [540, 60, 8, 3, c => { const r = rnd(61); for (const [n, y, s, hue] of [[46, -2, .36, .45], [38, 3, .46, .2]]) { for (let i = 0; i < n; i++) { const t = { x: (i + r() * .8) * 540 / n, y: y + r() * 3, s: s * (.8 + r() * .5), k: r() > .4, v: Math.floor(r() * 3) }; for (const d of [-540, 0, 540]) tree(c, { ...t, x: t.x + d }); } c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = hue; c.fillStyle = '#7fa88e'; c.fillRect(0, -60, 540, 68); c.restore(); } }],
  field: [440, 24, 4, 3, c => { // 길 뒤의 풀밭
    const r = rnd(41), T = 440; box(c, '#6f8b43', 0, -20, T, 24); for (const [col, n] of [['#8fa04a', 90], ['#527642', 80], ['#a9ac4e', 40]]) { c.fillStyle = col; c.globalAlpha = .7; c.beginPath(); for (let i = 0; i < n; i++) { const x = r() * T, y = -19 + r() * 19, l = 8 + r() * 20, w = .6 + r() * 1.4; for (const d of [-T, 0, T]) dab(c, x + d, y, l, w, (r() - .5) * .1); } c.fill(); } c.globalAlpha = 1;
    for (let i = 0; i < 30; i++) { const x = r() * T; oval(c, i % 3 ? CREAM : '#fdd017', x, -18 + r() * 7, .9); }
  }],
  road: [416, 30, 28, 4, c => { // 점선 간격(52)의 배수
    const r = rnd(31), T = 416; box(c, SHADE + '55', 0, -13, T, 6); box(c, '#a89c7c', 0, -11, T, 5); box(c, '#efe2bb', 0, -11, T, 2.2); box(c, '#5f696b', 0, -8, T, 31); box(c, '#868d8a', 0, -7, T, 29);
    for (const [y, h, col, a] of [[-6, 4, '#a3a79d', .5], [3, 5, '#6d7678', .35], [17, 4, '#a3a79d', .4]]) { c.globalAlpha = a; box(c, col, 0, y, T, h); } for (const [col, n] of [['#5f696b', 260], ['#b9baad', 220]]) { c.fillStyle = col; c.globalAlpha = .45; c.beginPath(); for (let i = 0; i < n; i++) dab(c, 6 + r() * (T - 12), -6 + r() * 27, 2 + r() * 8, .35, (r() - .5) * .16); c.fill(); } c.globalAlpha = 1;
    for (let x = 0; x < T; x += 52) { box(c, '#5f696b', x, 14.6, 26, 2.8); box(c, CREAM, x, 14, 26, 2.4); } box(c, '#c9bd98', 0, 22, T, 4.4); box(c, '#efe2bb', 0, 22, T, 1.5); box(c, '#8d8368', 0, 25, T, 2);
    for (let i = 0; i < 26; i++) { const x = 8 + r() * (T - 16); if (r() < .2) stone(c, x, -11.5, .45); else tuft(c, x, -10, .5 + r() * .35, r); } for (const x of [100, 308]) { box(c, '#f4efe0', x, -25, 3, 15, 1); box(c, '#b9ad8c', x, -25, 1, 15); box(c, '#d8392b', x, -22, 3, 3.4); } // 길가의 반사 기둥
  }],
  verge: [460, 0, 90, 3, c => { // 길 앞의 풀밭
    const r = rnd(43), T = 460; box(c, '#66813e', 0, 26, T, 64); for (const [col, n] of [['#8a9c45', 120], ['#48703d', 110]]) { c.fillStyle = col; c.globalAlpha = .7; c.beginPath(); for (let i = 0; i < n; i++) { const x = r() * T, y = 28 + r() * 60, l = 14 + r() * 26, w = 1 + r() * 2; for (const d of [-T, 0, T]) dab(c, x + d, y, l, w, (r() - .5) * .14); } c.fill(); } c.globalAlpha = 1;
    for (let i = 0; i < 34; i++) { const x = 10 + r() * (T - 20), y = 31 + r() * r() * 40; if (r() < .15) stone(c, x, y, .8); else if (r() < .3) for (let k = 0; k < 5; k++) { oval(c, ['#f8e3b8', '#fdd017', '#e98b6b'][i % 3], x + (r() - .5) * 18, y + (r() - .5) * 6, 1.5); } else tuft(c, x, y, .8 + r() * .5, r); }
  }],
  near: [520, 26, 6, 2.5, c => { // 화면 맨 앞을 스치는 풀
    const r = rnd(47); for (const [col, n, h] of [['#1f4a37', 150, 17], ['#2f6240', 90, 12]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const x = r() * 520, q = .5 + .5 * Math.sin(x / 520 * TAU * 3), l = h * (.35 + q * .9) * (.6 + r() * .6), a = -Math.PI / 2 + (r() - .5) * .7; for (const d of [-520, 0, 520]) dab(c, x + d, 4 - l / 2, l, 1.7, a); } c.fill(); }
  }],
  wall: [260, 200, 0, 2, c => { // 터널 안쪽 벽과 등
    const T = 260, g = c.createLinearGradient(0, -200, 0, 0); g.addColorStop(0, '#1a2228'); g.addColorStop(.5, '#333e43'); g.addColorStop(1, '#4d5856'); c.fillStyle = g; c.fillRect(0, -200, T, 200); for (let x = 0; x < T; x += 65) { box(c, '#222c31', x, -200, 3, 200); box(c, '#5a6664', x + 3, -200, 1, 200); } box(c, '#c9a03a', 0, -36, T, 3); box(c, '#5f6b68', 0, -18, T, 18); box(c, '#77837d', 0, -18, T, 1.6);
    for (const x of [65, 195]) { const q = c.createRadialGradient(x, -84, 2, x, -84, 62); q.addColorStop(0, 'rgba(255,205,110,.75)'); q.addColorStop(1, 'rgba(255,205,110,0)'); c.fillStyle = q; c.fillRect(x - 62, -146, 124, 124); box(c, '#ffe9b0', x - 12, -87, 24, 5, 2); }
  }],
};
const kept = new Map();
const layer = id => {
  let s = kept.get(id); if (s) return s; const [T, up, low, k, paint] = LAYER[id], pic = document.createElement('canvas'); pic.width = Math.round(T * k); pic.height = Math.ceil((up + low) * k);
  const c = pic.getContext('2d'); c.scale(pic.width / T, k); c.translate(0, up); c.lineCap = 'butt';
  if (id === 'clouds' || id === 'far') for (const d of [-T, 0, T]) { c.save(); c.translate(d, 0); paint(c); c.restore(); } else paint(c);
  kept.set(id, s = { T, up, h: up + low, pic }); return s;
};
const SKY = { day: ['#2b6e83', '#6fabb2', '#e6dcb6'], rain: ['#4a5d67', '#7b8e94', '#a9b6b2'], corner: ['#3d5f7d', '#d98a5e', '#ffd590'], hill: ['#1f7fa3', '#7cc6d3', '#f3ecc4'], light: ['#3b8297', '#a3c4b0', '#ffdc96'] }, skies = new Map();
const sky = id => { let s = skies.get(id); if (!s) { s = document.createElement('canvas'); s.width = 4; s.height = 256; const c = s.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256); SKY[id].forEach((v, i) => g.addColorStop([0, .6, 1][i], v)); c.fillStyle = g; c.fillRect(0, 0, 4, 256); skies.set(id, s); } return s; };
let shade = null; // 터널에서 내 앞쪽만 조금 보이게 하는 어둠
const vignette = () => { if (shade) return shade; shade = document.createElement('canvas'); shade.width = shade.height = 256; const c = shade.getContext('2d'), g = c.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(12,18,24,.08)'); g.addColorStop(1, 'rgba(12,18,24,.82)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); return shade; };
// 상황마다 화면에 얇게 덮는 빛의 색
const TINT = { deer: ['#0d4636', .3], rain: ['#33505e', .4], hole: ['#b8863c', .1], light: ['#ffbe62', .09], hill: ['#8fe0ee', .1], corner: ['#ee6f3a', .2], tunnel: ['#0f3a3f', .12] };

export const createCourse = () => {
  const mood = Object.fromEntries(Object.keys(TINT).map(k => [k, 0]));
  // 보이는 부분만 잘라서 그린다. 기울어질 때를 위해 양옆으로 20씩 더 그린다
  const roll = (g, id, floor, vw, off, alpha = 1) => {
    if (alpha < .02) return; const s = layer(id), k = s.pic.width / s.T; let x = -20, u = ((off - 20) % s.T + s.T) % s.T; g.globalAlpha = alpha;
    while (x < vw + 20) { const w = Math.min(s.T - u, vw + 20 - x); g.drawImage(s.pic, u * k, 0, w * k, s.pic.height, x, floor - s.up, w + .3, s.h); x += w; u = 0; }
    g.globalAlpha = 1;
  };
  return {
    mood, reset() { for (const k in mood) mood[k] = 0; },
    warm() { for (const id in LAYER) layer(id); }, // 달리는 중에 멈칫하지 않게 미리 그려 둔다
    update(event, dt) { for (const k in mood) mood[k] += ((event?.id === k && (k !== 'tunnel' || event.acted) ? 1 : 0) - mood[k]) * Math.min(1, dt * 2.6); },
    sky(g, { vw, vh, floor, road, t, still }) { // 기울어지지 않는 하늘
      g.drawImage(sky('day'), 0, 0, vw, floor + 4); for (const k of ['rain', 'corner', 'hill', 'light']) if (mood[k] > .02) { g.globalAlpha = mood[k]; g.drawImage(sky(k), 0, 0, vw, floor + 4); } g.globalAlpha = 1; g.fillStyle = '#66813e'; g.fillRect(0, floor, vw, vh - floor);
      if (mood.corner > .02) { g.globalAlpha = mood.corner; oval(g, '#ffe9b0', vw * .84, floor - 62, 15); g.globalAlpha = mood.corner * .3; oval(g, '#ffd590', vw * .84, floor - 62, 27); g.globalAlpha = 1; }
      const y = Math.min(floor - 32, 128); roll(g, 'clouds', y, vw, road * .015 + t * 1.6, 1 - mood.rain); roll(g, 'gloom', Math.min(floor - 6, 142), vw, road * .03 + t * 5, mood.rain);
      const clear = 1 - Math.max(mood.rain, mood.tunnel); if (!still && clear > .05) { const X = vw + 40 - (t * 13 + road * .02) % (vw + 320), Y = Math.max(16, floor - 104) + Math.sin(t * .5) * 6; g.globalAlpha = clear * .8; g.strokeStyle = INK; g.lineWidth = 1; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 4; i++) wings(g, X + i * 13, Y + (i % 2 ? 7 : 0) + i * 2, .55, t * 8 + i); g.stroke(); g.globalAlpha = 1; }
    },
    back(g, { vw, vh, floor, road, t, wood }) { // 먼 산, 언덕, 숲, 풀밭, 길
      roll(g, 'far', floor - 12, vw, road * .03 + 150); roll(g, 'hills', floor - 12, vw, road * .09); roll(g, 'town', floor - 18, vw, road * .22, mood.light); roll(g, 'forest', floor - 19, vw, road * .24, 1 - mood.light * .85); roll(g, 'field', floor, vw, road * .5);
      const p = road * .5; for (let i = Math.floor(p / 92) - 1; i * 92 - p < vw + 70; i++) { const n = (i % 97 + 97) % 97; if (wood > .05) { g.globalAlpha = wood; for (const q of [14, 40, 66]) tree(g, { x: i * 92 - p + q, y: floor - 18 + q % 5, s: .8 + ((n * 7 + q) % 5) / 14, k: (n + q) % 4 !== 0, v: (n + q) % 3 }); g.globalAlpha = 1; } if (n % 5 !== 2) tree(g, { x: i * 92 - p + n * 37 % 41, y: floor - 13.5, s: .66 + (n * 13 % 7) / 20, k: n % 3 !== 0, v: n % 4 % 3 }); }
      if (mood.deer > .05) { g.globalAlpha = mood.deer * .16; for (const [x, w] of [[.42, 20], [.66, 34], [.95, 24]]) poly(g, '#fff0b0', [[vw * x + 60, -10], [vw * x + 60 + w, -10], [vw * x - 70 + w * 2.2, floor], [vw * x - 70, floor]]); g.globalAlpha = 1; } // 나뭇잎 사이로 비치는 햇살
      roll(g, 'wall', floor - 9, vw, road, mood.tunnel);
      roll(g, 'verge', floor, vw, road * 1.08); roll(g, 'road', floor, vw, road);
      for (const k in TINT) if (mood[k] > .02) { g.globalAlpha = TINT[k][1] * mood[k]; g.fillStyle = TINT[k][0]; g.fillRect(-90, -60, vw + 180, vh + 130); } g.globalAlpha = 1;
      if (mood.rain > .05) { // 젖은 길에 비친 빛과 튀는 물방울
        g.globalAlpha = mood.rain * .35; g.fillStyle = '#d7e8ea'; g.beginPath(); for (let i = 0; i < 9; i++) dab(g, ((i * 83 - road) % (vw + 120) + vw + 120) % (vw + 120) - 40, floor - 2 + i * 7 % 21, 34 + i % 3 * 14, 1.6, 0); g.fill();
        g.globalAlpha = mood.rain * .8; g.strokeStyle = '#e6f2f2'; g.lineWidth = .8; g.beginPath(); for (let i = 0; i < 12; i++) { const u = (t * 2.4 + i * .37) % 1, x = (i * 61.3 + Math.floor(t * 2.4 + i * .37) * 47) % vw, y = floor - 5 + i * 11 % 25; g.moveTo(x + 1 + u * 4, y); g.ellipse(x, y, 1 + u * 4, .5 + u * 1.4, 0, 0, TAU); } g.stroke(); g.globalAlpha = 1;
      }
    },
    front(g, { vw, vh, floor, road, t, still }) { // 라이더 앞을 스치는 것들
      roll(g, 'near', Math.max(vh - 1, floor + 58), vw, road * 1.5, 1 - mood.tunnel);
      if (mood.hill > .05 && !still) { g.globalAlpha = mood.hill * .55; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 12; i++) { const x = vw + 60 - (t * 520 + i * 97) % (vw + 160); dab(g, x, 14 + i * 53 % (vh - 30), 46, .7, 0); } g.fill(); g.globalAlpha = 1; } // 내리막의 바람 줄기
    },
    dust(g, x, floor, road, speed) { // 뒷바퀴 뒤로 흩어지는 먼지. 비가 오면 물보라가 된다
      const a = Math.min(1, speed / 45) * .5; g.fillStyle = mood.rain > .5 ? '#dbe9ea' : '#e2d3ab'; for (let i = 0; i < 4; i++) { const u = (road / 70 + i / 4) % 1; g.globalAlpha = a * (1 - u); g.beginPath(); g.ellipse(x - 20 - u * 30, floor - 1 - u * 7 - i % 2 * 2, 1.5 + u * 5, 1.2 + u * 3.2, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    },
    dark(g, x, y, vw, vh, a) { g.globalAlpha = a; const R = 150; g.drawImage(vignette(), x - R, y - R, R * 2, R * 2); g.fillStyle = 'rgba(12,18,24,.82)'; if (x - R > 0) g.fillRect(0, 0, x - R, vh); if (x + R < vw) g.fillRect(x + R, 0, vw - x - R, vh); if (y - R > 0) g.fillRect(Math.max(0, x - R), 0, Math.min(vw, x + R) - Math.max(0, x - R), y - R); if (y + R < vh) g.fillRect(Math.max(0, x - R), y + R, Math.min(vw, x + R) - Math.max(0, x - R), vh - y - R); g.globalAlpha = 1; },
  };
};

// ── 길 위의 물건 ──
export const deer = (c, a, jump) => { // 달리는 고라니
  c.save(); oval(c, SHADE + '55', 0, 1, 20 - jump * .4, 3); c.translate(0, -jump); c.lineCap = c.lineJoin = 'round'; const k = Math.sin(a) * 9;
  const leg = (x, s, col) => { line(c, col, 3.6, x, -21, x + s * .3 - 1, -12); line(c, col, 2.2, x + s * .3 - 1, -12, x + s, -2); line(c, '#3a2718', 2.4, x + s, -2, x + s + 1, -.6); }; leg(-10, -k, '#6b4224'); leg(11, -k, '#6b4224');
  c.fillStyle = '#a06a3c'; c.beginPath(); c.moveTo(-19, -27); c.bezierCurveTo(-18, -35, -6, -35, 4, -34); c.bezierCurveTo(12, -34, 18, -32, 18, -26); c.bezierCurveTo(17, -18, 8, -18, 0, -18); c.bezierCurveTo(-10, -17, -19, -18, -19, -27); c.fill(); c.fillStyle = '#c98f59'; c.beginPath(); c.moveTo(-16, -30); c.bezierCurveTo(-8, -35.4, 8, -35, 16, -30); c.quadraticCurveTo(2, -31, -16, -30); c.fill(); oval(c, '#e6cda4', 0, -19.4, 10, 1.8); oval(c, '#f6ead0', -19, -28, 3, 4.2, .3);
  leg(-14, k, '#8f5c33'); leg(15, k, '#8f5c33'); poly(c, '#a06a3c', [[10, -32], [18, -47], [25, -43], [19, -26]]); poly(c, '#c98f59', [[12, -33], [18.6, -46], [20.4, -45], [15, -32]]); poly(c, '#8a5a35', [[18, -48], [13, -60], [22, -51]]); poly(c, '#a06a3c', [[22, -50], [23, -62], [27.4, -50]]); poly(c, '#e6b99a', [[23, -51], [23.6, -58], [26, -51]]); // 큰 귀
  oval(c, '#a06a3c', 24, -46.6, 7, 5.4, .25); oval(c, '#c98f59', 25, -48.6, 4.6, 2.4, .25); oval(c, '#e6cda4', 29.6, -43.8, 3.4, 2.6, .3); oval(c, '#2a1c12', 32.4, -44.6, 1.4); oval(c, '#1c130c', 25.6, -47.4, 1.7); oval(c, '#fff', 26.2, -48, .6); line(c, '#fffaf0', 1.6, 29.4, -42, 28.8, -37.4); c.restore(); // 긴 송곳니
};
export const lamp = (c, red) => { // 신호등
  oval(c, SHADE + '55', -5, 0, 10, 2.4); box(c, '#121f29', -3, -104, 6, 104, 2); box(c, '#5b6f7c', 1, -104, 1.6, 102); box(c, '#121f29', -14, -149, 28, 50, 6); box(c, '#2b4050', -12, -147, 25, 46, 5);
  for (const [y, on, lit, off, glow] of [[-135, red, '#ff4a35', '#4a231f', '#ffb3a5'], [-114, !red, '#3fd07a', '#1f3d2c', '#c6ffdc']]) { if (on) { c.save(); c.globalAlpha *= .3; oval(c, lit, 0, y, 20); c.restore(); } oval(c, '#0c151c', 0, y, 9.6); oval(c, on ? lit : off, 0, y, 8.2); if (on) oval(c, glow, 2.4, y - 2.6, 3); poly(c, '#0c151c', [[-10, y - 5], [-7, y - 11], [7, y - 11], [10, y - 5], [6, y - 8], [-6, y - 8]]); }
};
export const hole = (c, x, y) => { // 갈라진 도로의 구멍
  c.lineCap = 'round'; for (const p of [[-20, -2, -31, -5, -38, -3], [18, 2, 28, 5, 36, 3], [-6, 5, -10, 9, -18, 10], [8, -5, 14, -8, 22, -8]]) line(c, '#4c5654', 1.1, ...p.map((v, i) => v + (i % 2 ? y : x)));
  oval(c, '#b5b6aa', x + 1, y + 1, 22, 6.6); oval(c, '#59625f', x, y, 21, 6); oval(c, '#1d2427', x - 1, y - .6, 17, 4.4); oval(c, '#39443f', x + 3, y + 1.2, 11, 2.2); for (const [a, b, r] of [[-26, 4, 1.6], [24, -4, 1.9], [29, 0, 1.2], [-15, 8, 1.3]]) { oval(c, '#4c5654', x + a - .5, y + b + .6, r, r * .7); oval(c, '#a3a79d', x + a, y + b, r, r * .7); }
};
export const portal = (c, x, floor) => { // 다가오는 터널 입구
  const y = floor - 6; for (const [r, col] of [[96, '#3f5f45'], [90, '#5d7f4c']]) oval(c, col, x + 92, y, r, r * .9); c.save(); c.beginPath(); c.rect(x - 10, y - 110, 230, 110); c.clip(); oval(c, '#7f8272', x + 92, y, 77, 76); oval(c, '#c9c2a2', x + 93, y, 75, 74); for (let i = 0; i < 13; i++) { const a = Math.PI * (1 + i / 13); line(c, '#8d8a74', 1.4, x + 93 + Math.cos(a) * 60, y + Math.sin(a) * 59, x + 93 + Math.cos(a) * 75, y + Math.sin(a) * 74); } oval(c, '#0e1519', x + 92, y, 60, 59); c.fillStyle = '#0e1519'; c.fillRect(x + 92, y - 59, 130, 59); c.restore();
  box(c, INK, x + 66, y - 92, 54, 13, 3); box(c, '#fdd017', x + 68, y - 90, 50, 9, 2); for (let i = 0; i < 4; i++) box(c, INK, x + 74 + i * 11, y - 88, 5, 5, 1);
};
export const chevron = (c, x, floor) => { box(c, SHADE + '55', x + 2, floor - 11, 12, 2); box(c, '#5b6f7c', x + 9, floor - 26, 3, 17); box(c, '#7d1f17', x - 1, floor - 47, 23, 23, 3); box(c, '#d8392b', x, floor - 47, 22.4, 22, 3); poly(c, '#fff8e8', [[x + 5, floor - 43], [x + 10, floor - 43], [x + 17, floor - 36], [x + 10, floor - 29], [x + 5, floor - 29], [x + 12, floor - 36]]); };
