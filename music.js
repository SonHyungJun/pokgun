// 배경음악 '시티 라이딩' (자체 작곡, music.mp3). 처음 켤 때만 내려받는다.
const LOOP = 64 * 60 / 112; // 곡 길이(초): 112bpm 16마디. MP3 끝의 짧은 무음을 빼고 반복한다
const VOLUME = 0.5;
let ac, song, on = false;

const load = async () => {
  const res = await fetch('music.mp3');
  if (!res.ok) throw new Error('music');
  const buffer = await ac.decodeAudioData(await res.arrayBuffer());
  const src = ac.createBufferSource(), gain = ac.createGain();
  src.buffer = buffer; src.loop = true; src.loopEnd = Math.min(LOOP, buffer.duration);
  gain.gain.value = VOLUME;
  src.connect(gain).connect(ac.destination); src.start();
};

// 켜졌으면 true, 꺼졌으면 false. 음악을 불러오지 못하면 끈 상태로 돌리고 failed()를 부른다
export const toggle = failed => {
  on = !on;
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  if (!on) { ac.suspend(); return false; }
  ac.resume();
  song ??= load().catch(() => { song = null; if (on) { on = false; failed?.(); } });
  return true;
};
