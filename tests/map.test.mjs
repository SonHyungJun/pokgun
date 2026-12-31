import test from 'node:test';
import assert from 'node:assert/strict';
import { START, BUILDINGS, buildingsFor, roadFor, route, length, speedFor, walkable, dist, nearest, STAND } from '../map.js';

test('건물 순서와 관리자 숙소 표시', () => {
  assert.deepEqual(BUILDINGS.map(b => b.name), ['인증센터', '칭찬의 광장', '랭킹 확인소', '관리자 숙소']);
  assert.ok(!buildingsFor(false).some(b => b.id === 'admin') && buildingsFor(true).length === 6);
  assert.ok(roadFor(false).length < roadFor(true).length);
});
test('어디서 출발해도 문 앞에 3초 안에 도착', () => {
  for (const admin of [false, true]) for (const from of [START, { x: 60, y: 1450 }, { x: 1150, y: 520 }, ...buildingsFor(admin).map(b => b.door)]) for (const b of buildingsFor(admin)) {
    const path = route(from, b.id, admin), len = length(from, path);
    assert.ok(dist(path.at(-1), b.door) < 1 && len / speedFor(len) <= 3);
  }
});
test('길 위와 문 앞은 다닐 수 있고 건물, 강, 산은 막힌다', () => {
  for (const admin of [false, true]) { for (const p of roadFor(admin)) assert.ok(walkable(p, admin), JSON.stringify(p)); for (const b of buildingsFor(admin)) assert.ok(walkable(b.door, admin) && !walkable({ x: b.x, y: b.y - 10 }, admin)); }
  assert.ok(!walkable({ x: 600, y: 300 }, true) && !walkable({ x: 240, y: 880 }, true));
});
test('챔피언 자리는 찻길과 겹치지 않는다', () => {
  for (const s of Object.values(STAND)) assert.ok(dist(roadFor(true)[nearest(roadFor(true), s)], s) > 36, JSON.stringify(s));
});
