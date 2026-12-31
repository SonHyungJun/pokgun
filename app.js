import { connect, demo } from './backend.js?v=5';
import { kst, weekStart, addDays, thursday, rank, parseCapture, nicknameOk, HEART_START, HEART_LIMIT } from './core.js?v=5';
import { recordsToExcel } from './excel.js?v=5';
import { start, stop, playing, setTrack } from './music.js?v=6';
import { createVillage } from './village.js?v=5';
import { BUILDINGS, BOARD } from './map.js?v=5';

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
  if (!list.length) $('ranks').append(empty(7, '아직 인증한 제왕이 없습니다.'));
};

const drawAdmin = async () => {
  const week = $('aweek').value;
  const list = await api.adminRecords(week);
  if (week !== $('aweek').value) return;
  $('alist').replaceChildren(...list.map(r => {
    const li = document.createElement('li');
    li.append(`${r.nickname}: ${km(r.km)}, ${meters(r.m)} `);
    if (r.image) {
      const view = document.createElement('button'); view.type = 'button'; view.className = 'ghost'; view.textContent = '캡처';
      view.onclick = run(async () => { const url = await api.captureUrl(r.image); const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '열기'; view.replaceWith(a); });
      li.append(view, ' ');
    }
    const del = document.createElement('button'); del.type = 'button'; del.textContent = '삭제';
    del.onclick = run(async () => { if (!confirm(`${r.nickname}의 ${span(week)} 기록을 삭제할까요?`)) return; await api.adminDelete(r.userId, week); await loadMine(); await drawAdmin(); });
    li.append(del); return li;
  }));
  if (!list.length) $('alist').textContent = '이 주의 기록이 없습니다.';
};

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
    name.textContent = own ? `${p.nickname} (나)` : p.nickname; info.textContent = `${km(p.km)}, ${meters(p.m)}`; who.append(name, info);
    b.type = 'button'; b.className = 'heart'; b.textContent = `${p.liked ? '♥' : '♡'} ${p.hearts}`; b.setAttribute('aria-pressed', p.liked);
    b.setAttribute('aria-label', own ? `내가 받은 하트 ${p.hearts}개` : `${p.nickname}에게 하트 ${p.liked ? '취소' : '주기'}, 지금 ${p.hearts}개`);
    b.disabled = own || (!p.liked && left <= 0);
    b.onclick = run(async () => {
      for (const x of $('people').querySelectorAll('button')) x.disabled = true;
      try { await api.like(p.userId, !p.liked); toast(''); } finally { await drawPlaza(); }
      [...$('people').children].find(x => x.dataset.id === p.userId)?.querySelector('button').focus();
    });
    li.dataset.id = p.userId; li.append(who, b); return li;
  }));
  if (!list.length) { const li = document.createElement('li'); li.textContent = '아직 이번 주에 인증한 회원이 없습니다. 첫 번째 주인공이 되어 보세요!'; $('people').append(li); }
};

// ── 마을과 건물 ──
const village = createVillage($('map'), { onArrive: id => open(id, true), onMove: () => { $('hint').hidden = true; } });
const drawMine = () => {
  const now = records.find(r => r.week === weekStart());
  for (const p of document.querySelectorAll('.mine')) p.textContent = now ? `이번 주 인증 완료: ${km(now.km)}, ${meters(now.m)}. 다시 올리면 새 기록으로 바뀝니다.` : '이번 주는 아직 인증하지 않았습니다.';
  for (const p of document.querySelectorAll('.before')) p.hidden = weekStart() >= HEART_START;
};
const gate = on => { $('gate').hidden = !on; $('home').hidden = on; };
// 자전거로 도착하면 인증센터는 먼저 묻고, 바로가기로 열면 곧바로 업로드 화면을 보여준다
const open = run(async (id, rode) => {
  if (!me || $('panel').open || (id === 'admin' && !me.isAdmin)) return;
  village.stop(); toast('');
  $('ptitle').textContent = [...BUILDINGS, BOARD].find(b => b.id === id).name;
  for (const s of document.querySelectorAll('[data-panel]')) s.hidden = s.dataset.panel !== id;
  if (id === 'cert') { drawMine(); gate(rode); }
  $('panel').showModal(); $('panel').scrollTop = 0;
  if (id === 'cert' && rode) $('gateyes').focus();
  if (id === 'plaza') { $('left').textContent = '불러오는 중입니다.'; $('people').replaceChildren(); await drawPlaza(true); }
  if (id === 'rank') { fillKeys(); await loadMine(); await drawRank(); }
  if (id === 'photo') { shot = 0; drawShot(); }
  if (id === 'admin') { drawMedia(); await drawAdmin(); }
});
const shut = () => $('panel').close();
$('panel').onclose = () => { close(); toast($('toast').textContent); if (me) village.start(); };
$('leave').onclick = $('gateno').onclick = shut;
$('gateyes').onclick = () => gate(false);
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => open(b.dataset.open);

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
addEventListener('keydown', e => { if (KEYS[e.key] && !$('village').hidden && !$('panel').open && !e.target.closest('input,select')) { e.preventDefault(); village.press(KEYS[e.key], true); } });
addEventListener('keyup', e => { if (KEYS[e.key]) village.press(KEYS[e.key], false); });
addEventListener('blur', () => Object.values(KEYS).forEach(d => village.press(d, false)));
for (const b of document.querySelectorAll('[data-dir]')) {
  b.onpointerdown = e => { b.setPointerCapture(e.pointerId); village.press(b.dataset.dir, true); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => village.press(b.dataset.dir, false);
  b.oncontextmenu = e => e.preventDefault();
}

// ── 음악과 라이딩 사진 ──
let media = [], shot = 0, turn;
const photos = () => media.filter(m => m.kind === 'photo');
const picture = url => new Promise(done => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = url; });
const useMedia = async () => {
  setTrack(media.find(m => m.active)?.url || null); settle();
  const mine = media, list = photos().slice(0, 10); // 전광판에는 최근 10장
  const loaded = (await Promise.all(list.map(p => picture(p.url)))).filter(Boolean);
  if (mine !== media) return;
  village.setPhotos(loaded);
  let i = 0; const img = $('thumb').querySelector('img'), step = () => { img.src = loaded[i++ % loaded.length].src; };
  clearInterval(turn); $('thumb').hidden = !loaded.length;
  if (loaded.length) { step(); if (loaded.length > 1 && !matchMedia('(prefers-reduced-motion:reduce)').matches) turn = setInterval(step, 5000); }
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
$('prev').onclick = () => flip(-1); $('next').onclick = () => flip(1); $('thumb').onclick = () => open('photo');
const drawMedia = () => {
  const button = (text, cls, act) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.onclick = run(async () => { b.disabled = true; try { await act(); } finally { b.disabled = false; } }); return b; };
  const item = (name, ...rest) => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = name; li.append(...rest.filter(x => x.tagName === 'IMG'), s, ...rest.filter(x => x.tagName !== 'IMG')); return li; };
  const drop = m => button('삭제', 'ghost', async () => { if (!confirm(`'${m.title || '사진'}'을(를) 삭제할까요?`)) return; await api.dropMedia(m); await loadMedia(); drawMedia(); });
  const pick = (id, on) => { const b = button(on ? '나오는 중' : '이 곡으로', on ? '' : 'ghost', async () => { await api.setMusic(id); await loadMedia(); drawMedia(); toast('배경음악을 바꿨습니다.'); }); b.disabled = on; return b; };
  const songs = media.filter(m => m.kind === 'music');
  $('songs').replaceChildren(item('시티 라이딩 (기본)', pick(null, !songs.some(m => m.active))), ...songs.map(m => item(m.title, pick(m.id, m.active), drop(m))));
  $('photos').replaceChildren(...photos().map(p => { const im = document.createElement('img'); im.src = p.url; im.alt = ''; im.loading = 'lazy'; return item(p.title || '설명 없음', im, drop(p)); }));
};
const uploading = (input, work) => run(async () => {
  const files = [...input.files]; input.value = ''; if (!files.length) return;
  input.disabled = true; try { await work(files); } finally { input.disabled = false; await loadMedia(); drawMedia(); }
});
$('songfile').onchange = uploading($('songfile'), async ([f]) => {
  const ext = f.name.toLowerCase().match(/[.](mp3|m4a)$/)?.[1];
  if (!ext) throw new Error('MP3나 M4A 파일만 올릴 수 있습니다.');
  if (f.size > 15 * 1024 * 1024) throw new Error('파일이 15MB보다 큽니다. 더 작은 파일을 올려 주세요.');
  toast('음악을 올리는 중입니다.');
  await api.addMedia('music', f, f.name.slice(0, -4).slice(0, 60) || '새 음악', ext);
  toast("음악을 올렸습니다. '이 곡으로'를 누르면 앱에 나옵니다.");
});
$('photofile').onchange = uploading($('photofile'), async files => {
  const title = $('phototitle').value.trim(); let n = 0;
  for (const f of files) {
    toast(`사진을 올리는 중입니다. (${n + 1}/${files.length})`);
    let small; try { small = await shrink(f, 1600, 400000); } catch { throw new Error(`'${f.name}'은 열 수 없는 사진입니다. JPG나 PNG로 올려 주세요. (${n}장은 올렸습니다)`); }
    await api.addMedia('photo', small, title, 'jpg'); n++;
  }
  $('phototitle').value = ''; toast(`사진 ${n}장을 올렸습니다.`);
});

const loadMine = async () => {
  records = await api.myRecords();
  $('tkm').textContent = km(records.reduce((s, r) => s + r.km, 0));
  $('tm').textContent = meters(records.reduce((s, r) => s + r.m, 0));
  $('rows').replaceChildren(...records.map(r => tr([new Date(r.uploadedAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }), span(r.week), km(r.km), meters(r.m)])));
  if (!records.length) $('rows').append(empty(4, '첫 캡처를 올려 보세요.'));
};
const refresh = async () => {
  me = await api.me();
  if (me) { await loadMine(); $('hello').textContent = `${me.nickname} 님`; village.setAdmin(me.isAdmin); document.querySelector('[data-open=admin]').hidden = !me.isAdmin; }
  show();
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
  if (!nicknameOk(nickname)) throw new Error('아이디는 한글·영문·숫자 2~10자입니다.');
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

const ocr = async file => {
  if (!window.Tesseract) await new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.append(s);
  });
  const worker = await window.Tesseract.createWorker(['kor', 'eng']);
  try { return (await worker.recognize(file)).data.text; } finally { await worker.terminate(); }
};

const close = () => { job++; $('confirm').hidden = true; $('confirm').reset(); $('file').value = ''; image = null; };
$('cancel').onclick = close;

$('file').onchange = run(async () => {
  const file = $('file').files[0];
  if (!file || !me) return;
  const id = ++job, f = $('confirm');
  toast(''); f.reset();
  try { image = await shrink(file); } catch { close(); throw new Error('이 사진은 열 수 없습니다. 스크린샷(PNG/JPG)을 올려 주세요.'); }
  capturedWeek = weekStart();
  URL.revokeObjectURL($('preview').src); $('preview').src = URL.createObjectURL(image);
  $('week').textContent = `대상 주간: ${span(capturedWeek)}`;
  $('status').textContent = '숫자를 읽는 중입니다. 처음에는 시간이 걸릴 수 있어요. 직접 입력해도 됩니다.';
  $('submit').disabled = false; f.hidden = false;
  try {
    const found = parseCapture(await ocr(file), capturedWeek);
    if (id !== job) return;
    if (found.period === 'other') { $('submit').disabled = true; $('status').textContent = '이번 주 캡처가 아닌 것으로 보여 등록할 수 없습니다. 이번 주 화면을 다시 올려 주세요.'; return; }
    if (found.km !== null && !f.km.value) f.km.value = found.km;
    if (found.m !== null && !f.m.value) f.m.value = found.m;
    $('status').textContent = found.km !== null && found.m !== null ? '읽은 값이 캡처와 같은지 꼭 확인해 주세요.' : '일부를 읽지 못했습니다. 직접 입력해 주세요.';
  } catch { if (id === job) $('status').textContent = '자동 인식을 사용할 수 없습니다. 직접 입력해 주세요.'; }
});

$('confirm').onsubmit = run(async e => {
  e.preventDefault();
  if ($('submit').disabled) return;
  const f = e.target, next = { km: Number(f.km.value), m: Number(f.m.value), image };
  if (capturedWeek !== weekStart()) { close(); throw new Error('주가 바뀌었습니다. 이번 주 캡처를 다시 올려 주세요.'); }
  $('submit').disabled = true;
  try {
    const old = (await api.myRecords()).find(r => r.week === capturedWeek);
    if (old && !confirm(`이번 주 기록을 덮어씁니다.\n기존: ${km(old.km)}, ${meters(old.m)}\n새 값: ${km(next.km)}, ${meters(next.m)}`)) return;
    await api.saveRecord(next);
    await loadMine(); shut(); toast('인증 완료! 칭찬의 광장에 들러 동료를 응원해 보세요.');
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
    a.href = url; a.download = `안장위의제왕_기록_${kst().toISOString().slice(0, 10)}.xlsx`;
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
    await loadMine(); await drawAdmin(); $('ask').close(); toast(`전체 기록을 초기화했습니다. (${n}개 삭제)`);
  } finally { $('yes').disabled = $('no').disabled = false; $('ask').close(); }
});
$('ask').oncancel = e => { if ($('yes').disabled) e.preventDefault(); }; // 지우는 중에는 닫지 않음

for (const p of document.querySelectorAll('.demo')) p.hidden = !demo;
fillKeys();
$('aweek').replaceChildren(...Array.from({ length: 8 }, (_, i) => { const w = addDays(weekStart(), -7 * i); return new Option(span(w), w); }));

// 시작 화면을 2초 보여주는 동안 로그인 상태를 확인한다. 누르면 기다리지 않고 넘어간다
const wait = new Promise(done => { setTimeout(done, 2000); $('splash').onclick = done; });
const boot = run(async () => { api = await connect(); await refresh(); })();
Promise.all([wait, boot]).then(() => { ready = true; show(); $('splash').classList.add('gone'); setTimeout(() => $('splash').remove(), 700); });
