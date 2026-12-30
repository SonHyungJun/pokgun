// 자체 제작 8비트 행진곡. 음원 파일 없이 Web Audio로 연주합니다.
const MELODY = [72,76,79,76, 81,79,76,0, 74,77,81,77, 83,81,79,0, 72,76,79,84, 83,79,81,0, 77,81,79,76, 74,79,72,0];
const BASS = [48,55,45,52, 50,57,43,55];
const STEP = 0.19;
let ac, timer, next = 0, i = 0;
const tone = (note, at, len, type, vol) => {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = 440 * 2 ** ((note - 69) / 12);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(ac.destination); o.start(at); o.stop(at + len);
};
const schedule = () => {
  while (next < ac.currentTime + 0.3) {
    const n = MELODY[i % MELODY.length];
    if (n) tone(n, next, STEP * 0.9, 'square', 0.035);
    if (i % 2 === 0) tone(BASS[Math.floor(i / 4) % BASS.length] + (i % 4 ? 7 : 0), next, STEP * 1.6, 'triangle', 0.09);
    next += STEP; i++;
  }
};
export const toggle = () => {
  if (timer) { clearInterval(timer); timer = null; ac.suspend(); return false; }
  ac ??= new (window.AudioContext || window.webkitAudioContext)();
  ac.resume(); next = ac.currentTime + 0.05; schedule(); timer = setInterval(schedule, 100);
  return true;
};
