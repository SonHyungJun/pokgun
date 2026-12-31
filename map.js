// 마을 지도: 길, 건물 위치, 이동 계산 (화면과 무관한 순수 함수)
export const W = 1200, H = 1500, TOP = 505; // TOP 위쪽은 산이라 갈 수 없다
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
export const SPOTS = [...BUILDINGS, BOARD, EARTH, GAME];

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
export const roadFor = admin => admin ? fullRoad : fullRoad.slice(0, nearest(fullRoad, { x: 800, y: 760 }) + 1);
export const buildingsFor = admin => [...BUILDINGS.filter(b => admin || b.id !== 'admin'), BOARD, EARTH, GAME];

export const walkable = (p, admin) => p.x > 30 && p.x < W - 30 && p.y > TOP && p.y < H - 30
  && !buildingsFor(admin).some(b => Math.abs(p.x - b.x) < b.w / 2 + 10 && p.y > b.y - b.h * .55 && p.y < b.y + 6)
  && dist(river[nearest(river, p)], p) > 34;

// 지금 자리에서 가까운 길로 올라선 뒤, 길을 따라 건물 문 앞까지
export const route = (from, id, admin) => {
  const door = SPOTS.find(b => b.id === id).door, road = roadFor(admin);
  const a = nearest(road, from), b = nearest(road, door);
  const mid = a <= b ? road.slice(a, b + 1) : road.slice(b, a + 1).reverse();
  return [...mid, door];
};
export const length = (from, path) => path.reduce((s, p, i) => s + dist(i ? path[i - 1] : from, p), 0);
// 가까우면 보통 속도, 멀어도 2.6초 안에 도착
export const speedFor = len => Math.max(260, len / 2.6);
