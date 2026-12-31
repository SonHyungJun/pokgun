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
  assert.ok(text.includes('<c r="F4" s="0"><v>250</v></c>') || text.includes('<c r="F3" s="0"><v>250</v></c>')); // 100 + 100km + 1000m/20
  assert.ok(text.includes('<v>100.1</v>') && text.includes('<v>350.1</v>'));
});
