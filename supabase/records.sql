-- '마일리지의 제왕' 4차 업데이트: 마일리지 부정입력 막기, 관리자 입력과 수정. game.sql을 실행한 뒤 한 번 실행합니다.
-- 회원, 기록, 하트는 지우거나 바꾸지 않습니다. 다시 실행해도 안전합니다.
-- 2027-01-02: 일주일 최대값을 거리 1,500km, 획득고도 12,000m로 바꿈 (이미 실행한 앱은 한 번 더 실행. 이미 저장된 기록은 그대로)
-- 처음 실행하면 예전 앱에서는 인증과 기록 삭제가 되지 않습니다. 새 앱을 바로 이어서 적용하세요.
begin;

alter table public.records
  add column if not exists by_admin boolean not null default false,    -- 관리자가 입력하거나 수정함. 회원이 덮어쓸 수 없음
  add column if not exists check_week boolean not null default false;  -- 캡처에서 기간을 읽지 못함
-- 캡처 파일 이름: 예전 '회원/주.jpg'와 새 '회원/주-고유번호.jpg'를 모두 받는다 (남의 파일 지정 방지)
alter table public.records drop constraint if exists records_check, drop constraint if exists records_image;
alter table public.records add constraint records_image
  check (image_path is null or image_path ~ ('^' || user_id::text || '/' || week_start::text || '(-[0-9a-f-]{36})?[.]jpg$'));

-- 변경 이력. 회원이 사라져도 남도록 아이디를 글자로 적는다
create table if not exists public.record_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin text not null,
  action text not null check (action in ('add', 'edit', 'delete', 'clear')),
  nickname text,
  week_start date,
  old_km numeric(7,2), old_m int,
  new_km numeric(7,2), new_m int,
  reason text not null
);
alter table public.record_log enable row level security;
revoke all on public.record_log from public, anon, authenticated;
grant select on public.record_log to authenticated;  -- 읽기만. 아래 정책으로 관리자만 보인다
drop policy if exists "관리자만 이력 조회" on public.record_log;
create policy "관리자만 이력 조회" on public.record_log for select to authenticated using (public.is_admin());

-- 앱에서 기록을 직접 쓰고 지우는 길을 모두 막는다. 이제 아래 함수로만 바꿀 수 있다
drop policy if exists "본인 이번 주만 등록" on public.records;
drop policy if exists "본인 이번 주만 덮어쓰기" on public.records;
drop policy if exists "관리자 삭제" on public.records;
revoke insert, update, delete, truncate on public.records from public, anon, authenticated;

-- 관리자가 고칠 때는 회원의 원래 인증 시각을 그대로 둔다
create or replace function public.stamp_upload() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    if tg_op = 'UPDATE' and new.by_admin then new.uploaded_at := old.uploaded_at; else new.uploaded_at := now(); end if;
  end if;
  return new;
end $$;

-- 회원 등록: 본인, 이번 주, 실제로 올린 캡처가 있을 때만
create or replace function public.register_record(p_km numeric, p_m int, p_image text, p_check boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); wk date := public.current_week();
begin
  if me is null then raise exception '로그인이 필요합니다'; end if;
  if p_km is null or p_m is null or p_km not between 0 and 1500 or p_m not between 0 and 12000 then raise exception '일주일에 거리는 1,500km, 획득고도는 12,000m까지만 등록할 수 있습니다'; end if;
  if p_image is null or p_image !~ ('^' || me::text || '/' || wk::text || '-[0-9a-f-]{36}[.]jpg$')
    or not exists (select 1 from storage.objects where bucket_id = 'captures' and name = p_image) then raise exception '이번 주 캡처를 먼저 올려 주세요'; end if;
  insert into public.records as r (user_id, week_start, distance_km, elevation_m, image_path, check_week)
  values (me, wk, p_km, p_m, p_image, coalesce(p_check, true))
  on conflict (user_id, week_start) do update
    set distance_km = excluded.distance_km, elevation_m = excluded.elevation_m, image_path = excluded.image_path, check_week = excluded.check_week
    where not r.by_admin;
  if not found then raise exception '관리자가 확인한 기록이라 바꿀 수 없습니다'; end if;
end $$;

-- 관리자 입력과 수정. 이번 주와 지난 7주
create or replace function public.admin_save_record(p_user uuid, p_week date, p_km numeric, p_m int, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare old public.records; had boolean; who text; boss text; why text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_admin() then raise exception '관리자만 가능합니다'; end if;
  if p_week is null or extract(isodow from p_week) <> 1 or p_week > public.current_week() or p_week < public.current_week() - 49 then raise exception '입력할 수 없는 주입니다'; end if;
  if p_km is null or p_m is null or p_km not between 0 and 1500 or p_m not between 0 and 12000 then raise exception '일주일에 거리는 1,500km, 획득고도는 12,000m까지만 등록할 수 있습니다'; end if;
  if length(why) not between 1 and 100 then raise exception '사유를 100자 이내로 적어 주세요'; end if;
  select nickname into who from public.profiles where id = p_user;
  if who is null then raise exception '없는 회원입니다'; end if;
  select nickname into boss from public.profiles where id = auth.uid();
  perform pg_advisory_xact_lock(hashtextextended(p_user::text || p_week::text, 1));  -- 관리자 둘이 동시에 저장해도 이력이 맞게
  select * into old from public.records where user_id = p_user and week_start = p_week for update;
  had := found;
  insert into public.records (user_id, week_start, distance_km, elevation_m, by_admin) values (p_user, p_week, p_km, p_m, true)
  on conflict (user_id, week_start) do update set distance_km = excluded.distance_km, elevation_m = excluded.elevation_m, by_admin = true, check_week = false;
  insert into public.record_log (admin, action, nickname, week_start, old_km, old_m, new_km, new_m, reason)
  values (boss, case when had then 'edit' else 'add' end, who, p_week, old.distance_km, old.elevation_m, p_km, p_m, why);
end $$;

create or replace function public.admin_delete_record(p_user uuid, p_week date, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare old public.records; why text := btrim(coalesce(p_reason, ''));
begin
  if not public.is_admin() then raise exception '관리자만 가능합니다'; end if;
  if length(why) not between 1 and 100 then raise exception '사유를 100자 이내로 적어 주세요'; end if;
  delete from public.records where user_id = p_user and week_start = p_week returning * into old;
  if old.user_id is null then raise exception '이미 없는 기록입니다'; end if;
  insert into public.record_log (admin, action, nickname, week_start, old_km, old_m, reason)
  select b.nickname, 'delete', p.nickname, p_week, old.distance_km, old.elevation_m, why
  from public.profiles b, public.profiles p where b.id = auth.uid() and p.id = p_user;
end $$;

-- 전체기록 초기화. 지운 개수를 돌려준다
create or replace function public.admin_clear_records() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.is_admin() then raise exception '관리자만 가능합니다'; end if;
  delete from public.records where week_start >= date '1900-01-01';
  get diagnostics n = row_count;
  insert into public.record_log (admin, action, reason) select nickname, 'clear', '전체기록 초기화: ' || n || '개 삭제' from public.profiles where id = auth.uid();
  return n;
end $$;

revoke execute on function public.register_record(numeric, int, text, boolean), public.admin_save_record(uuid, date, numeric, int, text),
  public.admin_delete_record(uuid, date, text), public.admin_clear_records() from public, anon;
grant execute on function public.register_record(numeric, int, text, boolean), public.admin_save_record(uuid, date, numeric, int, text),
  public.admin_delete_record(uuid, date, text), public.admin_clear_records() to authenticated;

-- 캡처는 올릴 때마다 새 파일 이름을 쓰고, 덮어쓸 수 없다. 등록한 뒤 그림만 바꿔치기하는 것을 막는다
drop policy if exists "캡처 덮어쓰기" on storage.objects;
drop policy if exists "캡처 등록" on storage.objects;
create policy "캡처 등록" on storage.objects for insert to authenticated
  with check (bucket_id = 'captures' and name ~ ('^' || auth.uid()::text || '/' || public.current_week()::text || '-[0-9a-f-]{36}[.]jpg$'));

commit;
notify pgrst, 'reload schema';  -- 앱이 새 기능을 바로 찾게 함
select '부정입력 막기 준비 완료' as 결과;
