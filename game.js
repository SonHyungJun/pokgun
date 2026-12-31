// 안전거리 유지 게임의 화면과 버튼. 규칙은 ride.js
import { create, step, warning } from './ride.js?v=14';
import { rider, poly, box, oval, line, C } from './village.js?v=14';
import { tree } from './scenery.js?v=14';

const TAU = Math.PI * 2, PX = 30, WHEEL = 25.5; // PX: 1m의 그림 크기, WHEEL: 라이더 중심에서 바퀴 끝까지
const hills = (c, col, x, w, base, high) => { c.fillStyle = col; c.beginPath(); c.moveTo(-60, base); for (let i = -1; i < 9; i++) { const a = i * w - x % w; c.quadraticCurveTo(a + w / 4, base - high, a + w / 2, base - high * .45); c.quadraticCurveTo(a + w * .8, base - high * .9, a + w, base - high * .2); } c.lineTo(9 * w, base); c.fill(); };
const bubble = (c, text, x, y, size) => { c.font = `${size}px "Black Han Sans","Malgun Gothic",sans-serif`; const w = c.measureText(text).width + size; box(c, C.ink, x - w / 2 - 2, y - size * 1.5 - 2, w + 4, size * 1.7 + 4, 10); box(c, '#fff', x - w / 2, y - size * 1.5, w, size * 1.7, 9); poly(c, '#fff', x + 2, y, x + 14, y, x + 10, y + 10); c.fillStyle = '#b3261e'; c.textAlign = 'center'; c.fillText(text, x, y - size * .3); };
// 앞 라이더의 말. 되도록 한 줄로 쓰고, 좁으면 두 줄로 나눠 화면 안쪽으로 민다
const talk = (c, text, x, y, vw) => {
  c.font = '13px "Black Han Sans","Malgun Gothic",sans-serif'; const words = text.split(' '), max = c.measureText(text).width < vw - 32 ? vw : 150, rows = ['']; for (const w of words) { if (c.measureText(`${rows.at(-1)} ${w}`).width > max) rows.push(w); else rows[rows.length - 1] = `${rows.at(-1)} ${w}`.trim(); }
  const w = Math.max(...rows.map(r => c.measureText(r).width)) + 18, h = rows.length * 17 + 10, cx = Math.max(w / 2 + 6, Math.min(vw - w / 2 - 6, x)); y = Math.max(y, h + 4);
  box(c, C.ink, cx - w / 2 - 1.5, y - h - 1.5, w + 3, h + 3, 10); box(c, '#fff', cx - w / 2, y - h, w, h, 9); poly(c, '#fff', x - 5, y - 1, x + 7, y - 1, x + 4, y + 7); c.fillStyle = C.ink; c.textAlign = 'center'; rows.forEach((r, i) => c.fillText(r, cx, y - h + 18 + i * 17));
};
// 앞 라이더 머리 위의 속도. 곧 바뀌거나 바뀌는 중이면 화살표로 방향을 보여 준다
const speedTag = (c, v, turn, x, y) => {
  c.font = '15px "Black Han Sans",sans-serif'; const t = `${Math.round(v)}km`, w = c.measureText(t).width + (turn ? 28 : 14), l = x - w / 2; box(c, C.ink, l, y - 19, w, 19, 9); c.fillStyle = C.gold; c.textAlign = 'left'; c.fillText(t, l + 7, y - 4);
  if (turn) { const a = l + w - 12, m = y - 9.5; poly(c, turn < 0 ? '#ff8a73' : '#7df0a8', a - 5, m + turn * 4, a + 5, m + turn * 4, a, m - turn * 5); }
};
const deer = (c, a, jump) => { // 달리는 고라니
  c.save(); c.translate(0, -jump); c.lineCap = 'round'; const k = Math.sin(a) * 9;
  for (const [x, s] of [[-13, k], [-9, -k], [11, -k], [15, k]]) line(c, '#7a4e2c', 3.4, x, -20, x + s, -1);
  oval(c, '#a87345', 0, -25, 19, 9); oval(c, '#f1dfc0', -19, -27, 4, 5); line(c, '#a87345', 8, 14, -28, 21, -42); oval(c, '#a87345', 25, -45, 8, 5.5); poly(c, '#8a5a35', 17,-47, 14,-58, 21,-50); poly(c, '#8a5a35', 22,-49, 23,-59, 27,-49); oval(c, C.ink, 27, -46, 1.4); line(c, '#fff', 1.8, 30, -41, 30, -36); c.restore();
};
const lamp = (c, red) => { box(c, C.ink, -3, -104, 6, 104, 2); box(c, C.ink, -13, -148, 26, 48, 6); oval(c, red ? '#ff4a35' : '#5b2620', 0, -135, 8.5); oval(c, red ? '#234a33' : '#3fd07a', 0, -114, 8.5); };

// 하늘에 뜨는 세모 표지판. 무슨 일이 생기는지 그림으로 먼저 알려 준다
const sign = (c, id) => {
  c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -40); c.lineTo(42, 32); c.lineTo(-42, 32); c.closePath(); c.fillStyle = C.gold; c.fill(); c.strokeStyle = '#c8322a'; c.lineWidth = 7; c.stroke();
  if (id === 'deer') { c.save(); c.translate(-3, 27); c.scale(.62, .62); deer(c, .9, 0); c.restore(); }
  if (id === 'rain') { for (const [x, y, r] of [[-9, 4, 8], [2, -2, 10], [12, 5, 7]]) oval(c, C.ink, x, y, r); for (const x of [-12, 0, 12]) line(c, '#1f5f73', 3, x + 2, 15, x - 1, 24); }
  if (id === 'hole') { line(c, C.ink, 4, -24, 16, -11, 16); line(c, C.ink, 4, 11, 16, 24, 16); c.beginPath(); c.arc(0, 14, 10, .2, Math.PI - .2); c.stroke(); }
  if (id === 'light') { box(c, C.ink, -8, -12, 16, 38, 5); oval(c, '#5b2620', 0, -5, 4.6); oval(c, '#8a7a2a', 0, 7, 4.6); oval(c, '#3fe07f', 0, 19, 4.6); }
  if (id === 'hill') { poly(c, C.ink, -22,2, 24,25, -22,25); line(c, C.ink, 3.4, -4, -5, 14, 5); poly(c, C.ink, 19,8, 10,8, 14,0); }
  if (id === 'corner') { c.strokeStyle = C.ink; c.lineWidth = 6; c.beginPath(); c.moveTo(-10, 26); c.lineTo(-10, 12); c.quadraticCurveTo(-10, 2, 2, 2); c.stroke(); poly(c, C.ink, 1,-7, 15,2, 1,11); }
  if (id === 'tunnel') { c.fillStyle = C.ink; c.beginPath(); c.arc(0, 10, 17, Math.PI, 0); c.lineTo(17, 25); c.lineTo(-17, 25); c.fill(); poly(c, C.gold, -2,10, 2,10, 7,25, -7,25); }
};

export const createGame = ({ canvas, now, gapText, time, say, warn, gas, brake, look, sound, hush, onEnd }) => {
  const g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  let s = null, phase = 'off', left = 0, last = 0, raf = 0, road = 0, spin = 0, wide = 4, tilt = 0, dark = 0, wood = 0, seat = 40, aimX = 40, placed = false, ended = 0, held = { gas: new Set(), brake: new Set() };
  const hold = () => ({ gas: held.gas.size > 0, brake: held.brake.size > 0 });
  const paintButtons = () => { gas.classList.toggle('on', held.gas.size > 0); brake.classList.toggle('on', held.brake.size > 0); };
  const letGo = () => { held.gas.clear(); held.brake.clear(); paintButtons(); };

  const draw = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const k = Math.min(devicePixelRatio || 1, 2); if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); placed = false; }
    const z = Math.min(w / (128 + wide * PX), h / 150, 2.2), vw = w / z, vh = h / z, floor = Math.max(vh * .8, Math.min(vh - 34, 112)), e = s.event, meX = seat, leadX = meX + WHEEL * 2 + s.gap * PX, back = leadX - WHEEL; // back: 앞 라이더의 뒷바퀴 끝
    aimX = Math.max(40, (vw - s.gap * PX) / 2 - WHEEL - 4); if (!placed) { seat = aimX; placed = true; return draw(); }
    const crash = s.over === 'crash', t = performance.now() / 1000, after = e ? e.t - e.warn : 0;
    g.setTransform(k * z, 0, 0, k * z, 0, 0); const rain = e?.id === 'rain';
    const sky = g.createLinearGradient(0, 0, 0, floor); sky.addColorStop(0, rain ? '#51646d' : '#2f7186'); sky.addColorStop(1, rain ? '#9fb0b1' : '#a9d0d0'); g.fillStyle = sky; g.fillRect(0, 0, vw, vh);
    g.save(); g.translate(vw / 2, floor); g.rotate(tilt * Math.PI / 180); g.translate(-vw / 2, -floor);
    hills(g, rain ? '#5b7078' : '#6fa0ab', road * .04, 190, floor + 6, 74); hills(g, '#4c6b3f', road * .12, 150, floor + 6, 44);
    box(g, '#64803c', -80, floor - 20, vw + 160, vh); // 풀밭
    for (let i = Math.floor(road * .5 / 74) - 1; i * 74 - road * .5 < vw + 60; i++) { if (wood > .05) { g.globalAlpha = wood; for (const q of [0, 26, 50]) tree(g, { x: i * 74 - road * .5 + q + 8, y: floor - 21 + q % 4, s: .74 + ((i * 7 + q) % 5) / 14, k: (i + q) % 4 !== 0 }); g.globalAlpha = 1; } tree(g, { x: i * 74 - road * .5 + (i * 37 % 23), y: floor - 15, s: .62 + (i * 13 % 7) / 22, k: i % 3 !== 0 }); }
    if (e?.id === 'tunnel' && dark < .97) { const x = leadX + 20 + Math.max(-2, e.warn - e.t) * 60; oval(g, '#5c6b62', x + 90, floor - 4, 96, 84); box(g, '#1b2329', x + 26, floor - 62, 130, 60, [46, 0, 0, 0]); } // 다가오는 터널 입구
    box(g, '#cfc4a4', -80, floor - 11, vw + 160, 36); box(g, rain ? '#69706f' : '#8f9490', -80, floor - 8, vw + 160, 30);
    g.fillStyle = C.cream; for (let x = -(road % 52) - 52; x < vw + 60; x += 52) g.fillRect(x, floor + 14, 26, 2.4);
    // 지킬 간격: 앞 라이더 뒷바퀴에서부터 빨강(너무 가까움), 초록(알맞음)
    const near = back - s.zone.min * PX, far = back - s.zone.max * PX;
    box(g, '#d8392b99', near, floor - 7, back - near, 17); box(g, '#3fd07acc', far, floor - 7, near - far, 17); g.fillStyle = '#fff'; g.fillRect(near - 1, floor - 7, 2, 17); g.fillRect(far - 1, floor - 7, 2, 17);
    if (e?.id === 'hole' && e.acted) { const x = leadX + 46 - after * 34; oval(g, '#4c5150', x, floor + 3, 21, 6); oval(g, '#23282a', x, floor + 2, 17, 4.4); }
    if (e?.id === 'light') { g.save(); g.translate(leadX + (e.acted ? 50 - after * 12 : 50 + (e.warn - e.t) * 16), floor - 9); { const q = e.acted ? .8 : .8 - (e.warn - e.t) * .14; g.scale(q, q); } lamp(g, false); g.restore(); }
    if (e?.id === 'corner') for (let i = 0; i < 3; i++) { const x = leadX + 40 + i * 30 + (e.acted ? -after * 22 : (e.warn - e.t) * 55); box(g, C.ink, x + 9, floor - 24, 3, 16); box(g, '#c8322a', x, floor - 44, 21, 21, 2); poly(g, '#fff', x + 5,floor - 40, x + 10,floor - 40, x + 16,floor - 33.5, x + 10,floor - 27, x + 5,floor - 27, x + 11,floor - 33.5); } // 급커브를 알리는 갈매기 표지
    if (e?.id === 'deer' && e.acted && after < 1.8) { g.save(); g.translate(leadX + 62 - after * 8, floor - 16 + after * 26); g.scale(-1, 1); deer(g, t * 17, Math.sin(Math.min(1, after / 1.2) * Math.PI) * 16); g.restore(); }
    // 앞 라이더
    const me = look(), signal = !s.over && (e ? (e.id === 'hole' || e.id === 'light' || e.id === 'corner') && e.t > .4 && after < 1 : s.change < 1 && s.next < s.goal);
    g.save(); g.globalAlpha = 1 - dark * .62; g.translate(leadX, floor); if (crash) { g.translate(5, 0); g.rotate(.12); }
    rider(g, 'side', false, spin * 1.02, { jersey: me.jersey === 'yellow' ? 'polka' : 'yellow', bike: 'red', helmet: 'white' });
    if (signal) { line(g, '#b06d48', 4, 3, -38, -9, -25, -16, -14); oval(g, '#b06d48', -17, -12, 3.2); } // 아래로 뻗은 손: 속도를 줄인다는 수신호
    if (e?.acted && s.lead > s.goal + 1 || crash) { oval(g, '#ff4a3555', -13, -27, 8); oval(g, '#ff4a35', -13, -27, 3); }
    g.restore();
    g.save(); g.translate(meX, floor); if (crash) { g.translate(0, -3); g.rotate(-.2); } rider(g, 'side', false, spin, me); g.restore();
    if (!crash) { // 두 바퀴 사이의 간격. 말풍선에 가리지 않게 도로 아래쪽에 적는다
      const y = floor + 14, a = meX + WHEEL, ok = !warning(s); g.lineCap = 'butt'; line(g, C.ink, 2, a, y, back, y); line(g, C.ink, 2, a, y - 4, a, y + 4); line(g, C.ink, 2, back, y - 4, back, y + 4);
      const text = `${s.gap.toFixed(1)}m`; g.font = '14px "Black Han Sans",sans-serif'; const tw = g.measureText(text).width + 12, cx = (a + back) / 2; box(g, C.ink, cx - tw / 2, y - 5, tw, 19, 9); g.fillStyle = ok ? '#7df0a8' : '#ffd257'; g.textAlign = 'center'; g.fillText(text, cx, y + 9.5);
    }
    if (crash) for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + (calm.matches ? 0 : t * 2), x = (meX + leadX) / 2 + Math.cos(a) * 30, y = floor - 66 + Math.sin(a) * 9; poly(g, C.gold, x,y - 6, x + 2,y - 2, x + 6,y, x + 2,y + 2, x,y + 6, x - 2,y + 2, x - 6,y, x - 2,y - 2); }
    if (!crash) { const goal = !e && s.change < 1 ? s.next : s.goal; speedTag(g, s.lead, Math.abs(goal - s.lead) > 1 ? Math.sign(goal - s.lead) : 0, leadX + 4, floor - 60); }
    if (s.over === 'lost') bubble(g, '야!!', Math.max(meX + 6, 40), floor - 66, 26);
    g.restore();
    if (rain) { g.strokeStyle = '#dcecf299'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 97.3 - t * 90) % (vw + 30), y = (i * 61.7 + t * 420) % (vh + 20), q = x < 0 ? x + vw + 30 : x; g.moveTo(q, y - 12); g.lineTo(q - 3, y); } g.stroke(); }
    if (dark > .01) { const r = g.createRadialGradient(meX + 40, floor - 24, 26, meX + 40, floor - 24, 150); r.addColorStop(0, `rgba(12,18,24,${dark * .1})`); r.addColorStop(1, `rgba(12,18,24,${dark * .84})`); g.fillStyle = r; g.fillRect(0, 0, vw, vh); }
    if (e && !e.acted && !s.over) talk(g, e.talk, leadX, floor - 87, vw);
    if (e?.acted && !s.over) { const q = calm.matches ? 1 : Math.min(1, after * 5), size = Math.min(1, (floor - 104) / 84); if (size > .35) { g.save(); g.translate(vw / 2, 26 / z + 46 * size + 12); g.scale(q * size, q * size); sign(g, e.id); g.restore(); } }
    if (phase === 'count') { g.fillStyle = '#1b2b3899'; g.fillRect(0, 0, vw, vh); g.fillStyle = C.gold; g.textAlign = 'center'; g.font = '80px "Black Han Sans",sans-serif'; g.fillText(Math.ceil(left), vw / 2, vh / 2 + 28); }
  };
  const put = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const words = () => {
    put(now, `${Math.round(s.lead)}km`); put(gapText, `${s.gap.toFixed(1)}m`); put(time, `${Math.floor(s.t)}초`);
    const soon = s.change < 1 ? s.next < s.goal ? '앞 라이더가 곧 느려집니다' : '앞 라이더가 곧 빨라집니다' : '';
    put(say, s.event ? s.event.acted ? s.event.say : `앞 라이더: ${s.event.talk}` : s.relax > 0 && s.t > 3 ? '이제 괜찮아. 다시 1~2m로 붙어도 돼' : soon || `앞 라이더 시속 ${s.goal}km`); say.classList.toggle('alert', !!s.event?.acted); say.classList.toggle('go', s.event?.id === 'light' && s.event.acted); say.classList.toggle('talk', !!s.event && !s.event.acted);
    const w = phase === 'play' ? warning(s) : ''; put(warn, w); warn.classList.toggle('near', s.gap < s.zone.min); gapText.classList.toggle('bad', !!w);
  };
  // 말풍선이 뜰 때 벨, 상황이 벌어질 때 그 소리. 비와 내리막은 말과 함께 시작되므로 벨 바로 뒤에 낸다
  const cue = (before, acted) => {
    const e = s.event; if (s.over) { hush(); sound(s.over === 'crash' ? 'crash' : 'ya'); return; }
    const early = e && (e.id === 'rain' || e.id === 'hill');
    if (e && e !== before) { sound('bell'); if (early) sound(e.id, .55); } else if (e && e.acted && !acted && !early) sound(e.id);
  };
  const loop = at => {
    if (phase === 'off') return; const dt = Math.min(.05, (at - last) / 1000 || 0); last = at;
    if (phase === 'count') { left -= dt; if (left <= 0) phase = 'play'; }
    else if (phase === 'play') {
      const before = s.event, acted = before?.acted; step(s, dt, hold()); cue(before, acted); road += s.me / 3.6 * PX * dt * .8; const { gas: up, brake: down } = hold(); if (!calm.matches && !down) spin += (up ? 15 : 7) * dt; // 가속하면 페달이 빨리 돈다
      if (s.over) { phase = 'end'; ended = 0; letGo(); if (s.over === 'crash') navigator.vibrate?.(180); }
    } else if (phase === 'end') { ended += dt; if (ended > 1.1) { phase = 'done'; onEnd({ over: s.over, why: s.why, seconds: s.t, safe: s.safe, points: Math.round(s.points) }); } }
    const ease = Math.min(1, dt * 3); wide += (Math.max(4, s.zone.limit * .5 + 1.5, s.gap + .7) - wide) * ease; tilt += ((s.event?.slope ? 5 : 0) - tilt) * ease; dark += ((s.event?.id === 'tunnel' && s.event.acted ? 1 : 0) - dark) * ease; seat += (aimX - seat) * Math.min(1, dt * 2); wood += ((s.event?.id === 'deer' ? 1 : 0) - wood) * ease;
    draw(); words(); raf = phase === 'done' ? 0 : requestAnimationFrame(loop);
  };
  const run = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); };
  const fresh = () => { s = create(); road = spin = tilt = dark = wood = 0; wide = 4; placed = false; letGo(); };

  for (const [b, kind] of [[gas, 'gas'], [brake, 'brake']]) {
    b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); held[kind].add(e.pointerId); paintButtons(); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, e => { held[kind].delete(e.pointerId); paintButtons(); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const KEY = { Space: 'gas', ArrowLeft: 'gas', ArrowUp: 'gas', ArrowRight: 'brake', ArrowDown: 'brake' };
  addEventListener('keydown', e => { if (KEY[e.code] && ['count', 'play', 'end'].includes(phase)) { e.preventDefault(); if (phase !== 'end') { held[KEY[e.code]].add(e.code); paintButtons(); } } });
  addEventListener('keyup', e => { if (KEY[e.code] && phase !== 'off') { if (phase !== 'done') e.preventDefault(); held[KEY[e.code]].delete(e.code); paintButtons(); } });
  addEventListener('blur', letGo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); hush(); } else if (phase === 'play') { phase = 'count'; left = 3; } }); // 다른 앱을 보고 오면 3초를 다시 센다
  new ResizeObserver(() => { if (s && canvas.clientWidth && phase !== 'off') draw(); }).observe(canvas);
  return {
    ready() { fresh(); phase = 'done'; draw(); words(); }, // 시작 버튼을 누르기 전의 멈춘 화면
    start() { fresh(); phase = 'count'; left = 3; run(); },
    stop() { phase = 'off'; cancelAnimationFrame(raf); letGo(); hush(); },
    get state() { return { ...s, phase }; },
  };
};
