// 미니게임 효과음. 게임에 들어올 때 미리 받아 두고, 시작 버튼을 누를 때 소리를 연다
const NAMES = ['bell', 'deer', 'rain', 'hole', 'light', 'hill', 'corner', 'tunnel', 'crash', 'ya'], KEY = 'pokgun-effects';
const files = {}, buffers = {}, live = new Set();
let ac, on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* 저장이 막힌 브라우저 */ }

export const load = () => { for (const n of NAMES) files[n] ??= fetch(`sounds/${n}.mp3?v=19`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(() => { delete files[n]; }); };
export const unlock = () => {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); load();
    for (const n of NAMES) if (!buffers[n]) files[n]?.then(d => d && !buffers[n] && ac.decodeAudioData(d.slice(0))).then(b => { if (b) buffers[n] = b; }).catch(() => {});
  } catch { /* 소리를 못 내는 브라우저에서도 게임은 할 수 있다 */ }
};
export const play = (name, wait = 0) => {
  if (!on || !ac || !buffers[name]) return; const src = ac.createBufferSource(), gain = ac.createGain();
  src.buffer = buffers[name]; gain.gain.value = .9; src.connect(gain).connect(ac.destination); src.onended = () => live.delete(src); live.add(src); src.start(ac.currentTime + wait);
};
export const hush = () => { for (const s of live) try { s.stop(); } catch { /* 이미 끝난 소리 */ } live.clear(); };
export const effects = v => { if (v != null) { on = v; if (!v) hush(); try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* 저장이 막힌 브라우저 */ } } return on; };
