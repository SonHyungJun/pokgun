import { SUPABASE_URL, SUPABASE_KEY, EMAIL_DOMAIN } from './config.js';
import { kst, weekStart, range, thursday, emailFor, addDays, certPoint, levelOf, lookFor, PLAIN, HEART_START, HEART_LIMIT } from './core.js?v=13';

export const demo = !SUPABASE_URL || !SUPABASE_KEY;

// ── 체험 모드: 이 기기의 localStorage에만 저장. 초대코드는 아무 값이나 가능 ──
function demoBackend() {
  const load = () => JSON.parse(localStorage.getItem('pokgun-demo') || '{"users":[],"records":[],"me":null}');
  const save = d => localStorage.setItem('pokgun-demo', JSON.stringify(d));
  const shelf = [...(globalThis.demoMedia || [])];
  const likes = d => (d.likes || []).filter(l => d.records.some(r => r.userId === l.to && r.week === l.week)); // 기록이 지워지면 하트도 사라짐
  const find = (d, n) => d.users.find(u => u.nickname.toLowerCase() === n.toLowerCase());
  return {
    async me() { const d = load(); const u = d.users.find(u => u.id === d.me); return u ? { id: u.id, nickname: u.nickname, isAdmin: u.isAdmin } : null; },
    async signUp(nickname, password) {
      const d = load();
      if (find(d, nickname)) throw new Error('이미 있는 아이디입니다.');
      const u = { id: crypto.randomUUID(), nickname, password, isAdmin: !d.users.length };
      d.users.push(u); d.me = u.id; save(d);
    },
    async signIn(nickname, password) {
      const d = load(), u = find(d, nickname);
      if (!u || u.password !== password) throw new Error('아이디 또는 비밀번호가 다릅니다.');
      d.me = u.id; save(d);
    },
    async signOut() { const d = load(); d.me = null; save(d); },
    async myRecords() { const d = load(); return d.records.filter(r => r.userId === d.me).sort((a, b) => b.week.localeCompare(a.week)); },
    async saveRecord({ km, m }) {
      const d = load(), week = weekStart();
      d.records = d.records.filter(r => !(r.userId === d.me && r.week === week));
      d.records.push({ userId: d.me, week, km, m, uploadedAt: new Date().toISOString() });
      save(d);
    },
    async ranking(kind, key) {
      const d = load(), [from, to] = range(kind, key), out = new Map(), inside = w => thursday(w) >= from && thursday(w) < to;
      const of = id => { if (!out.has(id)) out.set(id, { nickname: d.users.find(u => u.id === id).nickname, count: 0, km: 0, m: 0, cert: 0, hearts: 0 }); return out.get(id); };
      for (const r of d.records) if (inside(r.week)) { const o = of(r.userId); o.count++; o.cert += certPoint(r.week); o.km += r.km; o.m += r.m; }
      for (const l of likes(d)) if (inside(l.week) && l.week >= HEART_START) { of(l.from).hearts++; of(l.to).hearts++; }
      return [...out.values()];
    },
    async plaza() {
      const d = load(), week = weekStart(), L = likes(d).filter(l => l.week === week);
      return d.records.filter(r => r.week === week).map(r => ({ userId: r.userId, nickname: d.users.find(u => u.id === r.userId).nickname, km: r.km, m: r.m, hearts: L.filter(l => l.to === r.userId).length, liked: L.some(l => l.to === r.userId && l.from === d.me) }));
    },
    async like(to, on) {
      const d = load(), week = weekStart(), rest = likes(d).filter(l => !(l.from === d.me && l.to === to && l.week === week));
      if (on && rest.filter(l => l.from === d.me && l.week === week).length >= HEART_LIMIT) throw new Error(`하트는 일주일에 ${HEART_LIMIT}개까지 줄 수 있습니다`);
      d.likes = on ? [...rest, { from: d.me, to, week }] : rest; save(d);
    },
    async riders() {
      const d = load(), last = addDays(weekStart(), -7), L = likes(d), R = v => Math.round(v * 10) / 10;
      const sum = (id, week) => {
        const rs = d.records.filter(r => r.userId === id && (!week || r.week === week)), hs = L.filter(l => !week || l.week === week);
        return { points: R(rs.reduce((s, r) => s + certPoint(r.week) + r.km + r.m / 20, 0) + hs.filter(l => l.week >= HEART_START && (l.from === id || l.to === id)).length), m: rs.reduce((s, r) => s + r.m, 0), got: hs.filter(l => l.to === id).length };
      };
      const list = d.users.map(u => ({ u, all: sum(u.id), w: sum(u.id, last) })), top = k => Math.max(...list.map(x => x.w[k]));
      const best = { yellow: ['points', top('points')], polka: ['m', top('m')], pink: ['got', top('got')] };
      return list.map(({ u, all, w }) => { const level = levelOf(all.points); return { userId: u.id, nickname: u.nickname, points: all.points, level, look: lookFor(d.looks?.[u.id], level), jerseys: Object.keys(best).filter(j => best[j][1] > 0 && w[best[j][0]] === best[j][1]), last: { yellow: w.points, polka: w.m, pink: w.got } }; });
    },
    async setLook(look) { const d = load(); d.looks = { ...d.looks, [d.me]: { ...PLAIN, ...look } }; save(d); },
    async journey() { const d = load(), week = weekStart(), sum = f => d.records.filter(f).reduce((s, r) => s + r.km, 0); return { total: sum(() => true), week: sum(r => r.week === week), mine: sum(r => r.week === week && r.userId === d.me) }; },
    async saveGame(points) { const d = load(), month = kst().toISOString().slice(0, 7), old = d.games?.[d.me]; if (old?.month === month && old.points >= points) return; d.games = { ...d.games, [d.me]: { month, points } }; save(d); },
    async gameRanking() {
      const d = load(), month = kst().toISOString().slice(0, 7), list = Object.entries(d.games || {}).filter(([, g]) => g.month === month).map(([id, g]) => ({ nickname: d.users.find(u => u.id === id).nickname, points: g.points, mine: id === d.me })).sort((a, b) => b.points - a.points);
      return list.map(g => ({ ...g, place: 1 + list.findIndex(o => o.points === g.points) }));
    },
    async media() { return [...shelf]; }, // 체험 모드의 음악과 사진은 새로고침하면 사라짐
    async addMedia(kind, blob, title) { shelf.unshift({ id: crypto.randomUUID(), kind, title, active: false, url: URL.createObjectURL(blob) }); },
    async dropMedia(m) { shelf.splice(shelf.findIndex(x => x.id === m.id), 1); },
    async setMusic(id) { for (const m of shelf) m.active = m.id === id; },
    async adminHearts() {
      const d = load(), out = new Map();
      for (const l of likes(d)) for (const [id, k] of [[l.from, 'given'], [l.to, 'received']]) {
        const key = `${id} ${l.week}`; if (!out.has(key)) out.set(key, { userId: id, nickname: d.users.find(u => u.id === id).nickname, week: l.week, given: 0, received: 0 }); out.get(key)[k]++;
      }
      return [...out.values()];
    },
    async adminRecords(week) { const d = load(); return d.records.filter(r => r.week === week).map(r => ({ ...r, nickname: d.users.find(u => u.id === r.userId).nickname })); },
    async adminDelete(userId, week) { const d = load(); d.records = d.records.filter(r => !(r.userId === userId && r.week === week)); save(d); },
    async adminAll() { const d = load(); return d.records.map(r => ({ ...r, nickname: d.users.find(u => u.id === r.userId).nickname })); },
    async adminClear() { const d = load(), n = d.records.length; d.records = []; d.likes = []; save(d); return n; },
    async adminReset(nickname, password) { const d = load(), u = find(d, nickname); if (!u) throw new Error('없는 아이디입니다.'); u.password = password; save(d); },
    async captureUrl() { return null; },
  };
}

// ── 실제 모드: Supabase ──
async function supabaseBackend() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const db = createClient(SUPABASE_URL, SUPABASE_KEY);
  const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const uid = async () => (await db.auth.getSession()).data.session?.user.id;
  const row = r => ({ userId: r.user_id, week: r.week_start, km: Number(r.distance_km), m: r.elevation_m, uploadedAt: r.uploaded_at, image: r.image_path, nickname: r.profiles?.nickname });
  const allRecords = async () => { // 서버가 한 번에 최대 1000개만 주므로 나눠서 받는다
    const out = [];
    for (;;) {
      const page = ok(await db.from('records').select('*,profiles(nickname)').order('week_start').order('user_id').range(out.length, out.length + 999));
      if (!page.length) return out;
      out.push(...page.map(row));
    }
  };
  return {
    async me() {
      const id = await uid(); if (!id) return null;
      const p = ok(await db.from('profiles').select('id,nickname,is_admin').eq('id', id).single());
      return { id, nickname: p.nickname, isAdmin: p.is_admin };
    },
    async signUp(nickname, password, invite) {
      const { data, error } = await db.auth.signUp({ email: emailFor(nickname, EMAIL_DOMAIN), password, options: { data: { nickname, invite } } });
      if (error) throw new Error('가입하지 못했습니다. 초대코드와 아이디 중복을 확인하세요. (' + error.message + ')');
      if (!data.session) throw new Error("설정 오류: Supabase의 'Confirm email'을 꺼 주세요.");
    },
    async signIn(nickname, password) {
      const { error } = await db.auth.signInWithPassword({ email: emailFor(nickname, EMAIL_DOMAIN), password });
      if (error) throw new Error('아이디 또는 비밀번호가 다릅니다.');
    },
    async signOut() { try { localStorage.removeItem('pokgun-links'); } catch { /* 저장이 막힌 브라우저 */ } await db.auth.signOut(); },
    async myRecords() { return ok(await db.from('records').select('*').eq('user_id', await uid()).order('week_start', { ascending: false })).map(row); },
    async saveRecord({ km, m, image }) {
      const id = await uid(), week = weekStart(), path = `${id}/${week}.jpg`;
      if (image) ok(await db.storage.from('captures').upload(path, image, { upsert: true, contentType: 'image/jpeg' }));
      ok(await db.from('records').upsert({ user_id: id, week_start: week, distance_km: km, elevation_m: m, image_path: image ? path : null }, { onConflict: 'user_id,week_start' }));
    },
    async ranking(kind, key) {
      const [from, to] = range(kind, key);
      return ok(await db.rpc('rankings', { p_from: from, p_to: to })).map(r => ({ nickname: r.nickname, count: Number(r.uploads), km: Number(r.km), m: Number(r.elevation), cert: Number(r.cert), hearts: Number(r.hearts) }));
    },
    async riders() {
      return ok(await db.rpc('riders')).map(r => ({ userId: r.user_id, nickname: r.nickname, points: Number(r.points), level: r.level, look: { bike: r.bike, helmet: r.helmet, flag: r.flag, wheel: r.wheel, cape: r.cape }, jerseys: r.jerseys, last: { yellow: Number(r.last_points), polka: Number(r.last_elevation), pink: Number(r.last_hearts) } }));
    },
    async setLook(l) { ok(await db.rpc('set_look', { p_bike: l.bike, p_helmet: l.helmet, p_flag: l.flag, p_wheel: l.wheel, p_cape: l.cape })); },
    async journey() { const [r] = ok(await db.rpc('journey')); return { total: Number(r.total_km), week: Number(r.week_km), mine: Number(r.my_km) }; },
    async saveGame(points, seconds) { ok(await db.rpc('save_game', { p_points: points, p_seconds: Math.round(seconds * 100) / 100 })); },
    async gameRanking() { return ok(await db.rpc('game_ranking')).map(r => ({ place: Number(r.place), nickname: r.nickname, points: r.points, mine: r.mine })); },
    // 최신순. 파일 주소는 30일짜리를 받아 28일 동안 다시 써서, 같은 파일을 매번 내려받지 않게 한다
    async media() {
      const list = ok(await db.from('media').select('*').order('created_at', { ascending: false }));
      let links = {}; try { links = JSON.parse(localStorage.getItem('pokgun-links')) || {}; } catch { /* 처음이거나 저장이 막힘 */ }
      const need = list.map(m => m.path).filter(p => !(links[p]?.until > Date.now()));
      if (need.length) for (const s of ok(await db.storage.from('media').createSignedUrls(need, 30 * 86400))) if (s.signedUrl) links[s.path] = { url: s.signedUrl, until: Date.now() + 28 * 86400000 };
      links = Object.fromEntries(list.filter(m => links[m.path]).map(m => [m.path, links[m.path]]));
      try { localStorage.setItem('pokgun-links', JSON.stringify(links)); } catch { /* 저장이 막힌 브라우저 */ }
      return list.filter(m => links[m.path]).map(m => ({ id: m.id, kind: m.kind, title: m.title, active: m.active, path: m.path, url: links[m.path].url }));
    },
    async addMedia(kind, blob, title, ext) {
      const path = `${kind}/${crypto.randomUUID()}.${ext}`, type = { mp3: 'audio/mpeg', m4a: 'audio/mp4', jpg: 'image/jpeg' }[ext], box = db.storage.from('media');
      // 기기마다 다른 파일 형식 이름(audio/x-m4a 등)을 보관소가 받는 이름으로 통일
      ok(await box.upload(path, new Blob([blob], { type }), { contentType: type, cacheControl: '2592000' }));
      try { ok(await db.from('media').insert({ kind, title, path })); } catch (e) { await box.remove([path]); throw e; }
    },
    async dropMedia(m) { ok(await db.storage.from('media').remove([m.path])); ok(await db.from('media').delete().eq('id', m.id)); },
    async setMusic(id) { ok(await db.rpc('set_music', { p_id: id })); },
    async plaza() { return ok(await db.rpc('plaza')).map(r => ({ userId: r.user_id, nickname: r.nickname, km: Number(r.km), m: r.elevation, hearts: Number(r.hearts), liked: r.liked })); },
    async like(to, on) { ok(await db.rpc('set_like', { p_receiver: to, p_on: on })); },
    async adminHearts() {
      const out = [];
      for (;;) {
        const page = ok(await db.rpc('admin_hearts').order('week_start').order('user_id').range(out.length, out.length + 999));
        if (!page.length) return out;
        out.push(...page.map(r => ({ userId: r.user_id, nickname: r.nickname, week: r.week_start, given: Number(r.given), received: Number(r.received) })));
      }
    },
    async adminRecords(week) { return ok(await db.from('records').select('*,profiles(nickname)').eq('week_start', week)).map(row); },
    async adminDelete(userId, week) {
      await db.storage.from('captures').remove([`${userId}/${week}.jpg`]);
      ok(await db.from('records').delete().eq('user_id', userId).eq('week_start', week));
    },
    adminAll: allRecords,
    async adminClear() { // 캡처를 먼저 지워야 중간에 실패해도 다시 눌러 마저 지울 수 있다
      const paths = (await allRecords()).map(r => r.image).filter(Boolean);
      for (let i = 0; i < paths.length; i += 100) ok(await db.storage.from('captures').remove(paths.slice(i, i + 100)));
      const { count, error } = await db.from('records').delete({ count: 'exact' }).gte('week_start', '1900-01-01');
      if (error) throw new Error(error.message);
      return count;
    },
    async adminReset(nickname, password) { ok(await db.rpc('admin_reset_password', { p_nickname: nickname, p_password: password })); },
    async captureUrl(path) { return ok(await db.storage.from('captures').createSignedUrl(path, 60)).signedUrl; },
  };
}

export const connect = async () => demo ? demoBackend() : supabaseBackend();
