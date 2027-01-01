// 1개월(30일) 지난 캡처 이미지를 삭제. 거리·고도 기록은 남깁니다. GitHub Actions가 매일 실행.
import { createClient } from '@supabase/supabase-js';
const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) { console.log('비밀 값이 아직 없어 건너뜁니다.'); process.exit(0); }
const db = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);
const before = new Date(Date.now() - 30 * 86400000).toISOString();
let total = 0;
for (;;) {
  const { data, error } = await db.from('records').select('image_path').not('image_path', 'is', null).lt('uploaded_at', before).limit(100);
  if (error) throw error;
  if (!data.length) break;
  const paths = data.map(r => r.image_path);
  const removed = await db.storage.from('captures').remove(paths);
  if (removed.error) throw removed.error;
  const updated = await db.from('records').update({ image_path: null }).in('image_path', paths);
  if (updated.error) throw updated.error;
  total += paths.length;
}
console.log(`삭제한 캡처: ${total}개`);

// 어느 기록에도 연결되지 않은 캡처(다시 인증해서 바뀐 옛 캡처, 등록하지 못한 캡처)를 올린 지 하루 뒤 삭제
const box = db.storage.from('captures'), day = Date.now() - 86400000;
const files = async folder => {
  const out = [];
  for (;;) {
    const { data, error } = await box.list(folder, { limit: 1000, offset: out.length, sortBy: { column: 'name', order: 'asc' } });
    if (error) throw error;
    if (!data.length) return out;
    out.push(...data);
  }
};
let loose = 0;
for (const { name: user } of (await files('')).filter(f => !f.id)) { // id가 없는 것은 회원별 폴더
  const old = (await files(user)).filter(f => f.id && Date.parse(f.created_at) < day).map(f => `${user}/${f.name}`);
  if (!old.length) continue;
  const { data, error } = await db.from('records').select('image_path').eq('user_id', user).not('image_path', 'is', null);
  if (error) throw error;
  const used = new Set(data.map(r => r.image_path)), paths = old.filter(p => !used.has(p));
  for (let i = 0; i < paths.length; i += 100) { const r = await box.remove(paths.slice(i, i + 100)); if (r.error) throw r.error; }
  loose += paths.length;
}
console.log(`삭제한 미연결 캡처: ${loose}개`);
