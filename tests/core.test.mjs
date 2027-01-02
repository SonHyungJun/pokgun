import test from 'node:test';
import assert from 'node:assert/strict';
import { weekStart, range, score, certPoint, rank, parseCapture, readable, mergeReads, doubts, thursday, levelOf, lookFor, ITEMS, JERSEYS, PLAIN, laps, nextStop, STOPS, LAP } from '../core.js';

test('한국 시간 월요일 0시에 주가 바뀜', () => {
  assert.equal(weekStart(new Date('2027-01-03T14:59:59Z')), '2026-12-28'); // 일 23:59
  assert.equal(weekStart(new Date('2027-01-03T15:00:00Z')), '2027-01-04'); // 월 00:00
});
test('걸친 주는 목요일 기준', () => {
  assert.equal(thursday('2026-12-28'), '2026-12-31');
  assert.deepEqual(range('month', '2026-12'), ['2026-12-01', '2027-01-01']);
  assert.deepEqual(range('year', '2026'), ['2026-01-01', '2027-01-01']);
});
test('점수와 공동 순위', () => {
  assert.equal(certPoint('2026-12-28'), 100);
  assert.equal(certPoint('2027-01-04'), 30);
  assert.equal(score({ cert: 100, km: 100, m: 1000 }), 250);
  assert.equal(score({ cert: 30, km: 51.77, m: 565, hearts: 22 }), 132);
  const r = rank([{ nickname: 'b', cert: 30, km: 0, m: 0 }, { nickname: 'a', cert: 30, km: 0, m: 0 }, { nickname: 'c', cert: 60, km: 0, m: 0 }, { nickname: 'd', cert: 0, km: 1, m: 0 }]);
  assert.deepEqual(r.map(x => [x.nickname, x.place]), [['c', 1], ['a', 2], ['b', 2], ['d', 4]]);
});
test('캡처 글자 해석', () => {
  assert.deepEqual(parseCapture('이번 주\n거리 123.4 km\n시간 5시간 30분\n획득 고도 1,234 m', '2026-12-28'), { km: 123.4, m: 1234, period: 'current', dot: true });
  assert.equal(parseCapture('지난 주 거리 10 km', '2026-12-28').period, 'other');
  assert.equal(parseCapture('12월 28일 - 1월 3일', '2026-12-28').period, 'current');
  assert.equal(parseCapture('12월 21일 - 12월 27일', '2026-12-28').period, 'other');
  assert.deepEqual(parseCapture('평속 25 km/h', '2026-12-28'), { km: null, m: null, period: 'unknown', dot: false });
});
test('실제 스트라바 화면(영문)의 인식 글자', () => {
  const text = 'SKT 1:30\nThis week  & AllRide ~\nDistance           Elev Gain\n51.77km 565m\nTime\n1h 53m\nPast 12 weeks\n400 km\n200 km\n0 km\nNOV DEC JAN';
  assert.deepEqual(parseCapture(text, '2026-12-28'), { km: 51.77, m: 565, period: 'current', dot: true });
  // 고도를 못 읽었을 때 시간(53m)이나 그래프 눈금으로 채우지 않는다
  assert.deepEqual(parseCapture(text.replace('51.77km 565m', ''), '2026-12-28'), { km: null, m: null, period: 'current', dot: false });
});

test('레벨은 100점마다 하나, 잠긴 꾸미기는 벗김', () => {
  assert.deepEqual([0, 99, 99.9, 100, 3000, 10000].map(levelOf), [0, 0, 0, 1, 30, 100]);
  assert.deepEqual(lookFor({ shirt: 'blue', bike: 'purple', helmet: 'orange', flag: true, wheel: true, cape: true }, 20), { shirt: 'red', bike: 'red', helmet: 'orange', flag: true, wheel: false, cape: false });
  assert.equal(lookFor(undefined, 100).cape, false);
});
test('저지, 자전거, 헬멧은 노랑을 뺀 무지개 순서와 흰색, 챔피언 저지와 노란색 장비는 고를 수 없음', () => {
  for (const k of ['shirt', 'bike', 'helmet']) assert.deepEqual(ITEMS[k].map(i => i.slice(0, 2)), [['red', 0], ['orange', 10], ['green', 20], ['blue', 30], ['navy', 40], ['purple', 50], ['white', 60]]);
  assert.equal(lookFor({ shirt: 'blue' }, 29).shirt, 'red'); assert.equal(lookFor({ shirt: 'blue' }, 30).shirt, 'blue');
  for (const j of Object.keys(JERSEYS)) assert.equal(lookFor({ shirt: j }, 100).shirt, 'red');
  for (const v of ['yellow', 'gold', 'black', 'mint']) assert.deepEqual(lookFor({ bike: v, helmet: v }, 100), PLAIN);
});
test('지구종주 바퀴 수와 다음 도시', () => {
  assert.deepEqual([0, 400, 16831.5, LAP - .1, LAP, LAP * 2.5].map(laps), ['0.000', '0.009', '0.42', '0.99', '1.00', '2.50']);
  assert.deepEqual(STOPS.map(s => s.at), STOPS.map(s => s.at).toSorted((a, b) => a - b));
  assert.equal(nextStop(0).name, '베이징'); assert.equal(nextStop(LAP - 1).name, '서울'); assert.equal(nextStop(LAP).name, '베이징');
});

test('등록할 수 있는 값과 관리자가 확인할 기록', () => {
  assert.deepEqual([{ km: 51.77, m: 565 }, { km: 0, m: 0 }, { km: null, m: 5 }, { km: 5, m: null }, { km: 5177, m: 5 }, { km: 1500, m: 12000 }, { km: 1500.01, m: 5 }, { km: 5, m: 12001 }].map(readable), [true, true, false, false, false, true, false, false]);
  assert.deepEqual(doubts({ km: 500, m: 10000 }), []); assert.deepEqual(doubts(undefined), []);
  assert.equal(doubts({ km: 501, m: 10001, unsure: true }).length, 3);
  assert.deepEqual(doubts({ km: 900, m: 1, byAdmin: true }), []);
});

test('놓친 소수점과 쉼표 되살리기', () => {
  const read = (d, e) => { const { km, m } = parseCapture(`This week\nDistance Elev Gain Time\n${d} km ${e} m 6h 21m\nPast 12 weeks\n500 km`, '2026-12-28'); return [km, m]; };
  assert.deepEqual(read('15118', '1,951'), [151.18, 1951]); // 회원 캡처에서 실제로 나온 결과
  assert.deepEqual(read('151 18', '1 951'), [151.18, 1951]); assert.deepEqual(read('151. 18', '1.951'), [151.18, 1951]); assert.deepEqual(read('151,18', '51'), [151.18, 51]);
  assert.deepEqual(read('1234', '0'), [12.34, 0]); assert.deepEqual(read('1,234.56', '12,345'), [1234.56, 12345]); assert.deepEqual(read('1,234', '5'), [1234, 5]);
  assert.deepEqual(read('98', '565'), [98, 565]); assert.deepEqual(read('8.5', '1951'), [8.5, 1951]);
});
test('여러 번 읽은 결과 모으기', () => {
  const r = (km, m, dot, period = 'current') => ({ km, m, dot, period });
  assert.deepEqual(mergeReads([r(512, 1951, false), r(5.12, 1951, true)]), { km: 5.12, m: 1951, period: 'current', agreed: false });
  assert.deepEqual(mergeReads([r(151.18, 1951, false), r(151.18, 1951, true, 'unknown')]), { km: 151.18, m: 1951, period: 'current', agreed: true });
  assert.deepEqual(mergeReads([r(81.76, null, true), r(81.76, 1910, true), r(81.16, 1910, true)]), { km: 81.76, m: 1910, period: 'current', agreed: true });
  assert.equal(mergeReads([r(987, 5, false), r(987, 5, false)]).agreed, false); // 소수점을 한 번도 못 읽음
  assert.deepEqual(mergeReads([r(1711.17, 71000, true), r(1711.17, 71000, true), r(11.17, 710, true)]).km, 11.17);
  assert.deepEqual(mergeReads([r(null, null, false, 'other')]), { km: null, m: null, period: 'other', agreed: false });
});
