// 날짜·점수·순위·캡처 해석 규칙 (화면과 무관한 순수 함수)
const DAY = 86400000;
const iso = d => d.toISOString().slice(0, 10);
export const kst = (now = new Date()) => new Date(now.getTime() + 9 * 3600000); // UTC getter로 읽으면 한국 시간
export const weekStart = (now = new Date()) => {
  const k = kst(now), back = (k.getUTCDay() + 6) % 7;
  return iso(new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - back * DAY));
};
export const addDays = (s, n) => iso(new Date(Date.parse(s) + n * DAY));
export const thursday = week => addDays(week, 3); // 이 날이 속한 달·연도에 반영
export const range = (kind, key) => { // kind: 'month'(YYYY-MM) | 'year'(YYYY)
  if (kind === 'year') return [`${key}-01-01`, `${+key + 1}-01-01`];
  const [y, m] = key.split('-').map(Number);
  return [`${key}-01`, iso(new Date(Date.UTC(y, m, 1)))];
};
export const HEART_START = '2027-01-04'; // 이 주부터 인증점수 30점 + 하트, 그 전 주는 인증점수 100점
export const HEART_LIMIT = 10; // 일주일에 줄 수 있는 하트
export const certPoint = week => week >= HEART_START ? 30 : 100;
export const score = ({ cert, km, m, hearts = 0 }) => Math.round((cert + km + m / 20 + hearts) * 10) / 10;
export const rank = rows => {
  const list = rows.map(r => ({ ...r, score: score(r) }))
    .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname, 'ko'));
  list.forEach((r, i) => r.place = i && r.score === list[i - 1].score ? list[i - 1].place : i + 1);
  return list;
};

const num = s => Number(s.replace(/,/g, ''));
// OCR 결과에서 거리·고도·기간을 추정. 못 찾은 값은 null.
export const parseCapture = (text, week = weekStart()) => {
  const t = text.replace(/[|]/g, ' ').replace(/(\d)\s*([.,])\s*(?=\d)/g, '$1$2')
    .split(/past\s*\d+\s*weeks|지난\s*\d+\s*주간?/i)[0]               // 아래 12주 그래프의 눈금(400 km 등)은 제외
    .replace(/\d+\s*(?:h|시간)\s*\d+\s*(?:m(?![a-z])|분)/gi, ' ');     // '1h 53m'의 53분을 고도로 읽지 않게
  const pick = (labels, unit) => {
    const near = t.match(new RegExp(`(?:${labels})[^0-9]{0,20}([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*${unit}`, 'i'));
    const any = t.match(new RegExp(`([0-9][0-9,]*(?:\\.[0-9]+)?)\\s*${unit}`, 'i'));
    const hit = near || any;
    return hit ? num(hit[1]) : null;
  };
  const km = pick('거\\s*리|distance', 'k\\s*m(?!\\s*/)');
  const m = pick('고\\s*도|elev(?:ation)?(?:\\s*gain)?', 'm(?![a-z/])');
  let period = 'unknown';
  const dates = [...t.matchAll(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/g)].map(x => `${x[1]}-${x[2]}`);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i)).map(d => `${+d.slice(5, 7)}-${+d.slice(8)}`);
  if (dates.length) period = dates.every(d => days.includes(d)) ? 'current' : 'other';
  else if (/지\s*난\s*주|last\s+week/i.test(t)) period = 'other';
  else if (/이\s*번\s*주|this\s+week/i.test(t)) period = 'current';
  return { km, m, period };
};

export const nicknameOk = s => /^[가-힣a-zA-Z0-9_]{2,10}$/.test(s);
export const emailFor = (nickname, domain) =>
  'u' + [...new TextEncoder().encode(nickname.toLowerCase())].map(b => b.toString(16).padStart(2, '0')).join('') + '@' + domain;
