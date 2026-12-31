// 마을을 살아 있게 하는 움직임: 구름, 새, 물결, 흔들리는 나무, 바퀴 먼지, 날리는 잎
// 떠다니는 입자는 물결 14, 잎 5, 먼지 12, 새 5로 모두 합쳐 40개를 넘지 않는다
import { W, H, river } from './map.js?v=16';
import { cloud, tree, dab, PUFF, PUFF2 } from './scenery.js?v=16';

const TAU = Math.PI * 2, SKYLINE = 470; // 이보다 아래를 볼 때는 하늘을 그리지 않는다
const CLOUDS = [[395, 175, .5, PUFF2, 5], [22, 345, .85, PUFF2, 2.2], [1160, 335, .9, PUFF2, 2.2], [215, 285, 1.25, PUFF, 3.2], [965, 262, 1.45, PUFF, 3.2]]; // x, y, 크기, 모양, 1초에 흐르는 거리
const pics = new Map();
const cloudPic = i => { let p = pics.get(i); if (!p) { const [, , s, puffs] = CLOUDS[i]; p = document.createElement('canvas'); p.width = 300 * s * 2; p.height = 110 * s * 2; const c = p.getContext('2d'); c.scale(2, 2); cloud(c, 150 * s, 100 * s, s, puffs); pics.set(i, p); } return p; };
export const wings = (c, x, y, s, a) => { const h = Math.sin(a) * 5 * s; c.moveTo(x - 9 * s, y - h); c.quadraticCurveTo(x - 4 * s, y - 3 * s - h * .5, x, y); c.quadraticCurveTo(x + 4 * s, y - 3 * s - h * .5, x + 9 * s, y - h); };

export const drawSky = (g, sky, t, cam, vw) => {
  if (cam.y > SKYLINE) return; g.drawImage(sky, 0, 0, W, 540);
  CLOUDS.forEach(([x, y, s, , v], i) => { const w = 150 * s, X = (x + t * v + w) % (W + w * 2) - w; if (X + w > cam.x && X - w < cam.x + vw) g.drawImage(cloudPic(i), X - w, y - 100 * s, w * 2, 110 * s); });
};
// 바람에 흔들려도 앞뒤가 어색하지 않은 나무: 바로 앞에 다른 나무가 없는 것만 고른다
export const windy = trees => new Set(trees.filter(t => !trees.some(o => o !== t && Math.abs(o.x - t.x) < 44 && o.y >= t.y && o.y - t.y < 84)).filter((_, i) => i % 2 === 0));
export const sway = (g, o, t) => { const s = Math.sin(t * 1.3 - o.x * .012) * .022 + Math.sin(t * 2.9 + o.y) * .009; g.save(); g.translate(o.x, o.y); g.transform(1, 0, s, 1, 0, 0); tree(g, { ...o, x: 0, y: 0 }); g.restore(); };

export const createLife = () => {
  const dust = []; let due = 0;
  return {
    move(me, dt, moved, face, flip) { // 달리는 동안 뒷바퀴에서 먼지가 인다
      for (const p of dust) p.t += dt; while (dust.length && dust[0].t > .7) dust.shift();
      due += moved; if (due > 22 && dust.length < 12) { due = 0; dust.push({ x: me.x + (face === 'side' ? (flip ? 22 : -22) : 0), y: me.y + (face === 'down' ? -6 : 1), t: 0, d: Math.random() * 6 - 3 }); }
    },
    clear() { dust.length = 0; },
    water(g, t, cam, vw, vh) { // 물결을 따라 흐르는 빛
      for (const [col, from] of [['#d8f1ec', 0], ['#fff6d8', 1]]) for (let i = from; i < 14; i += 2) {
        const u = (i / 14 + t * .018) % 1, f = 10 + u * (river.length - 13), k = Math.floor(f), p = river[k], q = river[k + 1], m = f - k, l = Math.hypot(q.x - p.x, q.y - p.y) || 1, w = Math.min(1, .16 + k / 48), d = Math.sin(i * 7.3) * 14 * w, x = p.x + (q.x - p.x) * m - (q.y - p.y) / l * d, y = p.y + (q.y - p.y) * m + (q.x - p.x) / l * d;
        if (x < cam.x - 20 || x > cam.x + vw + 20 || y < cam.y - 20 || y > cam.y + vh + 20) continue; g.globalAlpha = Math.max(0, Math.sin(t * 2.2 + i * 2.1)) * .85; g.fillStyle = col; g.beginPath(); dab(g, x, y, 20 * w, 1.9 * w, Math.atan2(q.y - p.y, q.x - p.x)); g.fill();
      } g.globalAlpha = 1;
    },
    ground(g) { for (const p of dust) { const u = p.t / .7; g.globalAlpha = (1 - u) * .5; g.fillStyle = '#e2d3ab'; g.beginPath(); g.ellipse(p.x + p.d * u * 2, p.y - u * 9, 2.5 + u * 7, 2 + u * 5, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; },
    air(g, t, cam, vw, vh) { // 무리 지어 지나가는 새와 바람에 날리는 잎
      const X = (t * 34) % (W + 900) - 200, Y = 390 + Math.sin(t * .22) * 60 + X * .16; g.strokeStyle = '#fff8e8'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 5; i++) { const r = Math.ceil(i / 2), e = i % 2 ? 1 : -1; wings(g, X - r * 24, Y + e * r * 13 + Math.sin(t * 1.4 + i) * 3, 1 - r * .1, t * 7 + i * 1.3); } g.stroke();
      for (let i = 0; i < 5; i++) { const u = (t * .07 + i / 5) % 1, x = cam.x + ((i * 233 + t * 26) % (vw + 80)) - 40, y = cam.y + u * (vh + 40) - 20; if (y < 520) continue; g.save(); g.translate(x + Math.sin(t * 1.6 + i) * 12, y); g.rotate(t * 1.5 + i); g.scale(1, .4 + Math.abs(Math.sin(t * 2 + i)) * .6); g.fillStyle = i % 2 ? '#c9b44c' : '#8fa044'; g.beginPath(); dab(g, 0, 0, 8, 2.6, 0); g.fill(); g.restore(); }
    },
  };
};
// 눌렀을 때와 도착할 때 건물이 말랑하게 튀는 정도 [가로, 세로]
export const squash = age => { if (age > .6) return null; const k = Math.sin(age * 21) * Math.exp(-age * 6.5) * .11; return [1 + k, 1 - k]; };
