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

// ── 레벨과 꾸미기. 데이터베이스(supabase/jersey.sql)와 같은 규칙 ──
// 노란색 계열은 꾸미기에 넣지 않는다. 노란 저지는 지난주 점수 1등만 입는다
export const levelOf = points => Math.floor(Math.round(points * 10) / 1000);
const COLORS = [['red', 0, '빨강'], ['orange', 10, '주황'], ['green', 20, '초록'], ['blue', 30, '파랑'], ['navy', 40, '남색'], ['purple', 50, '보라'], ['white', 60, '흰색']]; // 저지, 자전거, 헬멧이 함께 쓴다. 노랑을 뺀 무지개 순서 다음에 흰색
export const ITEMS = {
  shirt: COLORS.map(([v, need, name]) => [v, need, `${name} 저지`]), // 내가 고른 저지. 챔피언 저지(jersey)와 이름을 나눈다
  bike: COLORS.map(([v, need, name]) => [v, need, `${name} 자전거`]),
  helmet: COLORS.map(([v, need, name]) => [v, need, `${name} 헬멧`]),
  flag: [[false, 0, '깃발 없음'], [true, 20, '펄럭이는 깃발']],
  wheel: [[false, 0, '기본 바퀴'], [true, 30, '무지개 바퀴']],
  cape: [[false, 0, '망토 없음'], [true, 100, '전설의 망토']],
};
export const PLAIN = { shirt: 'red', bike: 'red', helmet: 'red', flag: false, wheel: false, cape: false };
export const lookFor = (look, level) => Object.fromEntries(Object.entries(ITEMS).map(([k, list]) => [k, (list.find(i => i[0] === look?.[k] && i[1] <= level) || list[0])[0]])); // 아직 못 쓰는 꾸미기는 벗긴다
// 챔피언 저지. 고를 수 없고, 고른 저지보다 먼저 보인다
export const JERSEYS = { yellow: '노란 저지', polka: '물방울 저지', pink: '분홍 저지' };

// ── 지구종주. 적도 한 바퀴 거리를 경도 360도로 나누어 도시까지의 거리를 정한다 ──
export const LAP = 40075;
export const STOPS = [['서울', 127, 37.6], ['베이징', 116.4, 39.9], ['하노이', 105.8, 21], ['델리', 77.2, 28.6], ['두바이', 55.3, 25.2], ['이스탄불', 29, 41], ['파리', 2.3, 48.9], ['리스본', -9.1, 38.7], ['뉴욕', -74, 40.7], ['덴버', -105, 39.7], ['샌프란시스코', -122.4, 37.8], ['호놀룰루', -157.9, 21.3], ['도쿄', 139.7, 35.7]]
  .map(([name, lon, lat]) => ({ name, lon, lat, at: Math.round((127 - lon + 360) % 360 / 360 * LAP) }));
export const laps = km => { const n = km / LAP, d = n < .1 ? 3 : 2; return (Math.floor(n * 10 ** d) / 10 ** d).toFixed(d); }; // 아직 못 간 거리를 올려 적지 않는다
export const nextStop = km => { const d = km % LAP, s = STOPS.find(s => s.at > d); return s ? { name: s.name, left: s.at - d } : { name: '서울', left: LAP - d }; };

// 글자 인식은 작은 점을 자주 놓친다(151.18 → 15118). 스트라바 거리는 천 단위마다 쉼표가 있고 소수점 아래가 두 자리이므로,
// 쉼표 없이 네 자리가 넘거나 두 자리씩 떨어져 읽힌 거리는 소수점이 빠진 것으로 보고 되살린다. dot: 소수점을 실제로 읽었는지
const readKm = s => {
  s = s.replace(/^(\d+),(\d{2})$/, '$1.$2');
  if (s.includes('.')) return { km: Number(s.replace(/[, ]/g, '')), dot: true };
  const d = s.replace(/\D/g, '');
  return { km: !s.includes(',') && (d.length > 3 || / \d\d$/.test(s)) ? Number(d) / 100 : Number(d), dot: false };
};
const readM = s => Number(s.replace(/[., ](?=\d{3}(?!\d))/g, '').replace(/[, ]/g, '')); // 1,951의 쉼표를 점으로 읽기도 한다
// OCR 결과에서 거리·고도·기간을 추정. 못 찾은 값은 null.
export const parseCapture = (text, week = weekStart()) => {
  const t = text.replace(/[|]/g, ' ').replace(/(?<![a-z\d])O(?=\s*k?m\b)/gi, '0').replace(/(\d)[ \t]*([.,])[ \t]*(?=\d)/g, '$1$2')
    .split(/(?:past\s*)?\d*\s*weeks|지난\s*\d+\s*주간?/i)[0]               // 아래 12주 그래프의 눈금(400 km 등)은 제외
    .replace(/\d+\s*(?:h|시간)\s*\d+\s*(?:m(?![a-z])|분)/gi, ' ');     // '1h 53m'의 53분을 고도로 읽지 않게
  const pick = (labels, unit) => {
    const value = `(\\d[\\d.,]*(?: \\d{2,3})?)\\s*${unit}`;
    return (t.match(new RegExp(`(?:${labels})[^0-9]{0,20}${value}`, 'i')) || t.match(new RegExp(`(?<![\\d.,])${value}`, 'i')))?.[1] ?? null;
  };
  const far = pick('거\\s*리|distance', 'k\\s*m(?!\\s*/)'), high = pick('고\\s*도|elev(?:ation)?(?:\\s*gain)?', 'm(?![a-z/])');
  const { km, dot } = far === null ? { km: null, dot: false } : readKm(far), m = high === null ? null : readM(high);
  let period = 'unknown';
  const dates = [...t.matchAll(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/g)].map(x => `${x[1]}-${x[2]}`);
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i)).map(d => `${+d.slice(5, 7)}-${+d.slice(8)}`);
  if (dates.length) period = dates.every(d => days.includes(d)) ? 'current' : 'other';
  else if (/지\s*난\s*주|last\s+week/i.test(t)) period = 'other';
  else if (/이\s*번\s*주|this\s+week/i.test(t)) period = 'current';
  return { km, m, period, dot };
};
// agreed: 두 번 이상 같았고 소수점도 실제로 읽었는지(9.87을 987로 거듭 읽어도 믿지 않는다)
// 같은 캡처를 여러 방법으로 읽은 결과를 하나로 모은다. 소수점을 실제로 읽은 거리를 먼저 믿고, 그다음은 많이 나온 값
const most = list => { let best = null, n = 0; for (const v of list) { const c = list.filter(x => x === v).length; if (c > n) { best = v; n = c; } } return { value: best, count: n }; };
export const mergeReads = reads => {
  const near = (list, get, max) => { const ok = list.filter(r => get(r) <= max); return ok.length ? ok : list; }; // 최대값을 넘는 값은 잘못 읽은 것일 가능성이 커서, 다른 값이 있으면 뺀다
  const kms = near(reads.filter(r => r.km !== null), r => r.km, MAX_KM), sure = kms.filter(r => r.dot), km = most((sure.length ? sure : kms).map(r => r.km)).value;
  const high = most(near(reads.filter(r => r.m !== null), r => r.m, MAX_M).map(r => r.m)), known = reads.map(r => r.period).filter(p => p !== 'unknown');
  return { km, m: high.value, period: known.includes('current') ? 'current' : known[0] || 'unknown', agreed: sure.length > 0 && kms.filter(r => r.km === km).length > 1 && high.count > 1 };
};

// 등록할 수 있는 값인지. 하나라도 못 읽었거나 데이터베이스가 받지 않는 값이면 관리자에게 보내게 한다
export const MAX_KM = 1500, MAX_M = 12000; // 일주일 최대값. 데이터베이스(supabase/records.sql)와 같아야 한다
export const readable = ({ km, m }) => km !== null && m !== null && km <= MAX_KM && m <= MAX_M;
// 관리자가 캡처와 비교해 볼 기록. 관리자가 이미 확인한 것은 빼고, 막지는 않는다
export const doubts = r => !r || r.byAdmin ? [] : [r.km > 500 && '거리 500km 넘음', r.m > 10000 && '고도 10,000m 넘음', r.unsure && '기간이나 숫자가 불확실함'].filter(Boolean);

export const nicknameOk = s => /^[가-힣a-zA-Z0-9_]{2,10}$/.test(s);
export const emailFor = (nickname, domain) =>
  'u' + [...new TextEncoder().encode(nickname.toLowerCase())].map(b => b.toString(16).padStart(2, '0')).join('') + '@' + domain;
