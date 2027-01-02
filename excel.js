// 엑셀(.xlsx) 파일 만들기. xlsx는 XML 문서 몇 개를 zip으로 묶은 것이라 외부 도구 없이 직접 만든다.
import { addDays, score, rank, certPoint, HEART_START } from './core.js?v=24';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const serial = ms => ms / 86400000 + 25569; // 엑셀 날짜 = 1899-12-30부터 센 날수
const day = s => ({ v: serial(Date.parse(s)), s: 2 });
const time = s => ({ v: serial(Date.parse(s) + 9 * 3600000), s: 3 }); // 한국 시간
const head = s => ({ v: s, s: 1 });

const sheet = (widths, rows) => {
  const cell = (c, x, y) => {
    const { v, s = 0 } = typeof c === 'object' ? c : { v: c }, ref = `${String.fromCharCode(65 + x)}${y + 1}`;
    return typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`;
  };
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => cell(c, x, y)).join('')}</row>`).join('')}</sheetData></worksheet>`;
};

const crc = bytes => {
  let c = ~0;
  for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); }
  return ~c >>> 0;
};
const zip = files => { // 압축 없이 묶기만 한다
  const enc = new TextEncoder(), parts = [], dir = [];
  let at = 0, dirSize = 0;
  const pack = (...f) => { const b = new DataView(new ArrayBuffer(f.reduce((n, [w]) => n + w, 0))); let p = 0; for (const [w, v] of f) { w === 2 ? b.setUint16(p, v, true) : b.setUint32(p, v, true); p += w; } return new Uint8Array(b.buffer); };
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + text);
    const info = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    const local = pack([4, 0x04034b50], ...info), central = pack([4, 0x02014b50], [2, 20], ...info, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]);
    parts.push(local, n, d); dir.push(central, n);
    at += local.length + n.length + d.length; dirSize += central.length + n.length;
  }
  return [...parts, ...dir, pack([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, dirSize], [4, at], [2, 0])];
};

// hearts: [{ userId, nickname, week, given, received }]
export const recordsToExcel = (records, hearts = []) => {
  const list = [...records].sort((a, b) => a.week.localeCompare(b.week) || a.nickname.localeCompare(b.nickname, 'ko'));
  const sum = new Map(), zero = r => ({ nickname: r.nickname, count: 0, cert: 0, km: 0, m: 0, hearts: 0 });
  for (const r of list) { const o = sum.get(r.userId) || zero(r); o.count++; o.cert += certPoint(r.week); o.km += r.km; o.m += r.m; sum.set(r.userId, o); }
  const byWeek = new Map(hearts.map(h => [`${h.userId} ${h.week}`, h])), of = r => byWeek.get(`${r.userId} ${r.week}`) || { given: 0, received: 0 };
  const counted = h => h.week >= HEART_START ? h.given + h.received : 0;
  for (const h of hearts) if (counted(h)) { const o = sum.get(h.userId) || zero(h); o.hearts += counted(h); sum.set(h.userId, o); }
  const all = [['아이디', '주 시작(월)', '주 끝(일)', '거리(km)', '획득고도(m)', '인증점수', '준 하트', '받은 하트', '점수', '인증 시각'].map(head),
    ...list.map(r => [r.nickname, day(r.week), day(addDays(r.week, 6)), r.km, r.m, certPoint(r.week), of(r).given, of(r).received, score({ cert: certPoint(r.week), km: r.km, m: r.m, hearts: counted({ ...of(r), week: r.week }) }), time(r.uploadedAt)])];
  const total = [['순위', '아이디', '인증횟수', '총거리(km)', '총획득고도(m)', '인증점수', '하트 점수', '점수'].map(head),
    ...rank([...sum.values()]).map(r => [r.place, r.nickname, r.count, Math.round(r.km * 100) / 100, r.m, r.cert, r.hearts, r.score])];
  const main = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', pkg = 'http://schemas.openxmlformats.org/package/2006', type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return new Blob(zip([
    ['[Content_Types].xml', `<Types xmlns="${pkg}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="${type}.worksheet+xml"/></Types>`],
    ['_rels/.rels', `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<workbook xmlns="${main}" xmlns:r="${rel}"><sheets><sheet name="전체 기록" sheetId="1" r:id="rId1"/><sheet name="회원별 합계" sheetId="2" r:id="rId2"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<Relationships xmlns="${pkg}/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<styleSheet xmlns="${main}"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="165" formatCode="yyyy\\-mm\\-dd\\ hh:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFDD017"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="165" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', sheet([16, 13, 13, 12, 13, 10, 9, 10, 10, 18], all)],
    ['xl/worksheets/sheet2.xml', sheet([8, 16, 11, 13, 15, 10, 10, 10], total)],
  ]), { type: `${type}.sheet` });
};
