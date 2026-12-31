// 안전거리 유지 게임의 규칙 (화면과 무관한 순수 계산). 거리는 m, 속도는 km/h, 시간은 초
export const NORMAL = { min: 1, max: 2, limit: 3 };
const FEEL = .45; // 실제 속도 차이를 그대로 쓰면 손으로 따라갈 수 없어 조금 느리게 옮긴다
const UP = 12, EASE = -7, BRAKE = -25; // 가속, 그냥 둘 때, 브레이크 (1초에 바뀌는 km/h)
// 앞 라이더가 talk를 말하면 지킬 간격이 넓어지고, warn(3)초 뒤 상황(say)이 벌어지며 rate로 속도를 줄인다. hold초 뒤에 끝난다
export const EVENTS = {
  deer: { talk: '숲이 우거져서 야생동물이 나올 거 같아', say: '고라니가 나왔어. 간격을 더 벌려야 돼!', when: '고라니가 나왔을 때', min: 3, max: 5, limit: 8, from: 60, to: 30, rate: 40, warn: 3, hold: 4 },
  rain: { talk: '어, 비가 내린다', say: '비가 내리고 있어. 간격을 더 벌려야 돼!', when: '비가 내릴 때', min: 2, max: 4, limit: 7, drop: 25, rate: 28, warn: 3, hold: 5, grip: .7 },
  hole: { talk: '도로 표면이 좋지 않은 거 같아', say: '앞에 구멍이 있어. 간격을 더 벌려야 돼!', when: '앞에 구멍이 있을 때', min: 2, max: 4, limit: 7, drop: 28, rate: 40, warn: 3, hold: 3.5 },
  light: { talk: '전방에 교차로가 보인다', say: '파란불이야. 속도를 줄이면서 안전하게 건너자!', when: '교차로에서', min: 3, max: 5, limit: 8, to: 20, rate: 32, warn: 3, hold: 4.5 },
  // 내리막은 급감속이 없다. 둘 다 빨라지는데 뒷사람이 더 빨라져서 브레이크로 간격을 지켜야 한다
  hill: { talk: '다운힐은 즐거워!', say: '저절로 빨라지고 있어. 브레이크로 간격을 지켜야 돼!', when: '내리막에서', min: 2, max: 4, limit: 7, from: 65, warn: 3, hold: 3.5, slope: 16, then: 'corner' },
  // 내리막 끝에 늘 이어진다. 급감속이 시작되면 저절로 빨라지는 것은 멈춘다
  corner: { talk: '코너가 보여', say: '코너야. 속도를 줄여야 돼!', when: '코너에서', min: 3, max: 5, limit: 8, to: 30, rate: 35, warn: 3, hold: 4, slope: 16, follows: true },
  tunnel: { talk: '터널이 보인다', say: '터널이야. 앞이 잘 안 보여! 간격을 더 벌려야 돼!', when: '터널에서', min: 2, max: 4, limit: 7, drop: 28, rate: 38, warn: 3, hold: 5 },
};
const toward = (v, goal, by) => v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by);
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

export const create = (rnd = Math.random) => ({ rnd, t: 0, gap: 1.5, me: 40, lead: 40, goal: 40, next: 45, change: 5, zone: { ...NORMAL, limit: 5 }, relax: 4, /* 출발할 때는 조작에 익숙해질 시간을 준다 */ event: null, quiet: 9, deck: [], moved: false, points: 0, safe: 0, over: null, why: '' });

// 5초마다 바뀌는 앞 라이더의 다음 속도. 오래 버틸수록 크게 바뀐다
const plan = s => {
  const big = s.t > 60 ? 20 : s.t > 25 ? 15 : 10, list = [];
  for (let v = 30; v <= 60; v += 5) { const d = Math.abs(v - s.goal); if (d >= 5 && d <= big) list.push(v); }
  return pick(list, s.rnd);
};
const begin = (s, follow) => {
  if (!follow && !s.deck.length) { s.deck = Object.keys(EVENTS).filter(k => !EVENTS[k].follows); for (let i = s.deck.length - 1; i > 0; i--) { const j = Math.floor(s.rnd() * (i + 1)); [s.deck[i], s.deck[j]] = [s.deck[j], s.deck[i]]; } if (s.deck.at(-1) === s.last) s.deck.reverse(); }
  const id = follow || (s.last = s.deck.pop()), e = EVENTS[id]; // 같은 일이 잇달아 나오지 않는다
  s.event = { id, ...e, t: 0, acted: false, gapThen: null }; s.zone = { min: e.min, max: e.max, limit: e.limit };
  if (e.from) s.goal = e.from;
};
const finish = (s, over, why) => { s.over = over; s.why = why; };
const m = v => `${v.toFixed(1)}m`;

// 한 걸음 진행. gas: 가속 버튼, brake: 브레이크 버튼
export const step = (s, dt, { gas = false, brake = false } = {}) => {
  if (s.over) return s;
  s.t += dt; const e = s.event;
  if (e) {
    e.t += dt;
    if (!e.acted && e.t >= e.warn) { e.acted = true; e.gapThen = s.gap; if (e.rate) { e.slope = 0; s.goal = Math.min(s.lead, e.to ?? Math.max(20, s.lead - e.drop)); } }
    if (e.t >= e.warn + e.hold && e.then) begin(s, e.then);
    else if (e.t >= e.warn + e.hold) { s.event = null; s.quiet = Math.max(4.5, 8 - s.t / 30); s.relax = 4; s.change = 5; s.goal = Math.max(30, Math.min(60, Math.round(s.lead / 5) * 5)); s.next = plan(s); s.zone = { ...NORMAL, limit: s.zone.limit }; }
  } else {
    if (s.relax > 0) s.relax -= dt; else s.zone.limit = Math.max(NORMAL.limit, s.zone.limit - dt * 1.2); // 이벤트가 끝나면 다시 붙을 시간을 준다
    s.change -= dt; if (s.change <= 0) { s.goal = s.next; s.next = plan(s); s.change = 5; }
    s.quiet -= dt; if (s.quiet <= 0 && s.zone.limit <= NORMAL.limit) begin(s);
  }
  const now = s.event;
  s.lead = toward(s.lead, s.goal, (now?.acted && now.rate || (now ? 11 : 7)) * dt);
  if (gas || brake || s.t > 4) s.moved = true; // 처음 4초는 버튼을 누르기 전까지 같은 속도로 달려 준다
  if (s.moved) s.me = Math.max(0, Math.min(85, s.me + (brake ? BRAKE * (now?.grip ?? 1) : gas ? UP : EASE + (now?.slope ?? 0)) * dt));
  s.gap += (s.lead - s.me) / 3.6 * FEEL * dt;
  const good = s.gap >= s.zone.min && s.gap <= s.zone.max; if (good) s.safe += dt;
  s.points += dt * (good ? 20 : 10);
  if (s.gap <= 0) {
    s.gap = 0;
    finish(s, 'crash', now?.slope ? '내리막에서는 가만히 있어도 빨라져요. 브레이크를 나눠 잡으며 2m 이상 벌려 주세요.' : now?.acted ? now.gapThen < now.min ? `${now.when} 간격이 ${m(now.gapThen)}였어요. ${now.min}m 이상 벌려야 해요.` : `${now.when} 간격은 좋았는데 브레이크가 늦었어요. 앞이 느려지면 바로 잡아 주세요.`
      : now ? `${now.when} 오히려 가까이 붙었어요. ${now.min}m 이상 벌려야 해요.` : '앞 라이더에게 너무 바짝 붙었어요. 최소 1m는 지켜 주세요.');
  } else if (s.gap >= s.zone.limit) finish(s, 'lost', `간격이 ${m(s.zone.limit)}까지 벌어져서 '야!!'를 외쳤어요. ${now ? `이때는 ${now.min}~${now.max}m가 알맞아요.` : '평소에는 1~2m가 알맞아요.'}`);
  return s;
};
// 지금 보여줄 주의 문구
export const warning = s => s.gap < s.zone.min ? '너무 가깝습니다' : s.gap > s.zone.max ? '점점 멀어집니다' : '';
