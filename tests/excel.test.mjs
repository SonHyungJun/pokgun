import test from 'node:test';
import assert from 'node:assert/strict';
import { recordsToExcel } from '../excel.js';

test('엑셀 파일에 기록과 회원별 합계가 들어간다', async () => {
  const at = '2026-12-30T15:30:00Z';
  const text = await recordsToExcel([
    { userId: 'a', nickname: '업힐왕', week: '2026-12-28', km: 100, m: 1000, uploadedAt: at },
    { userId: 'a', nickname: '업힐왕', week: '2026-12-21', km: 0.1, m: 0, uploadedAt: at },
    { userId: 'b', nickname: '바람', week: '2026-12-28', km: 0.2, m: 20, uploadedAt: at },
  ]).text();
  assert.ok(text.startsWith('PK'));
  assert.ok(text.includes('name="전체 기록"') && text.includes('name="회원별 합계"'));
  assert.ok(text.includes('<v>250</v>')); // 100 + 100km + 1000m/20
  assert.ok(text.includes('<v>100.1</v>') && text.includes('<v>350.1</v>'));
});

test('새 점수: 인증 30점과 하트, 하트만 준 회원도 합계에 나온다', async () => {
  const text = await recordsToExcel([{ userId: 'a', nickname: '업힐왕', week: '2027-01-04', km: 51.77, m: 565, uploadedAt: '2027-01-05T00:00:00Z' }],
    [{ userId: 'a', nickname: '업힐왕', week: '2027-01-04', given: 10, received: 12 }, { userId: 'b', nickname: '응원단', week: '2027-01-04', given: 3, received: 0 }, { userId: 'b', nickname: '응원단', week: '2026-12-28', given: 5, received: 0 }]).text();
  assert.equal(text.match(/<v>132<\/v>/g).length, 2); // 기록 시트와 합계 시트
  assert.match(text, /응원단.*?<v>0<\/v>.*?<v>3<\/v><\/c><c [^>]*><v>3<\/v>/); // 1월 4일 전 하트 5개는 점수에 없음
});
