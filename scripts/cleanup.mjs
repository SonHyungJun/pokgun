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
