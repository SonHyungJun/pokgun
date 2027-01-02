import { connect, demo } from './backend.js?v=24';
import { kst, weekStart, addDays, thursday, rank, parseCapture, mergeReads, readable, MAX_KM, MAX_M, doubts, nicknameOk, HEART_START, HEART_LIMIT, ITEMS, JERSEYS, STOPS, LAP, laps, nextStop } from './core.js?v=24';
import { recordsToExcel } from './excel.js?v=24';
import { start, stop, playing, setTrack } from './music.js?v=24';
import { createVillage, portrait } from './village.js?v=24';
import { globe, place } from './earth.js?v=24';
import { createGame } from './game.js?v=24';
import { readText } from './ocr.js?v=24';
import * as fx from './sound.js?v=24';
import { SPOTS } from './map.js?v=24';

const $ = id => document.getElementById(id);
const km = v => `${(Math.round(v * 100) / 100).toLocaleString('ko-KR')}km`;
const meters = v => `${v.toLocaleString('ko-KR')}m`;
const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
const span = w => `${md(w)}~${md(addDays(w, 6))}`;
let fade;
const toast = t => { // 열려 있는 창 위에 보이도록 그 안으로 옮긴다
  const box = $('toast'); ($('ask').open ? $('ask') : $('panel').open ? $('panel') : document.body).append(box);
  box.textContent = t; clearTimeout(fade); if (t) fade = setTimeout(() => { box.textContent = ''; }, 6000);
};
const tr = (cells, cls) => { const r = document.createElement('tr'); if (cls) r.className = cls; for (const c of cells) r.insertCell().textContent = c; return r; };
const empty = (cols, text) => { const r = tr([text]); r.cells[0].colSpan = cols; return r; };

let api, me = null, records = [], image = null, job = 0, capturedWeek = '';

const showMusic = on => { for (const b of document.querySelectorAll('.music')) { b.textContent = on ? '음악 끄기' : '음악 켜기'; b.setAttribute('aria-pressed', on); } };
// 음악은 켜짐이 기본값. 끄기를 누른 사람만 기억해 두었다가 다음에도 꺼 둔다
let wantMusic = true, settled = false; // settled: 어떤 곡을 틀지 정해졌는지
try { wantMusic = localStorage.getItem('pokgun-music') !== 'off'; } catch { /* 저장이 막힌 브라우저 */ }
const autoMusic = e => { if (e?.target?.closest?.('.music')) return; if (wantMusic && settled && !document.hidden && !playing()) start().catch(() => { wantMusic = false; showMusic(false); }); };
for (const type of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, autoMusic, true); // 첫 터치에서 소리가 나게
document.addEventListener('visibilitychange', () => document.hidden ? stop() : autoMusic()); // 다른 앱을 보는 동안은 멈춤
for (const b of document.querySelectorAll('.music')) b.onclick = () => {
  wantMusic = !wantMusic; showMusic(wantMusic);
  try { localStorage.setItem('pokgun-music', wantMusic ? 'on' : 'off'); } catch { /* 저장이 막힌 브라우저 */ }
  if (!wantMusic) return stop();
  settled = true; start().catch(() => { wantMusic = false; showMusic(false); toast('음악을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); });
};
showMusic(wantMusic);

const tab = name => {
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-pressed', b.dataset.tab === name);
  for (const s of document.querySelectorAll('.cols>section')) s.classList.toggle('on', s.id === name);
};
for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => tab(b.dataset.tab);
tab('ranking');

const run = fn => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message || '문제가 생겼습니다. 다시 시도해 주세요.'); } };

const fillKeys = () => {
  const month = $('kind').value === 'month', t = thursday(weekStart());
  let y = +t.slice(0, 4), m = +t.slice(5, 7);
  $('key').replaceChildren(...Array.from({ length: month ? 24 : 3 }, () => {
    const o = month ? new Option(`${y}년 ${m}월`, `${y}-${String(m).padStart(2, '0')}`) : new Option(`${y}년`, `${y}`);
    if (!month) y--; else if (--m === 0) { m = 12; y--; }
    return o;
  }));
};

const drawRank = async () => {
  const want = `${$('kind').value} ${$('key').value}`;
  const list = rank(await api.ranking($('kind').value, $('key').value));
  if (want !== `${$('kind').value} ${$('key').value}`) return;
  $('ranks').replaceChildren(...list.map(r => tr(
    [r.place, r.nickname, `${r.count}회`, km(r.km), meters(r.m), r.hearts, r.score.toLocaleString('ko-KR')], r.nickname === me.nickname ? 'me' : '')));
  for (const r of $('ranks').rows) badge(r.cells[1], r.cells[1].textContent);
  if (!list.length) $('ranks').append(empty(7, '아직 인증한 제왕이 없습니다.'));
};

// ── 관리자 숙소: 주간 기록 관리 ──
let people = [], editing = null; // editing: 입력하거나 고치는 중인 회원과 주
const num = r => `${km(r.km)}, ${meters(r.m)}`;
const button = (text, cls, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.onclick = act; return b; };
const stow = () => { editing = null; $('aform').hidden = true; $('aform').reset(); $('alist').after($('aform')); };
const edit = (p, li) => {
  const f = $('aform'), r = p.record; f.reset(); editing = { ...p, week: $('aweek').value };
  f.km.value = r ? r.km : ''; f.m.value = r ? r.m : ''; $('adel').hidden = !r; f.hidden = false; li.append(f); f.km.focus();
};
const drawPeople = () => {
  stow(); const word = $('afind').value.trim().toLowerCase(), list = people.filter(p => p.nickname.toLowerCase().includes(word));
  $('alist').replaceChildren(...list.map(p => {
    const li = document.createElement('li'), who = document.createElement('div'), name = document.createElement('b'), info = document.createElement('span'), r = p.record, line = document.createElement('div');
    line.className = 'line'; name.textContent = p.nickname; info.textContent = r ? num(r) : '기록 없음'; who.append(name, info);
    if (r) { const s = document.createElement('small'); s.textContent = p.doubts.length ? `확인 필요: ${p.doubts.join(', ')}` : r.byAdmin ? '관리자 입력' : '자동 인식'; s.className = p.doubts.length ? 'doubt' : r.byAdmin ? 'admin' : ''; who.append(s); }
    line.append(who);
    if (r?.image) {
      const view = button('캡처', 'ghost', run(async () => {
        const old = li.querySelector('.cap'); if (old) { old.remove(); view.setAttribute('aria-expanded', false); return; }
        view.disabled = true;
        try { const im = document.createElement('img'); im.className = 'cap'; im.alt = `${p.nickname}의 캡처`; im.src = await api.captureUrl(r.image); line.after(im); view.setAttribute('aria-expanded', true); } finally { view.disabled = false; }
      })); view.setAttribute('aria-expanded', false); line.append(view);
    }
    line.append(button(r ? '수정' : '입력', '', () => edit(p, li))); li.append(line); return li;
  }));
  if (!list.length) $('alist').textContent = '그런 아이디가 없습니다.';
};
const drawAdmin = async () => {
  const week = $('aweek').value, [all, list] = await Promise.all([api.adminMembers(), api.adminRecords(week)]);
  if (week !== $('aweek').value) return;
  const got = new Map(list.map(r => [r.userId, r])), order = p => p.doubts.length ? 0 : p.record ? 1 : 2;
  people = all.map(p => ({ ...p, record: got.get(p.userId), doubts: doubts(got.get(p.userId)) })).sort((a, b) => order(a) - order(b) || a.nickname.localeCompare(b.nickname, 'ko'));
  const n = people.filter(p => p.doubts.length).length;
  $('acount').textContent = `회원 ${people.length}명 중 ${list.length}명 기록 있음${n ? `, 확인 필요 ${n}명` : ''}`;
  drawPeople(); if ($('alog').open) await drawLog();
};
const ACTS = { add: '입력', edit: '수정', delete: '삭제', clear: '초기화' };
const drawLog = async () => {
  const list = await api.adminLog();
  $('logs').replaceChildren(...list.map(l => {
    const li = document.createElement('li'), t = document.createElement('small'), b = document.createElement('b'), i = document.createElement('span');
    t.textContent = `${new Date(l.at).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}, ${l.admin}`;
    b.textContent = l.week ? `${l.nickname} ${span(l.week)} ${ACTS[l.action]}` : '전체기록 초기화';
    i.textContent = `${[l.old && num(l.old), l.next && num(l.next)].filter(Boolean).join(' → ')}${l.week ? '. 사유: ' : ''}${l.reason}`;
    li.append(t, b, i); return li;
  }));
  if (!list.length) $('logs').textContent = '아직 이력이 없습니다.';
};
const changed = async text => { await loadMine(); await freshRiders(); await drawAdmin(); toast(text); };
const busy = async act => { const all = $('aform').querySelectorAll('button'); for (const b of all) b.disabled = true; try { await act(); } finally { for (const b of all) b.disabled = false; } };
$('aform').onsubmit = run(async e => {
  e.preventDefault(); if (!editing) return;
  const f = e.target, { userId, nickname, week, record } = editing, next = { km: Number(f.km.value), m: Number(f.m.value) }, why = f.why.value.trim();
  if (!why) throw new Error('사유를 적어 주세요.');
  if (!confirm(`${nickname}의 ${span(week)} 기록을 저장할까요?\n${record ? `이전: ${num(record)}\n` : ''}새 값: ${num(next)}\n저장하면 이 주의 기록은 회원이 바꿀 수 없습니다.`)) return;
  await busy(async () => { await api.adminSave(userId, week, next, why); await changed(`${nickname}의 기록을 저장했습니다.`); });
});
$('adel').onclick = run(async () => {
  if (!editing?.record) return;
  const { userId, nickname, week, record } = editing, why = $('aform').why.value.trim();
  if (!why) { $('aform').why.focus(); throw new Error('삭제하는 사유를 적어 주세요.'); }
  if (!confirm(`${nickname}의 ${span(week)} 기록(${num(record)})을 삭제할까요?\n받은 하트도 함께 지워지며 되돌릴 수 없습니다.`)) return;
  await busy(async () => { await api.adminDelete(userId, week, why, record.image); await changed(`${nickname}의 기록을 삭제했습니다.`); });
});
$('ano').onclick = stow;
$('afind').oninput = drawPeople;
$('alog').ontoggle = run(async () => { if ($('alog').open) await drawLog(); });

// ── 칭찬의 광장 ──
let order = []; // 하트를 누를 때 줄이 뒤바뀌지 않도록, 순서는 광장에 들어올 때만 정한다
const drawPlaza = async fresh => {
  const list = (await api.plaza()).sort((a, b) => b.hearts - a.hearts || a.nickname.localeCompare(b.nickname, 'ko'));
  if (fresh) order = list.map(p => p.userId);
  const at = p => { const i = order.indexOf(p.userId); return i < 0 ? order.length : i; };
  list.sort((a, b) => at(a) - at(b));
  const left = HEART_LIMIT - list.filter(p => p.liked).length;
  $('left').textContent = `이번 주에 줄 수 있는 하트: ${left}개`;
  $('people').replaceChildren(...list.map(p => {
    const li = document.createElement('li'), who = document.createElement('div'), name = document.createElement('b'), info = document.createElement('span'), b = document.createElement('button'), own = p.userId === me.id;
    name.textContent = own ? `${p.nickname} (나)` : p.nickname; info.textContent = `${km(p.km)}, ${meters(p.m)}`; who.append(name, info); badge(name, p.nickname); const face = document.createElement('canvas'); face.className = 'face'; portrait(face, lookOf(byName(p.nickname)), 'side', 52, 52);
    b.type = 'button'; b.className = 'heart'; b.textContent = `${p.liked ? '♥' : '♡'} ${p.hearts}`; b.setAttribute('aria-pressed', p.liked);
    b.setAttribute('aria-label', own ? `내가 받은 하트 ${p.hearts}개` : `${p.nickname}에게 하트 ${p.liked ? '취소' : '주기'}, 지금 ${p.hearts}개`);
    b.disabled = own || (!p.liked && left <= 0);
    b.onclick = run(async () => {
      for (const x of $('people').querySelectorAll('button')) x.disabled = true;
      try { await api.like(p.userId, !p.liked); stale = true; toast(''); } finally { await drawPlaza(); }
      [...$('people').children].find(x => x.dataset.id === p.userId)?.querySelector('button').focus();
    });
    li.dataset.id = p.userId; li.append(face, who, b); return li;
  }));
  if (!list.length) { const li = document.createElement('li'); li.textContent = '아직 이번 주에 인증한 회원이 없습니다. 첫 번째 주인공이 되어 보세요!'; $('people').append(li); }
};

// ── 레벨, 저지, 꾸미기, 지구종주 ──
let riders = [], trip = null, stale = false; // stale: 하트처럼 점수가 바뀌는 일이 있었는지
const byName = nickname => riders.find(r => r.nickname === nickname), byMe = () => riders.find(r => r.userId === me?.id);
const lookOf = r => r ? { ...r.look, level: r.level, jersey: r.jerseys[0] } : {};
const badge = (box, nickname) => {
  const r = byName(nickname); if (!r) return;
  const s = document.createElement('small'); s.className = 'lv'; s.textContent = `Lv.${r.level}`; box.append(s);
  for (const j of r.jerseys) { const i = document.createElement('i'); i.className = `jersey ${j}`; i.title = JERSEYS[j]; i.setAttribute('role', 'img'); i.setAttribute('aria-label', JERSEYS[j]); s.append(i); }
};
const drawStat = () => {
  const r = byMe(); $('stat').hidden = !r || !trip; if (!r || !trip) { village.setLook({}); return; }
  const into = Math.round((r.points - r.level * 100) * 10) / 10;
  $('level').children[0].textContent = `Lv.${r.level}`; $('level').querySelector('s').style.width = `${into}%`; $('level').children[2].textContent = `다음 레벨까지 ${Math.round((100 - into) * 10) / 10}점`;
  $('lap').textContent = `우리는 지구를 ${laps(trip.total)}바퀴 돌고 있습니다`;
  village.setLook(lookOf(r)); village.setTrip(trip.total, `${laps(trip.total)}바퀴`);
};
const winners = () => Object.keys(JERSEYS).map(j => [j, riders.filter(r => r.jerseys.includes(j))]).filter(([, l]) => l.length); // 지난주 챔피언. 동점이면 여러 명
const loadRiders = async () => { const id = me?.id, got = await Promise.all([api.riders(), api.journey()]); if (id !== me?.id) return; [riders, trip] = got; stale = false; drawStat(); village.setChampions(winners().map(([jersey, l]) => ({ jersey, look: lookOf(l[0]), name: l[0].nickname + (l.length > 1 ? ` 외 ${l.length - 1}명` : '') }))); };
const freshRiders = () => loadRiders().catch(() => {}); // 레벨을 못 불러와도 앱은 쓸 수 있다
const drawPodium = () => {
  const value = { yellow: v => `${v.toLocaleString('ko-KR')}점`, polka: meters, pink: v => `하트 ${v}개` };
  const cards = winners();
  $('podium').replaceChildren(...cards.map(([j, list]) => {
    const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption'), n = document.createElement('b'), i = document.createElement('span');
    portrait(c, { ...lookOf(list[0]), jersey: j }, 'up', 92, 92); // 여러 개를 받았어도 시상대에서는 그 저지를 입는다
    n.textContent = list.slice(0, 3).map(r => `${r.nickname} Lv.${r.level}`).join(', ') + (list.length > 3 ? ` 외 ${list.length - 3}명` : '');
    i.textContent = `${JERSEYS[j]}, ${value[j](list[0].last[j])}`; f.className = j; t.append(n, i); f.append(c, t); return f;
  }));
  for (const h of document.querySelectorAll('.champ')) h.hidden = !cards.length;
};
const drawSelf = () => {
  const r = byMe(); if (!r) { $('selftext').textContent = '레벨을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; $('closet').replaceChildren(); return; }
  portrait($('selfback'), lookOf(r), 'up', 130, 150); portrait($('selfside'), lookOf(r), 'side', 150, 150);
  $('selftext').textContent = `레벨 ${r.level}, 지금까지 모은 점수 ${r.points.toLocaleString('ko-KR')}점` + (r.jerseys.length ? `. 이번 주 ${r.jerseys.map(j => JERSEYS[j]).join(', ')}의 주인공입니다!` : '');
  const all = Object.values(ITEMS).flat(), goal = Math.min(...all.map(i => i[1]).filter(n => n > r.level)); // 다음에 열리는 레벨
  $('nextitem').textContent = goal < Infinity ? `레벨 ${goal}이 되면 ${all.filter(i => i[1] === goal).map(i => i[2]).join(', ')} 꾸미기가 열립니다. 앞으로 ${(Math.round((goal * 100 - r.points) * 10) / 10).toLocaleString('ko-KR')}점 남았습니다.` : '모든 꾸미기를 열었습니다. 대단합니다!';
  const names = { shirt: '저지', bike: '자전거', helmet: '헬멧', flag: '깃발', wheel: '바퀴', cape: '망토' };
  $('closet').replaceChildren(...Object.entries(ITEMS).map(([k, list]) => {
    const f = document.createElement('div'), h = document.createElement('h3'); h.textContent = names[k]; f.className = 'row'; f.setAttribute('role', 'group'); f.setAttribute('aria-label', names[k]);
    f.append(h, ...list.map(([v, need, name]) => {
      const b = document.createElement('button'), locked = r.level < need; b.type = 'button'; b.className = 'ghost'; b.disabled = locked; b.dataset.item = `${k}-${v}`;
      b.textContent = name; if (need) { const s = document.createElement('small'); s.textContent = locked ? `레벨 ${need}에 열림` : `레벨 ${need}`; b.append(s); } b.setAttribute('aria-pressed', r.look[k] === v);
      b.onclick = run(async () => { for (const x of $('closet').querySelectorAll('button')) x.disabled = true; try { await api.setLook({ ...r.look, [k]: v }); r.look = { ...r.look, [k]: v }; } finally { drawStat(); drawSelf(); } $('closet').querySelector(`[data-item="${k}-${v}"]`).focus(); });
      return b;
    }));
    if (k === 'shirt') { // 챔피언 저지가 고른 저지보다 먼저 보인다
      const p = document.createElement('p'); p.className = 'small'; p.id = 'shirthelp';
      p.textContent = (r.jerseys.length ? `이번 주는 ${JERSEYS[r.jerseys[0]]}를 입습니다. 고른 색은 챔피언 저지를 벗으면 보입니다. ` : '') + '노란 저지는 지난주 점수 1등, 물방울 저지는 획득고도 1등, 분홍 저지는 받은 하트 1등만 입습니다.'; f.append(p);
    }
    return f;
  }));
};
const drawEarth = () => {
  $('globe').hidden = !trip; if (!trip) { $('lapbig').textContent = '거리를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; return; }
  const n = nextStop(trip.total), round = v => `${Math.floor(v).toLocaleString('ko-KR')}km`, k = Math.min(devicePixelRatio || 1, 2), c = $('globe').getContext('2d');
  $('lapbig').textContent = `우리는 지구를 ${laps(trip.total)}바퀴 돌고 있습니다`;
  $('globe').width = $('globe').height = 340 * k; c.scale(k, k); globe(c, 170, 170, 162, { ...place(trip.total), km: trip.total });
  $('etotal').textContent = round(trip.total); $('enext').textContent = `${n.name} ${Math.ceil(n.left).toLocaleString('ko-KR')}km`; $('eweek').textContent = km(trip.week); $('emine').textContent = km(trip.mine);
  $('stops').replaceChildren(...STOPS.map(s => { const li = document.createElement('li'), done = s.at <= trip.total % LAP; li.textContent = s.name; li.className = done ? 'done' : ''; if (done) li.setAttribute('aria-label', `${s.name}, 지나온 도시`); return li; }));
};
// 레벨이 오르거나 지구를 한 바퀴 돌면 축하한다. 어디까지 축하했는지는 이 기기에 적어 둔다
const cheer = () => {
  const r = byMe(); if (!r || !trip || !ready || $('panel').open || $('cheer').open) return;
  const key = `pokgun-seen-${me.id}`, now = { level: r.level, lap: Math.floor(trip.total / LAP) }; let old;
  try { old = JSON.parse(localStorage.getItem(key)); localStorage.setItem(key, JSON.stringify(now)); } catch { return; }
  if (!old || (now.level <= old.level && now.lap <= old.lap)) return;
  const got = Object.values(ITEMS).flat().filter(([, need]) => need > old.level && need <= now.level).map(i => i[2]), text = [];
  if (now.level > old.level) text.push(got.length ? `이제 내 라이더를 새롭게 꾸밀 수 있습니다. 새로 고를 수 있는 것: ${got.join(', ')}` : '꾸준함이 쌓이고 있습니다. 계속 달려 봅시다!');
  if (now.lap > old.lap) text.unshift(`우리가 함께 지구 ${now.lap}바퀴를 완주했습니다!`);
  $('cheert').textContent = now.level > old.level ? `레벨 업! Lv.${now.level}` : '지구 한 바퀴 완주!'; $('cheerp').textContent = text.join(' ');
  portrait($('cheerpic'), lookOf(r), 'up', 150, 160); $('cheergo').hidden = !got.length; $('cheer').showModal();
};
$('cheerok').onclick = () => $('cheer').close();
$('cheergo').onclick = () => { $('cheer').close(); open('me'); };

// ── 마을과 건물 ──
const village = createVillage($('map'), { onArrive: id => open(id, true), onMove: () => { $('hint').hidden = true; } });
const drawMine = () => {
  const now = records.find(r => r.week === weekStart());
  for (const p of document.querySelectorAll('.mine')) p.textContent = now?.byAdmin ? `이번 주 기록은 관리자 확인 완료: ${num(now)}. 바꿔야 하면 관리자에게 말해 주세요.` : now ? `이번 주 인증 완료: ${num(now)}. 다시 올리면 새 기록으로 바뀝니다.` : '이번 주는 아직 인증하지 않았습니다.';
  $('file').parentElement.hidden = !!now?.byAdmin; if (now?.byAdmin) { close(); gate(false); } // 관리자가 확인한 주는 다시 올릴 수 없다
  for (const p of document.querySelectorAll('.before')) p.hidden = weekStart() >= HEART_START;
};
const gate = on => { $('gate').hidden = !on; $('home').hidden = on; };
// 자전거로 도착하면 인증센터는 먼저 묻고, 바로가기로 열면 곧바로 업로드 화면을 보여준다
const open = run(async (id, rode) => {
  if (!me || $('panel').open || (id === 'admin' && !me.isAdmin)) return;
  village.stop(); toast('');
  $('ptitle').textContent = id === 'me' ? '내 라이더 꾸미기' : SPOTS.find(b => b.id === id).name;
  for (const s of document.querySelectorAll('[data-panel]')) s.hidden = s.dataset.panel !== id;
  if (id === 'cert') { gate(rode); drawMine(); }
  $('gboard').hidden = id !== 'game';
  $('panel').showModal(); $('panel').scrollTop = 0;
  if (id === 'cert' && !$('gate').hidden) $('gateyes').focus();
  if (id === 'cert') { await loadMine().catch(() => {}); if ($('panel').open) drawMine(); } // 그 사이 관리자가 입력했을 수 있다
  if (id === 'plaza') { $('left').textContent = '불러오는 중입니다.'; $('people').replaceChildren(); drawPodium(); await drawPlaza(true); }
  if (id === 'me') drawSelf();
  if (id === 'earth') drawEarth();
  if (id === 'game') { fx.load(); board(false); cover(); game.ready(); }
  if (id === 'rank') { fillKeys(); await loadMine(); await drawRank(); }
  if (id === 'photo') { shot = 0; drawShot(); }
  if (id === 'admin') { $('afind').value = ''; $('alog').open = false; drawMedia(); await drawAdmin(); }
});
const shut = () => $('panel').close();
$('panel').onclose = () => { game.stop(); close(); toast($('toast').textContent); if (me) { village.start(); (stale ? freshRiders() : Promise.resolve()).then(cheer); } };
$('leave').onclick = $('gateno').onclick = shut;
$('gateyes').onclick = () => gate(false);
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => open(b.dataset.open);

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
addEventListener('keydown', e => { if (KEYS[e.key] && !$('village').hidden && !$('panel').open && !e.target.closest('input,select')) { e.preventDefault(); village.press(KEYS[e.key], true); } });
addEventListener('keyup', e => { if (KEYS[e.key]) village.press(KEYS[e.key], false); });
addEventListener('blur', () => Object.values(KEYS).forEach(d => village.press(d, false)));

// ── 안전거리 유지 게임. 최고 기록은 이 기기에만 저장한다 ──
const BEST = 'pokgun-ride-best';
const best = v => { try { if (v != null) localStorage.setItem(BEST, v); return +localStorage.getItem(BEST) || 0; } catch { return 0; } };
const cover = r => {
  const top = best(), record = r && r.points > top; if (record) best(r.points);
  $('gcover').hidden = false; $('gtitle').textContent = !r ? '안전거리 유지 게임' : r.over === 'crash' ? '사고가 났어요' : '야!! 천천히 가!';
  $('gtext').textContent = r ? r.why : '앞 라이더와 최소 1m를 지키며 따라가세요. 앞 라이더의 말을 잘 듣고, 위험해 보이면 미리 더 벌리세요. 도로의 초록색 안에 내 앞바퀴를 두면 됩니다.';
  $('gscore').textContent = r ? `${r.points.toLocaleString('ko-KR')}점, ${Math.floor(r.seconds)}초 버팀. ${record ? '새 최고 기록입니다!' : `내 최고 기록 ${top.toLocaleString('ko-KR')}점`}` : top ? `내 최고 기록 ${top.toLocaleString('ko-KR')}점` : '';
  $('gstart').textContent = r ? '다시 하기' : '시작'; $('gplace').textContent = '';
};
// 월간랭킹: 이번 달 최고 점수만 겨룬다. 매월 1일 0시(한국 시간)에 새로 시작
const board = on => { $('monthly').hidden = !on; $('gplay').hidden = on; $('gboard').textContent = on ? '게임으로' : '월간랭킹'; };
const ended = async r => {
  cover(r); const who = me?.id, text = $('gscore').textContent;
  try { await api.saveGame(r.points, r.seconds); const mine = (await api.gameRanking()).find(g => g.mine); if (who === me?.id && text === $('gscore').textContent && mine) $('gplace').textContent = `월간랭킹 ${mine.place}위`; }
  catch { if (text === $('gscore').textContent) $('gplace').textContent = '월간랭킹에 올리지 못했습니다.'; } // 랭킹에 못 올려도 게임은 할 수 있다
};
const drawMonthly = async () => {
  const month = +kst().toISOString().slice(5, 7); board(true); $('panel').scrollTop = 0;
  $('mtitle').textContent = `${month}월 월간랭킹`; $('mnote').textContent = `이번 달에 낸 가장 높은 점수로 겨룹니다. ${month % 12 + 1}월 1일이 되면 모두 0점에서 새로 시작합니다.`; $('mstate').textContent = '불러오는 중입니다.'; $('mlist').replaceChildren();
  let list; try { list = await api.gameRanking(); } catch { $('mstate').textContent = '월간랭킹을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.'; return; }
  $('mstate').textContent = list.length ? '' : '아직 이번 달 점수가 없습니다. 첫 번째 주인공이 되어 보세요!';
  $('mlist').replaceChildren(...list.map(g => {
    const li = document.createElement('li'), n = document.createElement('b'), face = document.createElement('canvas'), who = document.createElement('span'), p = document.createElement('strong');
    n.textContent = g.place; if (g.place < 4) n.className = `top${g.place}`; n.setAttribute('aria-label', `${g.place}위`); portrait(face, lookOf(byName(g.nickname)), 'side', 44, 44); who.textContent = g.mine ? `${g.nickname} (나)` : g.nickname; p.textContent = `${g.points.toLocaleString('ko-KR')}점`;
    if (g.mine) li.className = 'me'; li.append(n, face, who, p); return li;
  }));
};
$('gboard').onclick = run(async () => {
  if (!$('monthly').hidden) return board(false);
  if ($('gcover').hidden) { game.stop(); cover(); game.ready(); } // 달리는 중에 누르면 그 판은 그만둔다
  await drawMonthly();
});
$('mback').onclick = () => { board(false); $('gboard').focus(); };
const game = createGame({ canvas: $('ride'), now: $('glead'), gapText: $('ggap'), time: $('gtime'), say: $('gsay'), warn: $('gwarn'), gas: $('ggas'), brake: $('gbrake'), look: () => lookOf(byMe()), sound: fx.play, hush: fx.hush, onEnd: ended });
$('gstart').onclick = () => { $('gcover').hidden = true; $('gstart').blur(); fx.unlock(); game.start(); };
const showFx = () => { $('gsound').textContent = fx.effects() ? '효과음 끄기' : '효과음 켜기'; $('gsound').setAttribute('aria-pressed', fx.effects()); };
$('gsound').onclick = () => { fx.effects(!fx.effects()); fx.unlock(); showFx(); $('gsound').blur(); }; showFx();

// ── 음악과 라이딩 사진 ──
let media = [], shot = 0;
const photos = () => media.filter(m => m.kind === 'photo');
const picture = url => new Promise(done => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = url; });
const useMedia = async () => {
  setTrack(media.find(m => m.active)?.url || null); settle();
  const mine = media, list = photos().slice(0, 10); // 전광판에는 최근 10장
  const loaded = (await Promise.all(list.map(p => picture(p.url)))).filter(Boolean);
  if (mine !== media) return;
  village.setPhotos(loaded);
};
const settle = () => { settled = true; autoMusic(); };
const loadMedia = async () => { media = await api.media(); await useMedia(); };
const drawShot = () => {
  const list = photos(), p = list[shot];
  $('shot').hidden = !p; $('turn').hidden = list.length < 2;
  $('caption').textContent = p ? p.title : '아직 올라온 사진이 없습니다. 멋진 라이딩 사진은 관리자에게 보내 주세요.';
  if (p) { $('shot').src = p.url; $('shot').alt = p.title || '회원이 찍은 라이딩 사진'; $('count').textContent = `${shot + 1} / ${list.length}`; }
};
const flip = n => { shot = (shot + n + photos().length) % photos().length; drawShot(); };
$('prev').onclick = () => flip(-1); $('next').onclick = () => flip(1);
const drawMedia = () => {
  const button = (text, cls, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.onclick = run(async () => { b.disabled = true; try { await act(); } finally { b.disabled = false; } }); return b; };
  const item = (name, ...rest) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = name; li.append(...rest.filter(x => x.tagName === 'IMG'), s, ...rest.filter(x => x.tagName !== 'IMG')); return li; };
  const drop = m => button('삭제', 'ghost', async () => { if (!confirm(`'${m.title || '사진'}'을(를) 삭제할까요?`)) return; await api.dropMedia(m); await loadMedia(); drawMedia(); });
  const basic = () => button('기본 음악으로', 'ghost', async () => { if (!confirm('올린 음악을 지우고 기본 음악으로 돌아갈까요?')) return; await clearMedia('music'); await loadMedia(); drawMedia(); toast('기본 음악으로 바꿨습니다.'); });
  const song = media.find(m => m.active);
  $('songs').replaceChildren(song ? item(`지금 나오는 곡: ${song.title}`, basic()) : item('지금 나오는 곡: Bright Christmas (기본 음악)'));
  $('photos').replaceChildren(...photos().map(p => { const im = document.createElement('img'); im.src = p.url; im.alt = ''; im.loading = 'lazy'; return item(p.title || '설명 없음', im, drop(p)); }));
};
// 새 파일이 잘 올라간 뒤에만 예전 것을 지운다. 중간에 실패하면 예전 것이 그대로 남는다
const clearMedia = async (kind, keep = []) => { for (const m of (await api.media()).filter(m => m.kind === kind && !keep.includes(m.id))) await api.dropMedia(m); };
const fresh = async (kind, old) => (await api.media()).filter(m => m.kind === kind && !old.includes(m.id)).map(m => m.id);
const uploading = (input, work) => run(async () => {
  const files = [...input.files]; input.value = ''; if (!files.length) return;
  input.disabled = true; try { await work(files); } finally { input.disabled = false; await loadMedia(); drawMedia(); }
});
$('songfile').onchange = uploading($('songfile'), async ([f]) => {
  const ext = f.name.toLowerCase().match(/[.](mp3|m4a)$/)?.[1];
  if (!ext) throw new Error('MP3나 M4A 파일만 올릴 수 있습니다.');
  if (f.size > 15 * 1024 * 1024) throw new Error('파일이 15MB보다 큽니다. 더 작은 파일을 올려 주세요.');
  toast('음악을 올리는 중입니다.');
  const old = (await api.media()).map(m => m.id);
  await api.addMedia('music', f, f.name.slice(0, -4).slice(0, 60) || '새 음악', ext);
  const [id] = await fresh('music', old); if (!id) throw new Error('음악을 확인하지 못했습니다. 예전 음악은 그대로 두었습니다.');
  await api.setMusic(id); await clearMedia('music', [id]); toast('새 음악으로 바꿨습니다. 이제 모든 회원에게 나옵니다.');
});
$('photofile').onchange = uploading($('photofile'), async files => {
  if (files.length > 10) throw new Error('사진은 한 번에 10장까지 올릴 수 있습니다.');
  const title = $('phototitle').value.trim(), old = (await api.media()).map(m => m.id); let n = 0;
  for (const f of files) {
    toast(`사진을 올리는 중입니다. (${n + 1}/${files.length})`);
    let small; try { small = await shrink(f, 1600, 400000); } catch { throw new Error(`'${f.name}'은 열 수 없는 사진입니다. JPG나 PNG로 올려 주세요. (${n}장은 올렸습니다)`); }
    await api.addMedia('photo', small, title, 'jpg'); n++;
  }
  const keep = await fresh('photo', old); if (keep.length < n) throw new Error('사진을 확인하지 못했습니다. 예전 사진은 그대로 두었습니다.');
  await clearMedia('photo', keep); $('phototitle').value = ''; toast(`새 사진 ${n}장으로 바꿨습니다.`);
});

const loadMine = async () => {
  records = await api.myRecords();
  $('tkm').textContent = km(records.reduce((s, r) => s + r.km, 0));
  $('tm').textContent = meters(records.reduce((s, r) => s + r.m, 0));
  $('rows').replaceChildren(...records.map(r => tr([new Date(r.uploadedAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }), span(r.week) + (r.byAdmin ? ' (관리자 확인)' : ''), km(r.km), meters(r.m)])));
  if (!records.length) $('rows').append(empty(4, '첫 캡처를 올려 보세요.'));
};
const refresh = async () => {
  me = await api.me();
  if (me) { await loadMine(); $('hello').textContent = `${me.nickname} 님`; village.setAdmin(me.isAdmin); document.querySelector('[data-open=admin]').hidden = !me.isAdmin; }
  if (me) await freshRiders();
  show(); if (ready) cheer();
  if (me) loadMedia().catch(() => {}).finally(settle); else settle(); // 음악과 사진은 없어도 앱은 쓸 수 있다
};
let ready = false; // 시작 화면이 끝났는지
const show = () => {
  if (!ready) return;
  $('login').hidden = !!me; $('village').hidden = !me; document.body.classList.toggle('play', !!me);
  if (me && !$('panel').open) village.start(); else village.stop();
};

$('auth').onsubmit = run(async e => {
  e.preventDefault();
  const f = e.target, up = e.submitter?.value === 'up';
  const nickname = f.nickname.value.trim();
  if (!nicknameOk(nickname)) throw new Error('세싸 아이디는 한글, 영문, 숫자, 밑줄(_)로 2~10자만 쓸 수 있습니다.');
  if (up && !f.invite.value.trim()) throw new Error('가입하려면 초대코드를 입력하세요.');
  await api[up ? 'signUp' : 'signIn'](nickname, f.password.value, f.invite.value.trim());
  f.reset(); toast(''); await refresh();
});
$('logout').onclick = run(async () => { await api.signOut(); toast(''); media = []; useMedia(); village.home(); $('hint').hidden = false; await refresh(); });

// 긴 변 1280px JPEG로 줄여 100KB 안팎으로 압축
const shrink = async (file, side = 1280, most = 120000) => {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let blob;
  for (const q of [0.8, 0.65, 0.5, 0.38]) {
    blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    if (blob.size <= most) break;
  }
  return blob;
};

let found = null, unsure = false, picked = null; // found: 캡처에서 읽은 값. 회원은 고칠 수 없다
const close = () => { job++; $('confirm').hidden = true; $('confirm').reset(); $('file').value = ''; image = found = picked = null; };
$('cancel').onclick = close;
// 지금 단계에서 쓸 단추만 보여 준다. ok: 읽음, retry: 인식 프로그램을 못 받음, 없으면 등록할 수 없음
const step = (mode, text) => {
  for (const id of ['read', 'sure', 'submit', 'differ']) $(id).hidden = mode !== 'ok';
  $('retry').hidden = mode !== 'retry'; $('status').textContent = text; $('submit').disabled = false;
  $('rkm').textContent = found ? km(found.km) : ''; $('rm').textContent = found ? meters(found.m) : '';
};
const askAdmin = why => { found = null; step('', `${why} 관리자에게 세싸 아이디와 이 캡처를 보내 주세요. 확인한 뒤 대신 입력해 드립니다.`); };

const readCapture = async () => {
  const id = ++job, wait = '인식 프로그램을 준비하는 중입니다. 처음 한 번은 약 6MB를 내려받아 시간이 걸릴 수 있어요.'; found = null; step('', wait);
  const tell = p => { if (id === job) $('status').textContent = p === null ? wait : `숫자를 읽는 중입니다. ${Math.round(p * 100)}%`; };
  const merge = texts => mergeReads(texts.map(t => parseCapture(t, capturedWeek)));
  let texts; try { texts = await readText(picked, tell, t => merge(t).agreed); } catch (e) {
    if (id === job) step('retry', `${e.reading ? '사진을 읽다가 문제가 생겼습니다. 다시 시도해 주세요.' : "인식 프로그램을 내려받지 못했습니다. 다시 시도하거나, 카카오톡 메뉴에서 '다른 브라우저로 열기'를 눌러 주세요."} 계속 안 되면 이 화면을 관리자에게 보내 주세요. (${e.message})`);
    return;
  }
  if (id !== job) return;
  const r = merge(texts);
  if (r.period === 'other') return step('', '이번 주 캡처가 아닌 것으로 보여 등록할 수 없습니다. 이번 주 화면을 다시 올려 주세요.');
  if (r.km > MAX_KM || r.m > MAX_M) return askAdmin(`읽은 값은 거리 ${km(r.km ?? 0)}, 고도 ${meters(r.m ?? 0)}입니다. 일주일에 거리는 ${km(MAX_KM)}, 획득고도는 ${meters(MAX_M)}까지만 등록할 수 있습니다. 숫자를 잘못 읽었다면`);
  if (!readable(r)) return askAdmin(`캡처에서 거리와 고도를 모두 읽지 못했습니다(거리 ${r.km ?? '없음'}, 고도 ${r.m ?? '없음'}). 'This week' 칸의 숫자가 모두 보이게 다시 캡처해 올려 보세요. 그래도 안 되면`);
  found = { km: r.km, m: Math.round(r.m) }; unsure = r.period !== 'current' || !r.agreed;
  step('ok', '캡처와 숫자가 같은지 꼭 확인해 주세요.');
};
$('file').onchange = run(async () => {
  const file = $('file').files[0];
  if (!file || !me) return;
  toast(''); $('confirm').reset(); picked = null; job++; found = null; step('', '사진을 여는 중입니다.'); // 앞서 읽은 숫자가 새 사진과 섞이지 않게
  try { image = await shrink(file); picked = await createImageBitmap(file); } catch { close(); throw new Error('이 사진은 열 수 없습니다. 스크린샷(PNG/JPG)을 올려 주세요.'); }
  capturedWeek = weekStart();
  URL.revokeObjectURL($('preview').src); $('preview').src = URL.createObjectURL(image);
  $('week').textContent = `대상 주간: ${span(capturedWeek)}`; $('confirm').hidden = false;
  await readCapture();
});
$('retry').onclick = run(readCapture);
$('differ').onclick = () => askAdmin('숫자가 다르면 등록하지 않습니다.');

$('confirm').onsubmit = run(async e => {
  e.preventDefault();
  if ($('submit').disabled || !found) return;
  const next = { ...found, image, unsure };
  if (capturedWeek !== weekStart()) { close(); throw new Error('주가 바뀌었습니다. 이번 주 캡처를 다시 올려 주세요.'); }
  $('submit').disabled = true;
  try {
    const old = (await api.myRecords()).find(r => r.week === capturedWeek);
    if (old && !old.byAdmin && !confirm(`이번 주 기록을 덮어씁니다.\n기존: ${num(old)}\n새 값: ${num(next)}`)) return;
    await api.saveRecord(next);
    await loadMine(); await freshRiders(); shut(); toast('인증 완료! 칭찬의 광장에 들러 동료를 응원해 보세요.');
  } finally { $('submit').disabled = false; }
});

$('kind').onchange = run(async () => { fillKeys(); await drawRank(); });
$('key').onchange = run(drawRank);
$('aweek').onchange = run(drawAdmin);
$('reset').onsubmit = run(async e => {
  e.preventDefault();
  await api.adminReset(e.target.nickname.value.trim(), e.target.password.value);
  e.target.reset(); toast('비밀번호를 바꿨습니다.');
});

$('excel').onclick = run(async () => {
  $('excel').disabled = true;
  try {
    const [list, hearts] = await Promise.all([api.adminAll(), api.adminHearts()]);
    if (!list.length) { toast('아직 내려받을 기록이 없습니다.'); return; }
    const a = document.createElement('a'), url = URL.createObjectURL(recordsToExcel(list, hearts));
    a.href = url; a.download = `마일리지의제왕_기록_${kst().toISOString().slice(0, 10)}.xlsx`;
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(`기록 ${list.length}개를 엑셀로 내려받았습니다.`);
  } finally { $('excel').disabled = false; }
});
$('clear').onclick = () => $('ask').showModal();
$('no').onclick = () => $('ask').close();
$('yes').onclick = run(async () => {
  $('yes').disabled = $('no').disabled = true;
  try {
    const n = await api.adminClear();
    await loadMine(); await freshRiders(); await drawAdmin(); $('ask').close(); toast(`전체 기록을 초기화했습니다. (${n}개 삭제)`);
  } finally { $('yes').disabled = $('no').disabled = false; $('ask').close(); }
});
$('ask').oncancel = e => { if ($('yes').disabled) e.preventDefault(); }; // 지우는 중에는 닫지 않음

for (const p of document.querySelectorAll('.demo')) p.hidden = !demo;
fillKeys();
$('aweek').replaceChildren(...Array.from({ length: 8 }, (_, i) => { const w = addDays(weekStart(), -7 * i); return new Option(span(w), w); }));

// 포스터가 뜬 뒤 3초 보여주고(늦게 떠도 6초까지만) 로그인 화면이나 마을로 넘어간다. 누르면 바로 넘어간다
const wait = new Promise(done => {
  const hold = () => setTimeout(done, 3000);
  $('splash').firstElementChild.decode().then(hold, hold);
  setTimeout(done, 6000); $('splash').onclick = done;
});
const boot = run(async () => { api = await connect(); await refresh(); })();
Promise.all([wait, boot]).then(() => { ready = true; show(); cheer(); $('splash').classList.add('gone'); setTimeout(() => $('splash').remove(), 700); });
