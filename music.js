// 배경음악. 기본곡은 'Bright Christmas'(Audioflame, music.mp3), 관리자가 고른 곡이 있으면 그 곡을 튼다
const BASIC = 'music.mp3?v=20', VOLUME = 0.5; // 기본곡은 파일 자체를 알맞은 크기로 맞춰 두어 그대로 튼다
let on = false, track = null, player = null;

const load = async url => {
  if (!player) { player = new Audio(); player.loop = true; }
  if (player.dataset.url !== url) { player.src = url; player.dataset.url = url; player.volume = url === BASIC ? 1 : VOLUME; }
  await player.play(); if (!on) player.pause(); // 켜지는 도중에 끈 경우
};
const play = async () => {
  const want = track;
  try { await load(want ?? BASIC); }
  catch (e) { if (e.name === 'NotAllowedError' || !on || track !== want) return; if (!want) throw e; await load(BASIC).catch(x => { if (x.name !== 'NotAllowedError' && on && track === want) throw x; }); } // 고른 곡을 못 틀면 기본곡으로
};

// 지금 실제로 소리가 나는지
export const playing = () => on && !!player && !player.paused;
// 켜기. 브라우저는 화면을 한 번 누르기 전에는 소리를 막으므로, 그때는 조용히 있다가 다시 부르면 나온다
export const start = () => { on = true; return play().catch(e => { on = false; throw e; }); };
export const stop = () => { on = false; player?.pause(); };

// 관리자가 고른 곡의 주소(없으면 null). 듣는 중이면 바로 바꾼다
export const setTrack = url => { if (url === track) return; track = url; if (on) play().catch(() => {}); };
