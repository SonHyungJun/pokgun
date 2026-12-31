import { connect, demo } from './backend.js?v=4';
import { kst, weekStart, addDays, thursday, rank, parseCapture, nicknameOk } from './core.js';
import { recordsToExcel } from './excel.js?v=4';
import { toggle } from './music.js?v=3';

const $ = id => document.getElementById(id);
const km = v => `${(Math.round(v * 100) / 100).toLocaleString('ko-KR')}km`;
const meters = v => `${v.toLocaleString('ko-KR')}m`;
const md = s => `${+s.slice(5, 7)}/${+s.slice(8, 10)}`;
const span = w => `${md(w)}~${md(addDays(w, 6))}`;
const toast = t => { $('toast').textContent = t; if (t) $('toast').scrollIntoView({ block: 'nearest' }); };
const tr = (cells, cls) => { const r = document.createElement('tr'); if (cls) r.className = cls; for (const c of cells) r.insertCell().textContent = c; return r; };
const empty = (cols, text) => { const r = tr([text]); r.cells[0].colSpan = cols; return r; };

// 로그인한 사람에게는 휴대폰에서 포스터를 작게 보여 기록이 바로 보이게 한다 (다시 열 때 화면이 덜컥거리지 않도록 기억)
const layout = on => { document.body.classList.toggle('in', on); try { localStorage.setItem('pokgun-in', on ? '1' : ''); } catch { /* 저장이 막힌 브라우저 */ } };
try { document.body.classList.toggle('in', !!localStorage.getItem('pokgun-in')); } catch { /* 저장이 막힌 브라우저 */ }

let api, me = null, records = [], image = null, job = 0, capturedWeek = '';

const showMusic = on => { $('music').textContent = on ? '음악 끄기' : '음악 켜기'; $('music').setAttribute('aria-pressed', on); };
$('music').onclick = () => showMusic(toggle(() => { showMusic(false); toast('음악을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); }));

const tab = name => {
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-pressed', b.dataset.tab === name);
  for (const s of document.querySelectorAll('.cols>section')) s.classList.toggle('on', s.id === name);
};
for (const b of document.querySelectorAll('.tabs button')) b.onclick = () => tab(b.dataset.tab);
tab('mine');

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
    [r.place, r.nickname, `${r.count}회`, km(r.km), meters(r.m), r.score.toLocaleString('ko-KR')], r.nickname === me.nickname ? 'me' : '')));
  if (!list.length) $('ranks').append(empty(6, '아직 인증한 제왕이 없습니다.'));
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
    del.onclick = run(async () => { if (!confirm(`${r.nickname}의 ${span(week)} 기록을 삭제할까요?`)) return; await api.adminDelete(r.userId, week); await refresh(); });
    li.append(del); return li;
  }));
  if (!list.length) $('alist').textContent = '이 주의 기록이 없습니다.';
};

const refresh = async () => {
  me = await api.me();
  layout(!!me);
  $('auth').hidden = !!me; $('user').hidden = !me; $('board').hidden = !me;
  if (!me) { $('confirm').hidden = true; return; }
  $('hello').textContent = `${me.nickname} 님`;
  records = await api.myRecords();
  $('tkm').textContent = km(records.reduce((s, r) => s + r.km, 0));
  $('tm').textContent = meters(records.reduce((s, r) => s + r.m, 0));
  $('rows').replaceChildren(...records.map(r => tr([new Date(r.uploadedAt).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' }), span(r.week), km(r.km), meters(r.m)])));
  if (!records.length) $('rows').append(empty(4, '첫 캡처를 올려 보세요.'));
  await drawRank();
  $('admin').hidden = !me.isAdmin;
  if (me.isAdmin) await drawAdmin();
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
$('logout').onclick = run(async () => { await api.signOut(); toast(''); await refresh(); });

// 긴 변 1280px JPEG로 줄여 100KB 안팎으로 압축
const shrink = async file => {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let blob;
  for (const q of [0.8, 0.65, 0.5, 0.38]) {
    blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    if (blob.size <= 120000) break;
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

$('upload').onclick = e => { if (!me) { e.preventDefault(); toast('먼저 로그인하거나 가입해 주세요.'); } };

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
    close(); toast('인증 완료! 오늘의 제왕은 누구?'); fillKeys(); await refresh();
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
    const list = await api.adminAll();
    if (!list.length) { toast('아직 내려받을 기록이 없습니다.'); return; }
    const a = document.createElement('a'), url = URL.createObjectURL(recordsToExcel(list));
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
    await refresh(); toast(`전체 기록을 초기화했습니다. (${n}개 삭제)`);
  } finally { $('yes').disabled = $('no').disabled = false; $('ask').close(); }
});
$('ask').oncancel = e => { if ($('yes').disabled) e.preventDefault(); }; // 지우는 중에는 닫지 않음

$('demo').hidden = !demo;
fillKeys();
$('aweek').replaceChildren(...Array.from({ length: 8 }, (_, i) => { const w = addDays(weekStart(), -7 * i); return new Option(span(w), w); }));
run(async () => { api = await connect(); await refresh(); })();
