// 포스터풍 자전거 마을을 캔버스에 그리고, 라이더를 움직인다
import { W, H, START, BUILDINGS, BOARD, EARTH, GAME, SPOTS, STAND, river, roadFor, buildingsFor, walkable, route, length, speedFor, dist, nearest } from './map.js?v=12';
import { globe, place } from './earth.js?v=12';

export const C = { ink: '#1b2b38', cream: '#f8e3b8', gold: '#fdd017', teal: '#1f5f73', red: '#c8452f', wood: '#8a5a35' };
const TAU = Math.PI * 2;
const rnd = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

export const poly = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
export const box = (c, fill, x, y, w, h, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const oval = (c, fill, x, y, rx, ry = rx) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
export const line = (c, stroke, w, ...p) => { c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const trace = (c, pts) => { c.beginPath(); pts.forEach(p => c.lineTo(p.x, p.y)); };
const heart = (c, fill, x, y, s) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.3, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s); c.fill(); };

// ── 배경: 하늘, 구름, 큰 산, 언덕 ──
const cloud = (c, x, y, s) => {
  c.fillStyle = '#dcc79f'; c.beginPath(); for (const [a, b, r] of [[-52,4,24],[-20,-8,34],[20,-18,42],[60,0,30],[92,10,18]]) { c.moveTo(x + a * s + r * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } c.fill();
  c.fillStyle = '#f6e6c4'; c.beginPath(); for (const [a, b, r] of [[-48,-2,22],[-18,-16,31],[22,-26,38],[60,-8,26]]) { c.moveTo(x + a * s + r * s, y + b * s); c.arc(x + a * s, y + b * s, r * s, 0, TAU); } c.fill();
};
const mountains = c => {
  const sky = c.createLinearGradient(0, 0, 0, 430); sky.addColorStop(0, '#2f7186'); sky.addColorStop(1, '#8fc0c8'); c.fillStyle = sky; c.fillRect(0, 0, W, 520);
  cloud(c, 210, 235, 1.25); cloud(c, 930, 215, 1.45); cloud(c, 1130, 300, .9); cloud(c, 40, 320, .9);
  poly(c, '#6fa0ab', 0,430, 90,330, 170,372, 260,300, 350,372, 420,345, 480,430); poly(c, '#6fa0ab', 720,430, 830,325, 900,362, 1000,290, 1090,360, 1200,310, 1200,430);
  poly(c, '#d9dccb', 260,300, 286,322, 264,334, 240,317); poly(c, '#d9dccb', 1000,290, 1030,312, 1004,328, 976,308);
  // 포스터의 뾰족한 산: 왼쪽은 그늘, 오른쪽은 햇빛
  poly(c, '#33525f', 600,95, 540,165, 505,225, 440,290, 370,390, 250,480, 610,500, 625,250);
  poly(c, '#8b765b', 600,95, 650,175, 700,225, 740,310, 830,395, 960,480, 610,500, 585,330, 612,240, 590,160);
  poly(c, '#a58d6c', 600,95, 632,160, 660,250, 700,330, 668,300, 640,225, 612,170); poly(c, '#a58d6c', 705,240, 740,310, 800,380, 742,350);
  poly(c, '#4a5c55', 612,240, 650,330, 640,420, 700,480, 600,500, 585,330); poly(c, '#4a5c55', 690,330, 730,400, 800,470, 730,470);
  poly(c, '#4c6b3f', 250,480, 350,418, 430,448, 520,400, 600,452, 690,412, 790,452, 860,418, 960,480, 960,530, 250,530);
};
const ground = c => {
  const g = c.createLinearGradient(0, 430, 0, H); g.addColorStop(0, '#55753f'); g.addColorStop(.5, '#64803c'); g.addColorStop(1, '#718a3d');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 470); c.quadraticCurveTo(250, 420, 560, 478); c.quadraticCurveTo(850, 440, W, 452); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  // 포스터 언덕의 붓자국 같은 줄무늬
  const r = rnd(41); c.lineCap = 'round';
  for (let i = 0; i < 230; i++) { const x = r() * W, y = 510 + r() * (H - 520), l = 26 + r() * 74; c.strokeStyle = r() > .45 ? '#7f963f' : '#4c6d3a'; c.globalAlpha = .55; c.lineWidth = 3 + r() * 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 9, x + l, y + 5); c.stroke(); }
  c.globalAlpha = 1;
  for (let i = 0; i < 150; i++) { const x = r() * W, y = 530 + r() * (H - 540); oval(c, ['#f8e3b8', '#fdd017', '#e98b6b'][i % 3], x, y, 2.2); oval(c, '#f8e3b8', x + 6, y + 3, 1.6); }
};
const water = c => {
  for (const [col, w] of [['#44623a', 60], ['#cdbd8c', 52], ['#2f7892', 44], ['#4b9ab2', 30]]) { // 산기슭에서 가늘게 시작해 점점 넓어진다
    c.fillStyle = col; for (let i = 0; i < river.length; i++) { const p = river[i], q = river[i + 1] || p, r = w / 2 * Math.min(1, .16 + i / 48); for (let k = 0; k < 1; k += .34) { c.beginPath(); c.arc(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, r, 0, TAU); c.fill(); } }
  }
};
const road = (c, pts, admin) => {
  c.lineJoin = c.lineCap = 'round';
  c.save(); c.translate(0, 9); trace(c, pts); c.strokeStyle = '#3c5531'; c.lineWidth = 60; c.stroke(); c.restore();
  for (const [col, w] of [['#cfc4a4', 58], ['#8f9490', 48]]) { trace(c, pts); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
  if (!admin) { const e = pts.at(-1); oval(c, '#cfc4a4', e.x, e.y, 46, 36); oval(c, '#8f9490', e.x, e.y, 40, 31); } // 길 끝 전망대
  trace(c, pts); c.strokeStyle = C.cream; c.lineWidth = 3.5; c.setLineDash([18, 16]); c.stroke(); c.setLineDash([]);
};

// ── 나무와 건물 ──
export const tree = (c, { x, y, s, k }) => {
  c.save(); c.translate(x, y); c.scale(s, s); oval(c, '#0b221855', 5, 1, 22, 7);
  if (k) { box(c, '#5b4128', -3, -12, 6, 13); poly(c, '#1d4736', 0,-66, 20,-30, 13,-31, 25,-9, -25,-9, -13,-31, -20,-30); poly(c, '#2f6446', 0,-66, 20,-30, 13,-31, 25,-9, 3,-9); }
  else { box(c, '#5b4128', -3, -14, 6, 15); oval(c, '#254f35', 0, -30, 22, 21); oval(c, '#3d6b3a', 6, -35, 15, 14); oval(c, '#5c853f', 10, -39, 7, 6); }
  c.restore();
};
const shadow = (c, w) => { c.fillStyle = '#0b221850'; c.beginPath(); c.ellipse(10, 2, w, 12, 0, 0, TAU); c.fill(); };
const win = (c, x, y, w = 18, h = 20) => { box(c, C.ink, x - 2, y - 2, w + 4, h + 4, 3); box(c, '#ffe9a3', x, y, w, h, 2); line(c, C.ink, 2, x + w / 2, y, x + w / 2, y + h); };
const draw = {
  cert(c) { // 카메라와 도장이 있는 인증센터
    shadow(c, 84); box(c, '#f3dfb4', -66, -62, 132, 62, 3); box(c, '#dcc394', 34, -62, 32, 62, 3); box(c, '#b9a273', -68, -6, 136, 7);
    poly(c, C.teal, -78,-60, -56,-92, 56,-92, 78,-60); poly(c, '#2f7f96', -56,-92, 56,-92, 65,-79, -65,-79);
    for (let i = 0; i < 7; i++) box(c, i % 2 ? '#fff8e8' : C.gold, -49 + i * 14, -60, 14, 11, [0, 0, 5, 5]);
    box(c, C.ink, -15, -40, 30, 40, [6, 6, 0, 0]); box(c, '#ffe9a3', -11, -36, 22, 34, [4, 4, 0, 0]); win(c, -52, -38); win(c, 36, -38, 16);
    box(c, C.ink, -22, -118, 44, 31, 6); box(c, C.ink, -9, -123, 18, 9, 3); oval(c, C.cream, 0, -102, 11); oval(c, C.teal, 0, -102, 7.5); oval(c, '#ffffffaa', -3, -105, 2.4); oval(c, C.red, 15, -112, 2.6);
  },
  plaza(c, t) { // 하트 분수가 있는 광장
    oval(c, '#3c553166', 0, -34, 92, 44); oval(c, '#cdbf9b', 0, -38, 88, 41); oval(c, '#e9dab3', 0, -40, 78, 35); c.strokeStyle = '#cdbf9b'; c.lineWidth = 2.5; for (const r of [.42, .72]) { c.beginPath(); c.ellipse(0, -40, 78 * r, 35 * r, 0, 0, TAU); c.stroke(); }
    for (const x of [-74, 74]) { line(c, C.wood, 4, x, -36, x, -98); }
    c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-74, -96); c.quadraticCurveTo(0, -66, 74, -96); c.stroke();
    for (let i = 1; i < 10; i++) { const u = i / 10, x = -74 + 148 * u, y = -96 + 60 * u * (1 - u), s = Math.sin(t * 3 + i) * 1.5; poly(c, [C.red, C.gold, C.teal][i % 3], x - 5, y, x + 5, y, x + s, y + 12); }
    oval(c, '#a99a75', 0, -32, 36, 15); oval(c, '#f3e6c4', 0, -36, 36, 15); oval(c, '#4b9ab2', 0, -36, 30, 11); box(c, '#d8c79e', -5, -60, 10, 25, 3); oval(c, '#f3e6c4', 0, -60, 15, 5);
    for (let i = 0; i < 6; i++) { const u = (t * .8 + i / 6) % 1, a = i % 2 ? 1 : -1; oval(c, '#cfeaf0', a * u * 22, -64 - Math.sin(u * Math.PI) * 12 + u * 26, 2.2); }
    heart(c, '#9d2f20', 1.5, -79, 14); heart(c, '#e2553d', 0, -81, 14); oval(c, '#ffffff99', -7, -87, 3, 2.2);
  },
  rank(c, t) { // 시상대와 트로피
    shadow(c, 80); box(c, '#294355', -56, -80, 112, 80, 3); box(c, '#1f3442', 26, -80, 30, 80, 3); poly(c, C.red, -66,-78, 0,-108, 66,-78); poly(c, '#e0694f', -66,-78, 0,-108, 0,-99, -50,-78);
    for (const x of [-48, -22, 14, 40]) box(c, C.cream, x, -76, 8, 50, 2); win(c, -9, -70, 18, 18);
    box(c, '#e6d3a4', -22, -38, 44, 38, 2); box(c, '#cdb988', -64, -26, 42, 26, 2); box(c, '#b9a273', 22, -19, 42, 19, 2);
    c.fillStyle = C.ink; c.font = '20px "Black Han Sans",sans-serif'; c.textAlign = 'center'; c.fillText('1', 0, -13); c.font = '15px "Black Han Sans",sans-serif'; c.fillText('2', -43, -8); c.fillText('3', 43, -4);
    c.strokeStyle = C.gold; c.lineWidth = 4; c.beginPath(); c.arc(-10, -127, 7, 1.4, 4.9); c.moveTo(12, -134); c.arc(10, -127, 7, -1.7, 1.7); c.stroke();
    c.fillStyle = C.gold; c.beginPath(); c.moveTo(-12, -138); c.lineTo(12, -138); c.quadraticCurveTo(12, -117, 0, -115); c.quadraticCurveTo(-12, -117, -12, -138); c.fill(); box(c, C.gold, -3, -117, 6, 8); box(c, '#c79a10', -10, -111, 20, 6, 2);
    const k = Math.max(0, Math.sin(t * 2)) * 5; poly(c, '#fffbe6', -6, -131 - k, -5, -130, -6 + k, -129, -5, -128, -6, -127 + k, -7, -128, -6 - k, -129, -7, -130);
  },
  admin(c, t) { // 열쇠 간판이 걸린 통나무집
    shadow(c, 62); box(c, '#7b5232', 24, -78, 13, 26); for (let i = 0; i < 3; i++) { const u = (t * .35 + i / 3) % 1; c.globalAlpha = (1 - u) * .6; oval(c, '#f6e6c4', 31 + Math.sin(u * 6 + i) * 5, -84 - u * 30, 4 + u * 7); } c.globalAlpha = 1;
    box(c, '#a87345', -46, -44, 92, 44, 2); for (let y = -36; y < 0; y += 9) line(c, '#8a5a35', 2, -46, y, 46, y);
    poly(c, '#4a3322', -56,-42, 0,-80, 56,-42); poly(c, '#5f4330', -56,-42, 0,-80, 0,-71, -42,-42); box(c, C.ink, -12, -32, 24, 32, [5, 5, 0, 0]); box(c, C.wood, -9, -29, 18, 29, [4, 4, 0, 0]); oval(c, C.gold, 5, -14, 2); win(c, 22, -31, 14, 14); win(c, -37, -31, 14, 14);
    c.strokeStyle = C.gold; c.lineWidth = 3; c.beginPath(); c.arc(-6, -56, 4, 0, TAU); c.moveTo(-2, -56); c.lineTo(10, -56); c.moveTo(6, -56); c.lineTo(6, -51); c.moveTo(10, -56); c.lineTo(10, -51); c.stroke();
  },
};
draw.game = c => { // 두 자전거의 간격을 그린 간판이 걸린 미니게임 가게
  shadow(c, 74); box(c, '#f3dfb4', -58, -52, 116, 52, 3); box(c, '#dcc394', 30, -52, 28, 52, 3); box(c, '#b9a273', -60, -6, 120, 7);
  for (let i = 0; i < 8; i++) box(c, i % 2 ? '#fff8e8' : '#3f9a63', -64 + i * 16, -58, 16, 15, [0, 0, 6, 6]);
  box(c, C.ink, -13, -36, 26, 36, [5, 5, 0, 0]); box(c, '#ffe9a3', -9, -32, 18, 32, [3, 3, 0, 0]); win(c, -46, -35); win(c, 30, -35);
  box(c, C.ink, -60, -106, 120, 46, 7); box(c, C.gold, -56, -102, 112, 38, 5); c.lineCap = 'round';
  for (const x of [-34, 34]) { c.strokeStyle = C.ink; c.lineWidth = 2.4; for (const d of [-8, 8]) { c.beginPath(); c.arc(x + d, -76, 5.5, 0, TAU); c.stroke(); } line(c, C.ink, 2.2, x - 8, -76, x - 3, -86, x + 6, -86, x + 8, -76); line(c, C.ink, 3.4, x - 4, -89, x + 3, -94); oval(c, C.red, x + 6, -96, 3.2); }
  line(c, C.red, 2.6, -14, -76, 14, -76); poly(c, C.red, -19,-76, -11,-81, -11,-71); poly(c, C.red, 19,-76, 11,-81, 11,-71);
};
// 지도 오른쪽 전광판. now와 next는 미리 줄여 둔 사진, mix는 겹쳐 넘어가는 정도(0~1)
const board = (c, now, next, mix) => {
  shadow(c, 128); for (const x of [-92, 92]) { box(c, '#6b4528', x - 6, -60, 12, 62, 2); box(c, C.wood, x - 6, -60, 6, 62, 2); }
  box(c, '#5f3f26', -134, -226, 268, 182, 8); box(c, C.wood, -134, -230, 268, 180, 8); box(c, C.cream, -124, -220, 248, 160, 3); box(c, C.ink, -119, -215, 238, 150, 2);
  for (const [x, y] of [[-129, -225], [129, -225], [-129, -55], [129, -55]]) oval(c, C.gold, x, y, 2.6);
  if (now) { c.drawImage(now, -119, -215, 238, 150); if (next && mix > 0) { c.globalAlpha = mix; c.drawImage(next, -119, -215, 238, 150); c.globalAlpha = 1; } return; }
  poly(c, '#5b8fa0', -119,-215, 119,-215, 119,-65, -119,-65); poly(c, '#33525f', -119,-65, -30,-168, 50,-65); poly(c, '#8b765b', -30,-168, 50,-65, -14,-65); oval(c, C.gold, 78, -184, 13);
  c.fillStyle = '#fff8e8'; c.textAlign = 'center'; c.font = '21px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText('멋진 사진을 기다립니다', 0, -84);
};
const label = (c, b, on) => {
  const pin = b.no ? 24 : 0; c.font = '19px "Black Han Sans","Malgun Gothic",sans-serif'; const w = c.measureText(b.name).width + 18 + pin, y = -b.h - (b.id === 'rank' ? 46 : 36);
  box(c, '#0b221866', -w / 2 + 2, y + 3, w, 28, 14); box(c, on ? C.gold : C.cream, -w / 2, y, w, 28, 14); if (pin) oval(c, C.ink, -w / 2 + 14, y + 14, 10);
  c.textAlign = 'center'; c.fillStyle = C.cream; c.font = '15px "Black Han Sans",sans-serif'; if (pin) c.fillText(b.no, -w / 2 + 14, y + 19.5); c.fillStyle = C.ink; c.font = '19px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText(b.name, pin ? 11 : 0, y + 21);
};

// 지구본 기념물. at은 지금 우리가 있는 곳, text는 받침에 적는 바퀴 수
const monument = (c, at, text) => {
  shadow(c, 70); box(c, '#b9a273', -58, -16, 116, 18, 4); box(c, '#e6d3a4', -50, -44, 100, 30, 4); box(c, C.ink, -44, -40, 88, 22, 3);
  c.fillStyle = C.gold; c.textAlign = 'center'; c.font = '17px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText(text, 0, -23);
  c.strokeStyle = C.wood; c.lineWidth = 6; c.beginPath(); c.arc(0, -98, 56, -.9, 2.3); c.stroke(); box(c, C.wood, -5, -52, 10, 12); globe(c, 0, -98, 48, at, true);
};

// ── 라이더. dir: side(오른쪽) / up / down, a: 바퀴와 페달 각도, look: 레벨, 저지, 꾸미기 ──
const SUIT = { none: ['#2f7fc0', '#205f94', '#fff'], yellow: [C.gold, '#d9a900', C.ink], polka: ['#fdfdf8', '#ddd5c6', C.ink], pink: ['#f08cb4', '#cf6490', C.ink] };
const COLOR = { black: '#39434b', red: '#e0432e', orange: '#f5861f', yellow: '#f7df1e', mint: '#5fd0b0', white: '#fdfdf8', gold: '#e0a100' };
const RAINBOW = ['#e0432e', '#fdd017', '#3fb36b', '#3b8fe0', '#a25bd0', '#f08cb4'];
const number = (c, n, x, y, size, ink, flip) => { // 등번호. 왼쪽을 볼 때도 글자는 뒤집히지 않게
  if (n == null) return; c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.font = `900 ${size}px "Arial Black",Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = size / 5; c.strokeStyle = ink === '#fff' ? '#14405f' : '#fff'; c.strokeText(n, 0, 0); c.fillStyle = ink; c.fillText(n, 0, 0); c.restore();
};
const glint = (c, x, y) => poly(c, '#fffbe0', x,y - 5, x + 1.2,y - 1.2, x + 5,y, x + 1.2,y + 1.2, x,y + 5, x - 1.2,y + 1.2, x - 5,y, x - 1.2,y - 1.2); // 황금 장비의 반짝임
const pennant = (c, x, y, a) => { line(c, '#e8e2d0', 1.4, x, y, x, y - 48); const w = Math.sin(a * 1.7) * 2; c.fillStyle = C.red; c.beginPath(); c.moveTo(x, y - 48); c.quadraticCurveTo(x - 9, y - 51 + w, x - 19, y - 43 + w); c.quadraticCurveTo(x - 9, y - 40 - w, x, y - 36); c.fill(); };
export const rider = (c, dir, flip, a, look = {}) => {
  const [suit, dark, ink] = SUIT[look.jersey] || SUIT.none, frame = COLOR[look.bike] || COLOR.black, hat = COLOR[look.helmet] || COLOR.black, n = look.level, digits = String(n ?? '').length;
  const spots = list => { if (look.jersey === 'polka') for (const [x, y, r] of list) oval(c, '#d8392b', x, y, r); };
  c.save(); c.lineCap = c.lineJoin = 'round'; oval(c, '#0b221855', 2, 1, dir === 'side' ? 27 : 13, 5); if (flip) c.scale(-1, 1);
  if (dir === 'side') {
    const wheel = x => { c.strokeStyle = C.ink; c.lineWidth = 2.6; c.beginPath(); c.arc(x, -10, 9.5, 0, TAU); c.stroke(); for (let i = 0; i < 3; i++) { const b = a + i * TAU / 6; line(c, look.wheel ? RAINBOW[i * 2] : '#5b6b74', look.wheel ? 1.8 : .8, x - Math.cos(b) * 9, -10 - Math.sin(b) * 9, x + Math.cos(b) * 9, -10 + Math.sin(b) * 9); } if (look.wheel) for (let i = 0; i < 6; i++) { c.strokeStyle = RAINBOW[i]; c.lineWidth = 1.8; c.beginPath(); c.arc(x, -10, 7, a + i * TAU / 6, a + (i + 1) * TAU / 6); c.stroke(); } };
    const leg = (p, skin) => { const fx = Math.cos(p) * 5, fy = -9 + Math.sin(p) * 5, kx = (fx - 7) / 2 + 7, ky = (fy - 27) / 2 - 1; line(c, skin, 4.6, -7, -27, kx, ky, fx, fy); line(c, '#fff', 3.4, fx - 1, fy + 1, fx + 4, fy + 1); };
    if (look.flag) pennant(c, -18, -12, a);
    leg(a + Math.PI, '#94583a'); wheel(-16); wheel(16);
    line(c, frame, 2.8, -16,-10, -7,-23, 11,-24, 0,-10, -16,-10); line(c, frame, 2.8, 0,-10, -7,-23); line(c, frame, 2.8, 16,-10, 11,-27); if (frame === COLOR.gold) { line(c, '#fff2a8', 1, -15.4,-10.6, -7,-22.6, 11,-23.6, .4,-10.6); glint(c, -9, -19); } line(c, C.ink, 2.6, 11,-28, 16,-28, 17,-24); line(c, C.ink, 3, -11,-25, -4,-25);
    leg(a, '#b06d48'); line(c, dark, 6.5, -7, -27, -2, -23);
    if (look.cape) { const w = Math.sin(a * .8) * 2.5; c.fillStyle = '#6a2f94'; c.beginPath(); c.moveTo(5, -47); c.quadraticCurveTo(-14, -47, -33, -37 + w); c.lineTo(-30, -23 - w); c.quadraticCurveTo(-16, -28, -5, -27); c.fill(); line(c, C.gold, 1.8, -33, -37 + w, -30, -23 - w); }
    c.strokeStyle = suit; c.lineWidth = 13; c.beginPath(); c.moveTo(-5, -31); c.quadraticCurveTo(-2, -40, 6, -41); c.stroke(); spots([[-8,-29,1.7],[-7,-38,1.8],[1,-45,1.8],[8,-39,1.7],[1,-29,1.6]]); line(c, '#b06d48', 3.6, 7,-39, 10,-32, 15,-29); line(c, dark, 5, 7,-40, 10,-35);
    number(c, n, -1.5, -36.5, digits > 2 ? 7 : digits > 1 ? 9 : 10.5, ink, flip);
    oval(c, '#c9835a', 12, -48, 5.4); c.fillStyle = hat; c.beginPath(); c.ellipse(11, -50.5, 8, 6, .15, Math.PI, TAU); c.fill(); if (hat === COLOR.gold) glint(c, 7, -55); line(c, C.ink, 1.3, 6,-53, 14,-54); line(c, C.ink, 2, 13,-48, 17,-48);
  } else {
    const up = dir === 'up', s = Math.sin(a) * 3.5;
    if (look.flag) pennant(c, up ? 8 : -8, -14, a);
    box(c, C.ink, -2.4, -20, 4.8, 21, 2.4); if (look.wheel) for (let i = 0; i < 6; i++) box(c, RAINBOW[(i + Math.floor(a)) % 6], -2.4, -18 + i * 3, 4.8, 2); line(c, frame, 2, -4,-23, -3.4,-9); line(c, frame, 2, 4,-23, 3.4,-9);
    line(c, '#b06d48', 4.6, -6,-24, -7.5,-13 + s); line(c, '#b06d48', 4.6, 6,-24, 7.5,-13 - s); line(c, '#fff', 4, -7.5,-10 + s, -7.5,-9 + s); line(c, '#fff', 4, 7.5,-10 - s, 7.5,-9 - s);
    if (!up) { line(c, C.ink, 2.8, -13,-27, 13,-27); if (look.cape) poly(c, '#6a2f94', -10,-42, 10,-42, 15,-20, -15,-20); }
    box(c, suit, -10.5, -44, 21, 21, 7); spots([[-7,-40,1.8],[7,-40,1.8],[-8,-28,1.8],[8,-28,1.8],[0,-25,1.7],[0,-42,1.5]]); oval(c, dark, 0, -23.5, 8, 4); line(c, dark, 5, -10,-39, -13,-33); line(c, dark, 5, 10,-39, 13,-33); line(c, '#b06d48', 3.4, -13,-33, -12,-28); line(c, '#b06d48', 3.4, 13,-33, 12,-28);
    if (up) {
      if (look.cape) { const w = Math.sin(a * .8) * 1.5; poly(c, '#6a2f94', -10,-44, 10,-44, 15 + w,-15, 5,-17, -5 + w,-15, -15 + w,-17); line(c, C.gold, 1.8, -15 + w,-17, -5 + w,-15, 5,-17, 15 + w,-15); }
      number(c, n, 0, -32.5, digits > 2 ? 10 : digits > 1 ? 13 : 15, look.cape ? '#fff' : ink, false);
    }
    oval(c, '#c9835a', 0, -49, 5.6); c.fillStyle = hat; c.beginPath(); c.ellipse(0, up ? -49 : -51, 7.2, up ? 7 : 6, 0, up ? 0 : Math.PI, TAU); c.fill(); if (hat === COLOR.gold) glint(c, -5, -54); for (const x of [-3.2, 0, 3.2]) line(c, hat === COLOR.black ? '#8a97a0' : C.ink, 1.1, x, x ? -54 : -55, x, up ? -44.5 : -52);
    if (!up) { line(c, C.ink, 2.6, -4,-48.5, 4,-48.5); line(c, '#8a4d33', 1.2, -1.5,-45.5, 1.5,-45.5); }
  }
  c.restore();
};
const tag = (c, level) => { // 머리 위 이름표
  const t = `Lv.${level}`; c.font = '14px "Black Han Sans","Malgun Gothic",sans-serif'; const w = c.measureText(t).width + 14;
  box(c, '#1b2b38e6', -w / 2, -95, w, 20, 10); c.textAlign = 'center'; c.fillStyle = C.gold; c.fillText(t, 0, -80);
};
// 광장의 챔피언 한 명. 왼쪽(광장)을 바라보는 옆모습. 발밑의 저지 색 이름표에 아이디를 적는다
const champion = (c, { jersey, look }) => {
  c.save(); c.scale(1.1, 1.1); rider(c, 'side', true, .9, { ...look, jersey }); c.restore();
};
const plate = (c, { jersey, name }) => {
  c.font = '15px "Black Han Sans","Malgun Gothic",sans-serif'; const w = c.measureText(name).width + 16;
  box(c, C.ink, -w / 2 - 2, 6, w + 4, 24, 12); box(c, SUIT[jersey][0], -w / 2, 8, w, 20, 10); c.textAlign = 'center'; c.fillStyle = C.ink; c.fillText(name, 0, 23);
};
// 창 안에 라이더 한 명 그리기 (w, h는 화면 크기)
export const portrait = (canvas, look, dir = 'up', w = 96, h = 96) => {
  const k = Math.min(devicePixelRatio || 1, 2), s = h / 68, c = canvas.getContext('2d'); canvas.width = w * k; canvas.height = h * k; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
  c.scale(k, k); c.translate(w / 2, h - 6 * s); c.scale(s, s); rider(c, dir, false, .9, look); return canvas;
};

export const createVillage = (canvas, { onArrive, onMove }) => {
  const g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)'), keys = new Set();
  let admin = false, pts = roadFor(false), houses = buildingsFor(false), trees = [], scene = null, zoom = 1, cam = { x: 0, y: 0 }, dpr = 1;
  let me = { ...START }, face = 'up', flip = false, spin = 0, path = null, goal = null, speed = 0, opened = null, running = false, last = 0, pics = [], look = {}, trip = { at: place(0), text: '0바퀴' }, champs = [], touch = null; // touch: 화면에 댄 손가락 { id, x, y, dx, dy, drag }

  const plant = () => {
    const r = rnd(97); trees = [];
    for (let i = 0; i < 900 && trees.length < 120; i++) {
      const t = { x: r() * W, y: 525 + r() * (H - 540), s: .75 + r() * .55, k: r() > .4 };
      if (dist(pts[nearest(pts, t)], t) < 62 || dist(river[nearest(river, t)], t) < 50) continue;
      if (SPOTS.some(b => Math.abs(t.x - b.x) < b.w / 2 + 34 && t.y > b.y - b.h - 20 && t.y < b.y + 80) || (t.x > 700 && t.x < 1000 && Math.abs(t.y - 25 - (1222 + (t.x - 735) * .72)) < 75) || (t.x > 770 && t.x < 950 && t.y > 860 && t.y < 1130) || (t.x > 780 && t.x < 1010 && t.y > 1070 && t.y < 1180)) continue;
      if (Object.values(STAND).some(s => Math.abs(t.x - s.x) < 62 && t.y > s.y - 100 && t.y < s.y + 70)) continue;
      if (trees.some(o => dist(o, t) < 34)) continue;
      trees.push(t);
    }
    trees.sort((a, b) => a.y - b.y);
  };
  const paint = () => { // 움직이지 않는 풍경은 한 번만 그려 둔다
    const k = Math.min(zoom * dpr, 2880 / H); scene = document.createElement('canvas'); scene.width = Math.ceil(W * k); scene.height = Math.ceil(H * k);
    const c = scene.getContext('2d'); c.scale(k, k); mountains(c); ground(c); water(c); c.lineCap = 'round'; for (const [col, w] of [['#b39c69', 34], ['#cdb988', 26]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(735, 1222); c.quadraticCurveTo(845, 1335, BOARD.door.x + 20, BOARD.door.y); c.moveTo(790, 1105); c.quadraticCurveTo(858, 985, EARTH.door.x + 15, EARTH.door.y); c.moveTo(800, 1128); c.quadraticCurveTo(890, 1122, GAME.door.x + 15, GAME.door.y); c.stroke(); }
    road(c, pts, admin);
    c.save(); c.translate(START.x - 5, START.y + 48); for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) box(c, (i + j) % 2 ? C.ink : '#fdfdf8', -24 + i * 4.8, j * 5, 4.8, 5); c.restore();
    trees.forEach(t => tree(c, t));
  };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    zoom = Math.max(w / W, h / H, Math.min(w / 560, .85)); paint(); aim(1); frame();
  };
  const aim = f => { // 라이더를 따라가되 지도 밖은 보이지 않게
    const vw = canvas.width / dpr / zoom, vh = canvas.height / dpr / zoom, near = (v, size, max) => Math.max(0, Math.min(max - size, v - size / 2));
    const x = near(W / 2 + (me.x - W / 2) * .55 + Math.max(0, me.x - 780) * 1.2, vw, W), y = near(me.y - vh * .06, vh, H); cam.x += (x - cam.x) * f; cam.y += (y - cam.y) * f;
  };
  const here = () => houses.find(b => dist(b.door, me) < 44);
  const frame = () => {
    if (!scene) return; const t = calm.matches ? 1 : performance.now() / 1000, k = zoom * dpr;
    g.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k); g.drawImage(scene, 0, 0, W, H);
    const at = here(), items = houses.map(b => ({ y: b.y, f: () => { g.save(); g.translate(b.x, b.y); if (b === BOARD) { const n = pics.length, u = performance.now() / 5000, i = calm.matches ? 0 : Math.floor(u); board(g, pics[i % n], pics[(i + 1) % n], calm.matches || n < 2 ? 0 : Math.max(0, (u % 1 - .86) / .14)); } else if (b === EARTH) monument(g, trip.at, trip.text); else draw[b.id](g, t); label(g, b, b === at || b.id === goal); g.restore(); } }));
    for (const p of champs) { const s = STAND[p.jersey]; items.push({ y: Math.max(s.y, BUILDINGS[1].y + 1), f: () => { g.save(); g.translate(s.x, s.y); champion(g, p); g.restore(); } }); }
    items.push({ y: me.y, f: () => { g.save(); g.translate(me.x, me.y); g.scale(1.2, 1.2); rider(g, face, flip, spin, look); if (look.level != null) tag(g, look.level); g.restore(); } });
    for (const o of trees) if (o.y > me.y && o.y - me.y < 100 && Math.abs(o.x - me.x) < 60) items.push({ y: o.y, f: () => tree(g, o) }); // 라이더 앞에 있는 나무
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());
    if (touch?.drag) { // 손가락을 댄 자리와 미는 방향
      g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = .22; oval(g, '#1b2b38', touch.x, touch.y, 46); g.globalAlpha = .75; g.strokeStyle = C.cream; g.lineWidth = 2; g.beginPath(); g.arc(touch.x, touch.y, 46, 0, TAU); g.stroke();
      const d = Math.hypot(touch.dx, touch.dy) || 1, r = Math.min(d, 34) / d; oval(g, C.gold, touch.x + touch.dx * r, touch.y + touch.dy * r, 18); g.restore();
    }
    for (const p of champs) { const s = STAND[p.jersey]; g.save(); g.translate(s.x, s.y); plate(g, p); g.restore(); } // 아이디는 다른 그림에 가리지 않게 맨 위에
  };
  const turn = (dx, dy) => { if (Math.abs(dx) > Math.abs(dy) * .75) { face = 'side'; flip = dx < 0; } else { face = dy < 0 ? 'up' : 'down'; flip = false; } };
  const step = (dx, dy, free) => {
    const to = { x: me.x + dx, y: me.y + dy };
    if (free && !walkable(to, admin)) { if (dx && walkable({ x: to.x, y: me.y }, admin)) to.y = me.y; else if (dy && walkable({ x: me.x, y: to.y }, admin)) to.x = me.x; else return false; }
    const d = dist(me, to); if (d < .01) return false; turn(dx, dy); if (!calm.matches) spin += d / 9; me = to; return true;
  };
  const arrive = b => { path = goal = null; opened = b.id; frame(); onArrive(b.id); };
  const update = dt => {
    const dx = keys.has('right') - keys.has('left'), dy = keys.has('down') - keys.has('up');
    const pull = touch?.drag ? Math.hypot(touch.dx, touch.dy) : 0, swipe = pull > 8; // 살짝 밀면 천천히, 많이 밀면 빠르게
    if (dx || dy) { path = goal = null; const n = 215 * dt / Math.hypot(dx, dy); step(dx * n, dy * n, true); }
    else if (swipe) { path = goal = null; const n = Math.min(1, .3 + pull / 60) * 270 * dt / pull; step(touch.dx * n, touch.dy * n, true); }
    else if (path) {
      let left = speed * dt;
      while (path?.length && left > 0) {
        const p = path[0], d = dist(me, p);
        if (d < .5) { path.shift(); continue; }
        const n = Math.min(d, left); left -= n;
        if (!step((p.x - me.x) / d * n, (p.y - me.y) / d * n, !goal)) path = null;
      }
      if (!path?.length) { const b = houses.find(h => h.id === goal); path = goal = null; if (b) return arrive(b); }
    }
    const b = here(); if (!b) opened = null; else if (!path && !dx && !dy && !swipe && opened !== b.id) arrive(b); // 직접 몰고 와서 멈췄을 때
  };
  const loop = now => { if (!running) return; const dt = Math.min(.05, (now - last) / 1000); last = now; update(dt); aim(Math.min(1, dt * 6)); frame(); if (running) requestAnimationFrame(loop); };
  const goTo = id => {
    const b = houses.find(h => h.id === id); if (!b) return; keys.clear(); onMove?.();
    if (dist(me, b.door) < 20) return arrive(b);
    if (calm.matches) { me = { ...b.door }; aim(1); return arrive(b); }
    goal = id; path = route(me, id, admin); speed = speedFor(length(me, path));
  };
  const tap = (x, y) => { // 짧게 누르기: 건물이면 자동으로 달려가고, 땅이면 그 자리로
    const p = { x: x / zoom + cam.x, y: y / zoom + cam.y };
    const b = houses.find(h => Math.abs(p.x - h.x) < h.w / 2 + 12 && p.y < h.y + 12 && p.y > h.y - h.h - 50);
    if (b) return goTo(b.id);
    if (champs.some(({ jersey }) => { const s = STAND[jersey]; return Math.abs(p.x - s.x) < 34 && p.y < s.y + 32 && p.y > s.y - 78; })) return goTo('plaza');
    onMove?.(); goal = null; path = [p]; speed = 260;
  };
  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => {
    if (touch || !running || e.button) return; const [x, y] = at(e);
    touch = { id: e.pointerId, x, y, dx: 0, dy: 0, drag: false }; canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (touch?.id !== e.pointerId) return; const [x, y] = at(e); touch.dx = x - touch.x; touch.dy = y - touch.y;
    const d = Math.hypot(touch.dx, touch.dy); if (!touch.drag && d > 12) { touch.drag = true; onMove?.(); }
    if (d > 60) { const k = 1 - 60 / d; touch.x += touch.dx * k; touch.y += touch.dy * k; touch.dx = x - touch.x; touch.dy = y - touch.y; } // 기준점이 따라와서 방향을 바꾸면 바로 돈다
  });
  canvas.addEventListener('pointerup', e => { if (touch?.id !== e.pointerId) return; const t = touch; touch = null; if (!t.drag) tap(t.x, t.y); });
  for (const type of ['pointercancel', 'lostpointercapture']) canvas.addEventListener(type, e => { if (touch?.id === e.pointerId) touch = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', () => running && resize());
  new ResizeObserver(() => running && resize()).observe(canvas);
  document.fonts?.load('19px "Black Han Sans"', '인증센터').then(() => running && frame()).catch(() => {});
  return {
    goTo,
    press: (d, on) => { if (on) { keys.add(d); onMove?.(); } else keys.delete(d); },
    setAdmin(v) { if (v === admin && trees.length) return; admin = v; pts = roadFor(v); houses = buildingsFor(v); if (!walkable(me, v)) me = { ...START }; plant(); if (running) resize(); },
    // 전광판 크기로 줄여 두어 큰 사진을 계속 들고 있지 않게 한다
    setPhotos(images) { pics = images.map(im => { const k = document.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight, s = Math.max(714 / w, 450 / h); k.width = 714; k.height = 450; k.getContext('2d').drawImage(im, (714 - w * s) / 2, (450 - h * s) / 2, w * s, h * s); return k; }); if (running) frame(); },
    setLook(v) { look = v; if (running) frame(); },
    setChampions(list) { champs = list; if (running) frame(); },
    setTrip(km, text) { trip = { at: place(km), text }; if (running) frame(); },
    home() { me = { ...START }; face = 'up'; flip = false; path = goal = opened = null; },
    start() { if (running) return; running = true; if (!trees.length) plant(); keys.clear(); resize(); last = performance.now(); requestAnimationFrame(loop); },
    stop() { running = false; keys.clear(); path = goal = touch = null; },
    get state() { return { x: me.x, y: me.y, goal, opened, running, zoom, cam: { ...cam } }; },
  };
};
