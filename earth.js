// 지구종주: 땅 모양 점과 지구본 그리기. 땅 자료는 Natural Earth(공개 자료)를 위도 4도 간격 점으로 바꾼 것
import { LAP, STOPS } from './core.js?v=14';
const LAND = ["1hc0","2iihg","4o1wc4","bqhqjun","8rgdr8cf","eey47hfjs","b66snbs890","9w507bhyv9k","8rn72tzhrhq8","7skmgqdm5agjk","3gmz5ejy1zraf4","1jdq4yju0tasx6o","cazv0zee2aktyio","2qfqponw5nrkpq0w","lvggwp7msmd2us5c","4uzn63jbyfvu4q3gg","jfyi1zil8x7m0ydc0","12vwzss3onw1dmdwjk","25rtzkgs9zgxkyxiww","4bjnytfoqiueeqob28","4bjnyxbu4jvcmsozy8","4bjnyxdr3sayaobg1s","25rtzgoy0kxjgx0sn4","12vwzqcfrygnqioqv4","jfyhuonze3k41dxq8","4uzmgo5dobnsvc48w","lvgb3jax1wu424lc","2qfje2op5xmxwfk0","caxxag9vmaw50w0","1jd8o21i1ykidhc","3gkslrjq4v7thc","7saskrlk1n66a","8rc6wi1ct24g","9ur9ipa4nwg","b33j9ynrb4"];
const rad = Math.PI / 180, dots = [];
LAND.forEach((code, row) => {
  const lat = 80 - row * 4, bits = [...code].reduce((n, c) => n * 36n + BigInt(parseInt(c, 36)), 0n).toString(2).slice(1);
  [...bits].forEach((b, i) => { if (b === '1') dots.push([-180 + (i + .5) * 360 / bits.length, lat]); });
});

// 지금까지 달린 거리로 지구본 위의 자리를 찾는다. 서울에서 서쪽으로 돌고, 위도는 앞뒤 도시 사이를 잇는다
export const place = km => {
  const d = km % LAP, i = STOPS.findLastIndex(s => s.at <= d), a = STOPS[i], b = STOPS[i + 1] || { lat: STOPS[0].lat, at: LAP };
  const t = (d - a.at) / (b.at - a.at), lon = 127 - d / LAP * 360;
  return { lon: lon < -180 ? lon + 360 : lon, lat: a.lat + (b.lat - a.lat) * t };
};
// 작은 지구본(마을)과 큰 지구본(창)을 같은 방식으로 그린다
export const globe = (c, x, y, r, at, small) => {
  const s0 = Math.sin(at.lat * .6 * rad), c0 = Math.cos(at.lat * .6 * rad);
  const spot = (lon, lat) => { const l = (lon - at.lon) * rad, p = lat * rad, cp = Math.cos(p); return { x: x + r * cp * Math.sin(l), y: y - r * (c0 * Math.sin(p) - s0 * cp * Math.cos(l)), z: s0 * Math.sin(p) + c0 * cp * Math.cos(l) }; };
  const g = c.createRadialGradient(x + r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#5fb0c6'); g.addColorStop(1, '#1f5f73');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = '#f3dfa6'; for (const [lon, lat] of dots) { const p = spot(lon, lat); if (p.z > .06) { c.beginPath(); c.arc(p.x, p.y, r * .031 * (.45 + .55 * p.z), 0, 7); c.fill(); } }
  if (small) return;
  c.lineCap = 'round'; let before = null;
  for (let d = 0; d <= LAP; d += 150) { const q = place(Math.min(d, LAP - 1)), p = spot(q.lon, q.lat); if (before && before.z > 0 && p.z > 0) { const done = d <= at.km % LAP; c.strokeStyle = done ? '#fdd017' : '#fff8e899'; c.lineWidth = done ? 4 : 1.6; c.beginPath(); c.moveTo(before.x, before.y); c.lineTo(p.x, p.y); c.stroke(); } before = p; }
  c.font = '15px "Black Han Sans","Malgun Gothic",sans-serif'; c.textAlign = 'center';
  const next = STOPS.find(s => s.at > at.km % LAP) || STOPS[0], named = []; // 다음 도시 이름을 먼저 쓰고, 겹치는 이름은 점만 찍는다
  for (const s of [next, ...STOPS.filter(s => s !== next)]) { const p = spot(s.lon, s.lat); if (p.z < .25) continue; c.fillStyle = '#1b2b38'; c.beginPath(); c.arc(p.x, p.y, 5.5, 0, 7); c.fill(); c.fillStyle = s.at <= at.km % LAP ? '#fdd017' : '#fff8e8'; c.beginPath(); c.arc(p.x, p.y, 3.6, 0, 7); c.fill(); if (named.some(q => Math.abs(q.x - p.x) < 50 && Math.abs(q.y - p.y) < 17)) continue; named.push(p); c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = '#1b2b38'; c.strokeText(s.name, p.x, p.y + 21); c.fillStyle = '#fff8e8'; c.fillText(s.name, p.x, p.y + 21); }
  const me = spot(at.lon, at.lat); c.fillStyle = '#1b2b38'; c.beginPath(); c.arc(me.x, me.y, 11, 0, 7); c.fill(); c.fillStyle = '#c8452f'; c.beginPath(); c.arc(me.x, me.y, 8.5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(me.x, me.y, 3, 0, 7); c.fill();
};
