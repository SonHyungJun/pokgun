import test from 'node:test';
import assert from 'node:assert/strict';
import { START, BUILDINGS, buildingsFor, roadFor, route, length, speedFor, walkable, dist, nearest, STAND, LANES, LOTS, fill, ZONE, W } from '../map.js';

test('건물 순서와 관리자 숙소 표시', () => {
  assert.deepEqual(BUILDINGS.map(b => b.name), ['인증센터', '칭찬의 광장', '랭킹 확인소', '관리자 숙소']);
  assert.ok(!buildingsFor(false).some(b => b.id === 'admin') && buildingsFor(true).length === 13);
  assert.ok(roadFor(false).length < roadFor(true).length);
});
test('어디서 출발해도 문 앞에 도착: 마을 안은 3초, 들판은 4초 안', () => {
  for (const admin of [false, true]) for (const from of [START, { x: 60, y: 1450 }, { x: 1150, y: 520 }, { x: 2360, y: 1460 }, { x: 1800, y: 960 }, { x: 2360, y: 520 }, ...buildingsFor(admin).map(b => b.door)]) for (const b of buildingsFor(admin)) {
    const path = route(from, b.id, admin), len = length(from, path);
    assert.ok(dist(path.at(-1), b.door) < 1 && len / speedFor(len, path) <= (path.some(p => p.x > ZONE) ? 4 : 3));
  }
});
test('길 위와 문 앞은 다닐 수 있고 건물, 강, 산은 막힌다', () => {
  for (const admin of [false, true]) { for (const p of roadFor(admin)) assert.ok(walkable(p, admin), JSON.stringify(p)); for (const b of buildingsFor(admin)) assert.ok(walkable(b.door, admin) && !walkable({ x: b.x, y: b.y - 10 }, admin)); }
  assert.ok(!walkable({ x: 600, y: 300 }, true) && !walkable({ x: 240, y: 880 }, true));
});
test('챔피언 자리는 찻길과 겹치지 않는다', () => {
  for (const s of Object.values(STAND)) assert.ok(dist(roadFor(true)[nearest(roadFor(true), s)], s) > 36, JSON.stringify(s));
});
test('들판 길은 끊기지 않고, 길과 배너 자리는 서로 비켜 있다', () => {
  for (const admin of [false, true]) { for (const p of LANES.flat()) assert.ok(walkable(p, admin), JSON.stringify(p)); assert.ok(dist(roadFor(admin)[nearest(roadFor(admin), LANES[0][0])], LANES[0][0]) < 40); }
  for (const [i, a] of LOTS.entries()) { // 배너 자리는 가로 180, 세로 140에 이름표 38까지
    for (const p of LANES.flat()) assert.ok(Math.abs(p.x - a.x) > 90 || p.y - a.y > 31 || a.y - p.y > 178 + 29, `${i + 1}번 자리`);
    assert.ok(LANES[1].some(p => dist(p, a.door) < 14), `${i + 1}번 문 앞`);
    for (const b of LOTS.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= 180 || Math.abs(a.y - b.y) >= 178);
    assert.ok(a.x > ZONE + 90 && a.x < W - 90 && a.y < 1470);
  }
});
test('들판을 오갈 때 길을 따라간다', () => {
  for (const admin of [false, true]) for (const from of [START, { x: 1800, y: 960 }, { x: 1590, y: 1100 }, { x: 2360, y: 1460 }]) for (const id of ['lot1', 'lot5', 'cert', 'photo']) {
    const path = route(from, id, admin); // 길에 오른 뒤에는 한 점씩 이어져서 건너뛰지 않는다
    for (let i = 1; i < path.length - 1; i++) assert.ok(dist(path[i - 1], path[i]) < 60, `${id} ${i}`);
    for (let n = Math.ceil(dist(from, path[0]) / 8), k = 1; k < n; k++) assert.ok(walkable({ x: from.x + (path[0].x - from.x) * k / n, y: from.y + (path[0].y - from.y) * k / n }, admin), id);
  }
});
test('미니게임을 넣으면 그 자리의 표지판만 배너로 바뀐다', () => {
  const field = fill([{ id: 'quiz', name: '수신호 맞히기', lot: 2, icon: '✋', colors: ['#000000', '#000000', '#000000'] }]);
  assert.equal(field.filter(f => f.sign).length, 5); assert.ok(field[1].banner && field[1].name === '수신호 맞히기' && field[1].x === LOTS[1].x);
});
