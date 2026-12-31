// 배경음악. 기본곡은 '시티 라이딩'(자체 작곡, music.mp3), 관리자가 고른 곡이 있으면 그 곡을 튼다
const LOOP = 64 * 60 / 112; // 기본곡 길이(초): 112bpm 16마디. MP3 끝의 짧은 무음을 빼고 반복한다
const VOLUME = 0.5;
let ac, song, on = false, track = null, player = null;

const load = async () => {
  const res = await fetch('music.mp3');
  if (!res.ok) throw new Error('music');
  const buffer = await ac.decodeAudioData(await res.arrayBuffer());
  const src = ac.createBufferSource(), gain = ac.createGain();
  src.buffer = buffer; src.loop = true; src.loopEnd = Math.min(LOOP, buffer.duration);
  gain.gain.value = VOLUME;
  src.connect(gain).connect(ac.destination); src.start();
};
const basic = () => {
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume().then(() => { if (!on) ac.suspend(); }, () => {}); // 켜지는 도중에 끈 경우
  return song ??= load().catch(e => { song = null; throw e; });
};
const play = async () => {
  const want = track;
  if (!want) { player?.pause(); return basic(); }
  if (!player) { player = new Audio(); player.loop = true; player.volume = VOLUME; }
  if (player.dataset.url !== want) { player.src = want; player.dataset.url = want; }
  try { await player.play(); if (on && track === want) ac?.suspend(); }
  catch (e) { if (e.name === 'NotAllowedError') return; if (on && track === want) await basic(); } // 고른 곡을 못 틀면 기본곡으로
};

// 지금 실제로 소리가 나는지
export const playing = () => on && (track ? !!player && !player.paused : !!song && ac?.state === 'running');
// 켜기. 브라우저는 화면을 한 번 누르기 전에는 소리를 막으므로, 그때는 조용히 있다가 다시 부르면 나온다
export const start = () => { on = true; return play().catch(e => { on = false; throw e; }); };
export const stop = () => { on = false; ac?.suspend(); player?.pause(); };

// 관리자가 고른 곡의 주소(없으면 null). 듣는 중이면 바로 바꾼다
export const setTrack = url => { if (url === track) return; track = url; if (on) play().catch(() => {}); };
