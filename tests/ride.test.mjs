import test from 'node:test';
import assert from 'node:assert/strict';
import { create, step, EVENTS, warning } from '../ride.js';

const seeded = n => () => (n = n * 16807 % 2147483647) / 2147483647;
// 사람처럼 늦게 반응하는 라이더. aim은 지키려는 간격을 정하는 함수, late는 반응이 늦는 시간(초)
const play = (seed, aim, late = .25, limit = 90) => {
  const s = create(seeded(seed)), seen = [], dt = 1 / 60, log = [];
  while (!s.over && s.t < limit) {
    log.push({ gap: s.gap, v: s.lead - s.me, want: aim(s) }); const o = log[Math.max(0, log.length - 1 - Math.round(late / dt))];
    const push = o.gap - o.want + o.v * .3; step(s, dt, { gas: push > .25, brake: push < -.9 });
    if (s.event && seen.at(-1) !== s.event.id) seen.push(s.event.id);
  }
  return { ...s, seen };
};
const runs = (aim, late) => Array.from({ length: 60 }, (_, i) => play(i * 7919 + 11, aim, late));
const mean = l => l.reduce((a, r) => a + r.t, 0) / l.length;
const careful = s => (s.zone.min + s.zone.max) / 2;

test('상황에 맞게 벌리면 오래 버티고, 그대로 붙어 가면 사고가 난다', () => {
  const good = runs(careful), same = runs(() => 1.5), near = runs(() => .5);
  console.log('평균 초: 벌림', mean(good).toFixed(1), '1.5m 고정', mean(same).toFixed(1), '0.5m', mean(near).toFixed(1), '| 끝까지', good.filter(r => !r.over).length, '| 늦은 반응 .45', mean(runs(careful, .45)).toFixed(1));
  assert.ok(good.filter(r => !r.over).length >= 45);
  assert.ok(same.filter(r => r.over === 'crash').length >= 55 && mean(same) < mean(good) / 2 && mean(near) <= mean(same));
});
test('이벤트마다: 지킬 간격이면 피하고 1.2m면 부딪힌다', () => {
  for (const [id, e] of Object.entries(EVENTS)) if (e.rate) for (const [gap, want] of [[e.min + .5, null], [1.2, 'crash']]) {
    const s = create(seeded(5)); s.deck = [id === 'corner' ? 'hill' : id]; s.quiet = 0; s.zone.limit = 3; step(s, .001);
    if (id === 'corner') { s.gap = 3; s.event.t = 6.5; step(s, .001); } assert.equal(s.event.id, id);
    s.event.t = e.warn - .001; s.lead = s.me = id === 'corner' ? 65 : e.from || 50; s.gap = gap;
    let t = 0; while (!s.over && s.event) { t += 1 / 60; step(s, 1 / 60, { brake: t > .45 && s.me > s.lead, gas: s.me < s.lead - 2 }); }
    assert.equal(s.over, want, `${id} ${gap}`); if (want) assert.match(s.why, /1\.2m였어요/);
  }
});
test('가만히 있으면 놓치고, 계속 가속하면 부딪힌다', () => {
  const a = create(seeded(3)), b = create(seeded(3)); while (!a.over) step(a, 1 / 60); while (!b.over) step(b, 1 / 60, { gas: true });
  assert.equal(a.over, 'lost'); assert.equal(b.over, 'crash'); assert.match(b.why, /최소 1m/);
});
test('앞 라이더는 평소 30~60km, 주의 문구와 이벤트 순서', () => {
  const r = play(77, careful, .2, 150); assert.ok(r.goal >= 20 && r.goal <= 60 && r.seen.length > 5); assert.equal(new Set(r.seen.filter(x => x !== 'corner').slice(0, 6)).size, 6); assert.ok(r.seen.every((x, i) => (x === 'corner') === (r.seen[i - 1] === 'hill')) );
  const s = create(); s.gap = .5; assert.equal(warning(s), '너무 가깝습니다'); s.gap = 2.5; assert.equal(warning(s), '점점 멀어집니다'); s.gap = 1.5; assert.equal(warning(s), '');
});
test('내리막: 가만히 있으면 부딪히고 브레이크를 나눠 잡으면 지난다', () => {
  const ride = careful => { const s = create(seeded(5)); s.deck = ['hill']; s.quiet = 0; s.zone.limit = 3; s.moved = true; step(s, .001); let top = 0; while (!s.over && s.event?.id === 'hill') { const u = s.gap - 3 + (s.lead - s.me) * .3; step(s, 1 / 60, careful ? { brake: u < 0, gas: u > 1.5 } : {}); top = Math.max(top, s.me); } return { ...s, top }; };
  const a = ride(false), b = ride(true); assert.equal(a.over, 'crash'); assert.match(a.why, /내리막/); assert.equal(b.over, null); assert.ok(b.top > 55);
});
test('모든 상황은 앞 라이더의 말로 시작하고 3초 뒤에 벌어진다', () => { for (const e of Object.values(EVENTS)) assert.ok(e.talk && e.warn === 3); });
