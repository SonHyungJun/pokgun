// 포스터풍 자전거 마을을 캔버스에 그리고, 라이더를 움직인다
import { W, ZONE, H, START, BUILDINGS, BOARD, EARTH, GAME, STAND, roadFor, buildingsFor, walkable, route, length, speedFor, dist } from './map.js?v=24';
import { drawSky, windy, sway, createLife, squash, burst } from './life.js?v=24';
import { landscape, paintSky, plant, tree } from './scenery.js?v=24';
import { eastern, plantEast } from './east.js?v=24';
import { building, live } from './buildings.js?v=24';
import { rider, SUIT } from './rider.js?v=24';
import { place } from './earth.js?v=24';

export { rider };
export const C = { ink: '#1b2b38', cream: '#f8e3b8', gold: '#fdd017', teal: '#1f5f73', red: '#c8452f', wood: '#8a5a35' };
const TAU = Math.PI * 2;

export const poly = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
export const box = (c, fill, x, y, w, h, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
export const oval = (c, fill, x, y, rx, ry = rx) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
export const line = (c, stroke, w, ...p) => { c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const heart = (c, fill, x, y, s) => { c.fillStyle = fill; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.3, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s); c.fill(); };

// ── 이름표 ──
const label = (c, b, on) => {
  const pin = b.no ? 24 : 0; c.font = '19px "Black Han Sans","Malgun Gothic",sans-serif'; const w = c.measureText(b.name).width + 18 + pin, y = -b.h - ({ rank: 62, cert: 48, photo: 46 }[b.id] || 38);
  box(c, '#0b221866', -w / 2 + 2, y + 3, w, 28, 14); box(c, on ? C.gold : C.cream, -w / 2, y, w, 28, 14); if (pin) oval(c, C.ink, -w / 2 + 14, y + 14, 10);
  c.textAlign = 'center'; c.fillStyle = C.cream; c.font = '15px "Black Han Sans",sans-serif'; if (pin) c.fillText(b.no, -w / 2 + 14, y + 19.5); c.fillStyle = C.ink; c.font = '19px "Black Han Sans","Malgun Gothic",sans-serif'; c.fillText(b.name, pin ? 11 : 0, y + 21);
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
  let admin = false, pts = roadFor(false), houses = buildingsFor(false), trees = [], grove = null, tiles = [], work = null, sky = null, painted = '', wind = new Set(), fine = 2, slow = 0, pop = { id: null, at: 0 }, zoom = 1, cam = { x: 0, y: 0 }, dpr = 1;
  let me = { ...START }, face = 'up', flip = false, spin = 0, path = null, goal = null, speed = 0, opened = null, running = false, last = 0, pics = [], look = {}, trip = { at: place(0), text: '0바퀴' }, champs = [], touch = null, slice = 0; // slice: 동쪽을 이어 그릴 때까지 센 시간. touch: 화면에 댄 손가락 { id, x, y, dx, dy, drag }

  const life = createLife(), bounce = id => { if (!calm.matches) pop = { id, at: performance.now() }; };
  const paint = () => { // 움직이지 않는 풍경은 한 번만 그려 둔다
    const k = Math.min(zoom * Math.min(devicePixelRatio || 1, 2), 2880 / H), key = `${k}/${admin}`; if (tiles.length && painted === key) return; painted = key; wind = new Set([...windy(trees), ...windy(grove || [])]);
    const sheet = () => { const s = document.createElement('canvas'); s.width = Math.ceil(ZONE * k); s.height = Math.ceil(H * k); const c = s.getContext('2d'); c.scale(k, k); return c; };
    const home = sheet(), east = sheet(); landscape(home, pts, admin, trees, wind); work = (function* () { if (!grove) { grove = plantEast(); for (const t of windy(grove)) wind.add(t); yield; } yield* eastern(east, pts, admin, [...trees, ...grove], wind); })(); tiles = [home.canvas, east.canvas]; // 동쪽은 먼저 보이지 않으므로 조금씩 나눠 그린다
    sky = document.createElement('canvas'); sky.width = ZONE; sky.height = 540; paintSky(sky.getContext('2d'));
  };
  const ahead = all => { do if (work?.next().done) work = null; while (all && work); };
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    dpr = Math.min(devicePixelRatio || 1, fine); canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    zoom = Math.max(w / ZONE, h / H, Math.min(w / 560, .85)); paint(); aim(1); frame();
  };
  const aim = f => { // 라이더를 따라가되 지도 밖은 보이지 않게. 888부터는 라이더가 늘 가운데
    const vw = canvas.width / dpr / zoom, vh = canvas.height / dpr / zoom, near = (v, size, max) => Math.max(0, Math.min(max - size, v - size / 2));
    const mid = ZONE / 2, x = near(me.x > 888 ? me.x : mid + (me.x - mid) * .55 + Math.max(0, me.x - 780) * 1.2, vw, W), y = near(me.y - vh * .06, vh, H); cam.x += (x - cam.x) * f; cam.y += (y - cam.y) * f;
  };
  const here = () => houses.find(b => dist(b.door, me) < 44);
  const frame = () => {
    if (!tiles.length) return; const t = calm.matches ? 1 : performance.now() / 1000, k = zoom * dpr;
    g.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k); const vw = canvas.width / k, vh = canvas.height / k, awake = !calm.matches;
    drawSky(g, sky, awake ? t : 0, cam, vw); if (cam.x + vw > ZONE) ahead(true); tiles.forEach((s, i) => { if (cam.x + vw > i * ZONE && cam.x < (i + 1) * ZONE) g.drawImage(s, i * ZONE, 0, ZONE, H); }); if (awake) { life.water(g, t, cam, vw, vh); if (fine > 1.25) life.clouds(g, t, cam, vw, vh); }
    const at = here(), seen = houses.filter(b => Math.abs(b.x - cam.x - vw / 2) < vw / 2 + b.w / 2 + 90), items = seen.map(b => ({ y: b.y, f: () => { g.save(); g.translate(b.x, b.y); const age = (performance.now() - pop.at) / 1000, q = pop.id === b.id && squash(age); if (q) { burst(g, age, b.w, b.h); g.scale(...q); } building(g, b.sign ? 'sign' : b.id, k, b === EARTH ? trip.at : null, b); if (b === BOARD) { const n = pics.length, u = performance.now() / 5000, i = calm.matches ? 0 : Math.floor(u); live.photo(g, pics[i % n], pics[(i + 1) % n], calm.matches || n < 2 ? 0 : Math.max(0, (u % 1 - .86) / .14)); } else if (b === EARTH) live.earth(g, trip.text); else if (b.sign) return live.sign(g), g.restore(); else if (b.banner) live.banner(g, b); else live[b.id](g, t); if (awake) g.translate(0, Math.sin(t * 2.4 + b.x) * (b.id === goal ? 6 : 2.5)); label(g, b, b === at || b.id === goal); g.restore(); } }));
    for (const p of champs) { const s = STAND[p.jersey]; items.push({ y: Math.max(s.y, BUILDINGS[1].y + 1), f: () => { g.save(); g.translate(s.x, s.y); champion(g, p); g.restore(); } }); }
    if (awake) items.push({ y: me.y - 1, f: () => life.ground(g) });
    items.push({ y: me.y, f: () => { g.save(); g.translate(me.x, me.y); g.scale(1.2, 1.2); rider(g, face, flip, spin, look); if (look.level != null) tag(g, look.level); g.restore(); } });
    for (const o of wind) if (o.x > cam.x - 50 && o.x < cam.x + vw + 50 && o.y > cam.y - 10 && o.y < cam.y + vh + 110) items.push({ y: o.y, f: () => awake ? sway(g, o, t, k > 2 ? 3 : k > 1.2 ? 2 : 1.5) : tree(g, o) });
    for (const o of me.x > ZONE && grove || trees) if (!wind.has(o) && o.y > me.y && o.y - me.y < 100 && Math.abs(o.x - me.x) < 60) items.push({ y: o.y, f: () => tree(g, o) }); // 라이더 앞에 있는 나무
    items.sort((a, b) => a.y - b.y).forEach(i => i.f());
    if (awake) life.air(g, t, cam, vw, vh);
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
  const arrive = b => { path = goal = null; opened = b.id; frame(); if (!b.sign) onArrive(b.id); }; // '건설 중' 표지판 앞에서는 서기만 한다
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
  const loop = now => { if (!running) return; const dt = Math.min(.05, (now - last) / 1000); const lag = now - last; last = now; const was = me; update(dt); if (!calm.matches) life.move(me, dt, dist(was, me), face, flip);
    if (fine > 1.25 && lag < 400) { slow = slow * .97 + (lag > 27 ? .03 : 0); if (slow > .7) { fine = fine > 1.5 ? 1.5 : 1.25; slow = 0; resize(); } } // 계속 느리면 선명도를 두 단계까지 낮추고 구름 그림자를 빼서 움직임을 지킨다
    const b = goal && houses.find(h => h.id === goal); if (b && pop.near !== goal && dist(me, b.door) < 130) { bounce(goal); pop.near = goal; } // 도착하기 직전에 건물이 반긴다
    if (work && (slice += dt) > .25) { slice = 0; ahead(); } aim(Math.min(1, dt * 6)); frame(); if (running) requestAnimationFrame(loop); };
  const goTo = id => {
    const b = houses.find(h => h.id === id); if (!b) return; keys.clear(); onMove?.();
    if (dist(me, b.door) < 20) return arrive(b);
    if (calm.matches) { me = { ...b.door }; aim(1); return arrive(b); }
    bounce(id); goal = id; path = route(me, id, admin); speed = speedFor(length(me, path), path);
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
  let over = null; // 마우스를 올린 건물도 튀어서 누를 수 있다는 것을 알려 준다
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || touch || !running) return; const [x, y] = at(e), p = { x: x / zoom + cam.x, y: y / zoom + cam.y }, id = houses.find(h => Math.abs(p.x - h.x) < h.w / 2 + 12 && p.y < h.y + 12 && p.y > h.y - h.h - 50)?.id || null;
    if (id !== over) { over = id; canvas.style.cursor = id ? 'pointer' : ''; if (id && !goal) bounce(id); }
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
    setAdmin(v) { if (v === admin && trees.length) return; admin = v; pts = roadFor(v); houses = buildingsFor(v); if (!walkable(me, v)) me = { ...START }; trees = plant(pts); if (running) resize(); },
    // 전광판 크기로 줄여 두어 큰 사진을 계속 들고 있지 않게 한다
    setPhotos(images) { pics = images.map(im => { const k = document.createElement('canvas'), w = im.naturalWidth, h = im.naturalHeight, s = Math.max(714 / w, 450 / h); k.width = 714; k.height = 450; k.getContext('2d').drawImage(im, (714 - w * s) / 2, (450 - h * s) / 2, w * s, h * s); return k; }); if (running) frame(); },
    setLook(v) { look = v; if (running) frame(); },
    setChampions(list) { champs = list; if (running) frame(); },
    setTrip(km, text) { trip = { at: place(km), text }; if (running) frame(); },
    home() { me = { ...START }; face = 'up'; flip = false; path = goal = opened = null; },
    start() { if (running) return; running = true; slow = 0; life.clear(); if (!trees.length) trees = plant(pts); keys.clear(); resize(); last = performance.now(); requestAnimationFrame(loop); },
    stop() { running = false; keys.clear(); path = goal = touch = null; },
    get state() { return { x: me.x, y: me.y, goal, opened, running, zoom, cam: { ...cam } }; },
  };
};
