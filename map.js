// 마을 지도: 길, 건물 위치, 이동 계산 (화면과 무관한 순수 함수)
// 지도는 폭 1200짜리 구역을 옆으로 이어 붙인다: 첫 구역은 마을, 둘째 구역은 미니게임이 들어설 동쪽 들판
export const ZONE = 1200, W = ZONE * 2, H = 1500, TOP = 505; // TOP 위쪽은 산이라 갈 수 없다
export const START = { x: 440, y: 1330 };
export const BUILDINGS = [
  { id: 'cert', no: 1, name: '인증센터', x: 625, y: 1212, w: 150, h: 118, door: { x: 640, y: 1246 } },
  { id: 'plaza', no: 2, name: '칭찬의 광장', x: 590, y: 1012, w: 176, h: 104, door: { x: 590, y: 1047 } },
  { id: 'rank', no: 3, name: '랭킹 확인소', x: 640, y: 795, w: 144, h: 122, door: { x: 645, y: 828 } },
  { id: 'admin', no: 4, name: '관리자 숙소', x: 520, y: 582, w: 118, h: 88, door: { x: 545, y: 606 } },
];
// 지도 오른쪽 아래의 'Weekly Photo' 전광판
export const BOARD = { id: 'photo', name: 'Weekly Photo', x: 1015, y: 1372, w: 268, h: 232, door: { x: 1000, y: 1412 } };
const ROAD = [[415,1450],[425,1370],[450,1300],[545,1260],[680,1242],[800,1185],[790,1105],[690,1062],[570,1046],[430,1015],[375,940],[430,865],[560,834],[710,820],[815,745],[780,665],[670,624],[545,606],[470,612]];
const RIVER = [[455,452],[395,500],[312,565],[262,650],[300,760],[240,880],[205,1000],[250,1120],[190,1240],[150,1370],[165,1520]];

// 전광판 위쪽 언덕의 지구본
export const EARTH = { id: 'earth', name: '지구종주', x: 985, y: 846, w: 150, h: 160, door: { x: 930, y: 880 } };
// 지난주 챔피언이 서 있는 자리: 칭찬의 광장 오른쪽
export const STAND = { yellow: { x: 730, y: 914 }, polka: { x: 702, y: 1002 }, pink: { x: 761, y: 1028 } };
// 지구본과 전광판 사이의 미니게임 가게
export const GAME = { id: 'game', name: '미니게임', x: 1010, y: 1046, w: 132, h: 104, door: { x: 985, y: 1080 } };

// ── 동쪽 들판 ──
// 미니게임 배너가 들어설 자리. 앞의 세 곳은 윗길, 뒤의 세 곳은 아랫길에 있고 길 입구에서 가까운 차례로 적는다
export const LOTS = [[1545, 708, 748], [1845, 722, 759], [2130, 705, 740], [1620, 1166, 1206], [1865, 1196, 1232], [2110, 1145, 1219]].map(([x, y, road]) => ({ x, y, door: { x: x - 64, y: road } })); // 문 앞은 간판을 가리지 않게 왼쪽 길 위
// 새 미니게임은 여기에 한 줄만 더하면 된다. 그 자리의 '건설 중' 표지판은 저절로 사라진다
// { id: 'quiz', name: '수신호 맞히기', lot: 1, icon: '✋', colors: ['#1a4d5e', '#2f7f96', '#57a0ad'] }  lot은 1~6, colors는 간판의 그늘, 중간, 밝은 색
export const GAMES = [];
export const fill = games => LOTS.map((lot, i) => { const g = games.find(g => g.lot === i + 1); return g ? { ...lot, ...g, w: 132, h: 108, banner: true } : { ...lot, id: `lot${i + 1}`, name: '건설 중', w: 104, h: 84, sign: true }; });
const FIELD = fill(GAMES);
export const SPOTS = [...BUILDINGS, BOARD, EARTH, GAME, ...FIELD];

// 꺾인 점들을 부드러운 곡선(Catmull-Rom)으로 잇는다
const smooth = (p, step = 14) => {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    for (let k = 0; k < step; k++) {
      const t = k / step, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push({ x: f(0), y: f(1) });
    }
  }
  const e = p.at(-1); out.push({ x: e[0], y: e[1] });
  return out;
};
export const river = smooth(RIVER);
const fullRoad = smooth(ROAD);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const nearest = (line, p) => line.reduce((best, q, i) => dist(q, p) < dist(line[best], p) ? i : best, 0);
// 일반 회원의 길은 3번 건물을 지나 전망대에서 끝난다
const FORK = { x: 815, y: 745 }, RING = [[1400,780],[1545,742],[1845,762],[2130,742],[2268,850],[2272,1060],[2165,1192],[1865,1232],[1560,1206],[1408,1090],[1375,920]];
// 전망대에서 갈라져 들판으로 가는 길과, 들판을 한 바퀴 도는 길
const lane = smooth([[FORK.x, FORK.y], [900, 625], [1040, 590], [1200, 590], [1325, 650], RING[0]]);
const ring = smooth([RING.at(-1), ...RING, RING[0], RING[1]]).slice(14, -14);
export const LANES = [lane, ring];
export const roadFor = admin => admin ? fullRoad : fullRoad.slice(0, nearest(fullRoad, { x: 800, y: 760 }) + 1);
export const buildingsFor = admin => [...BUILDINGS.filter(b => admin || b.id !== 'admin'), BOARD, EARTH, GAME, ...FIELD];

export const walkable = (p, admin) => p.x > 30 && p.x < W - 30 && p.y > TOP && p.y < H - 30
  && !buildingsFor(admin).some(b => Math.abs(p.x - b.x) < b.w / 2 + 10 && p.y > b.y - b.h * .55 && p.y < b.y + 6)
  && dist(river[nearest(river, p)], p) > 34;

// 갈림길까지 이은 길 그물. 점마다 이웃한 점을 적어 둔다
const nets = new Map();
const netFor = admin => {
  if (nets.has(admin)) return nets.get(admin);
  const lines = [roadFor(admin), ...LANES], pts = lines.flat(), links = pts.map(() => []), join = (a, b) => { const d = dist(pts[a], pts[b]); links[a].push([b, d]); links[b].push([a, d]); };
  let n = 0; const from = lines.map(l => { const s = n; for (let i = 1; i < l.length; i++) join(s + i - 1, s + i); n += l.length; return s; });
  join(from[1], nearest(lines[0], lane[0])); join(from[2] - 1, from[2]); join(from[2], n - 1); // 전망대 갈림길, 들판 입구, 한 바퀴의 처음과 끝
  const net = { pts, links }; nets.set(admin, net); return net;
};
// 곧장 가도 강이나 건물을 지나지 않는가
const clear = (a, b, admin) => { const n = Math.ceil(dist(a, b) / 8); for (let i = 1; i < n; i++) if (!walkable({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }, admin)) return false; return true; };
// 지금 자리에서 가까운 길로 올라선 뒤, 가장 짧은 길을 따라 건물 문 앞까지
export const route = (from, id, admin) => {
  const door = SPOTS.find(b => b.id === id).door, { pts, links } = netFor(!!admin), b = nearest(pts, door);
  const a = pts.map((p, i) => [dist(p, from), i]).sort((p, q) => p[0] - q[0]).find(([, i]) => clear(from, pts[i], admin))?.[1] ?? nearest(pts, from);
  const far = pts.map(() => Infinity), prev = [], open = new Set([b]); far[b] = 0; // 문에서 거꾸로 찾는다
  while (open.size) { let u = -1; for (const i of open) if (u < 0 || far[i] < far[u]) u = i; if (u === a) break; open.delete(u); for (const [v, d] of links[u]) if (far[u] + d < far[v]) { far[v] = far[u] + d; prev[v] = u; open.add(v); } }
  const path = []; for (let i = a; i !== undefined; i = prev[i]) path.push(pts[i]);
  return [...path, door];
};
export const length = (from, path) => path.reduce((s, p, i) => s + dist(i ? path[i - 1] : from, p), 0);
// 가까우면 보통 속도, 마을 안은 멀어도 2.6초, 들판을 오갈 때는 3.8초 안에 도착
export const speedFor = (len, path = []) => path.some(p => p.x > ZONE) ? Math.max(400, len / 3.8) : Math.max(260, len / 2.6);
