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
  ac.resume();
  return song ??= load().catch(e => { song = null; throw e; });
};
const play = async () => {
  const want = track;
  if (!want) { player?.pause(); return basic(); }
  if (!player) { player = new Audio(); player.loop = true; player.volume = VOLUME; }
  if (player.dataset.url !== want) { player.src = want; player.dataset.url = want; }
  try { await player.play(); if (on && track === want) ac?.suspend(); }
  catch { if (on && track === want) await basic(); } // 고른 곡을 못 틀면 기본곡으로
};

// 켜졌으면 true, 꺼졌으면 false. 음악을 불러오지 못하면 끈 상태로 돌리고 failed()를 부른다
export const toggle = failed => {
  on = !on;
  if (!on) { ac?.suspend(); player?.pause(); return false; }
  play().catch(() => { if (on) { on = false; failed?.(); } });
  return true;
};
// 관리자가 고른 곡의 주소(없으면 null). 듣는 중이면 바로 바꾼다
export const setTrack = url => { if (url === track) return; track = url; if (on) play().catch(() => {}); };
