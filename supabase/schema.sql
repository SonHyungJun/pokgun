-- '폭군' 데이터베이스 설정. Supabase의 SQL Editor에 전체를 붙여넣고 한 번 실행합니다.
create extension if not exists pgcrypto with schema extensions;

create table public.settings (id int primary key default 1 check (id = 1), invite_code text not null, email_domain text not null);
-- ★ 아래 '바꿔주세요'를 동호회 초대코드로 바꾼 뒤 실행하세요.
insert into public.settings (invite_code, email_domain) values ('바꿔주세요', 'sonhyungjun.github.io');
alter table public.settings enable row level security;  -- 정책 없음: 앱에서는 아무도 못 읽음

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null,
  is_admin boolean not null default false
);
create unique index profiles_nickname on public.profiles (lower(nickname));

create table public.records (
  user_id uuid not null references public.profiles on delete cascade,
  week_start date not null,
  distance_km numeric(7,2) not null check (distance_km between 0 and 5000),
  elevation_m int not null check (elevation_m between 0 and 100000),
  image_path text,
  uploaded_at timestamptz not null default now(),
  primary key (user_id, week_start),
  check (image_path is null or image_path = user_id::text || '/' || week_start::text || '.jpg')  -- 남의 파일 지정 방지
);

create function public.current_week() returns date language sql stable as
$$ select date_trunc('week', now() at time zone 'Asia/Seoul')::date $$;

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce((select is_admin from public.profiles where id = auth.uid()), false) $$;

-- 가입: 초대코드와 아이디 확인 후 프로필 생성
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare nick text := new.raw_user_meta_data ->> 'nickname'; s public.settings;
begin
  select * into s from public.settings where id = 1;
  if (new.raw_user_meta_data ->> 'invite') is distinct from s.invite_code then raise exception 'invalid invite code'; end if;
  if nick is null or nick !~ '^[가-힣a-zA-Z0-9_]{2,10}$' then raise exception 'invalid nickname'; end if;
  if new.email <> 'u' || encode(convert_to(lower(nick), 'UTF8'), 'hex') || '@' || s.email_domain then raise exception 'invalid email'; end if;
  insert into public.profiles (id, nickname) values (new.id, nick);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- 인증 시각은 서버가 기록
create function public.stamp_upload() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then new.uploaded_at := now(); end if;
  return new;
end $$;
create trigger records_stamp before insert or update on public.records for each row execute function public.stamp_upload();

alter table public.profiles enable row level security;
alter table public.records enable row level security;
create policy "회원은 아이디 조회" on public.profiles for select to authenticated using (true);
create policy "본인과 관리자 기록 조회" on public.records for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "본인 이번 주만 등록" on public.records for insert to authenticated
  with check (user_id = auth.uid() and week_start = public.current_week());
create policy "본인 이번 주만 덮어쓰기" on public.records for update to authenticated
  using (user_id = auth.uid() and week_start = public.current_week())
  with check (user_id = auth.uid() and week_start = public.current_week());
create policy "관리자 삭제" on public.records for delete to authenticated using (public.is_admin());

-- 랭킹: 합계만 공개. 두 달에 걸친 주는 목요일이 속한 달에 반영
create function public.ranking(p_from date, p_to date)
returns table (nickname text, uploads bigint, km numeric, elevation bigint)
language sql stable security definer set search_path = '' as $$
  select p.nickname, count(*), sum(r.distance_km), sum(r.elevation_m)::bigint
  from public.records r join public.profiles p on p.id = r.user_id
  where auth.uid() is not null and r.week_start + 3 >= p_from and r.week_start + 3 < p_to
  group by p.id, p.nickname
$$;

create function public.admin_reset_password(p_nickname text, p_password text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception '관리자만 가능합니다'; end if;
  if length(p_password) < 6 then raise exception '비밀번호는 6자리 이상'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf'))
    where id = (select id from public.profiles where lower(nickname) = lower(p_nickname));
  if not found then raise exception '없는 아이디입니다'; end if;
end $$;
revoke execute on function public.ranking(date, date), public.admin_reset_password(text, text) from public, anon;
grant execute on function public.ranking(date, date), public.admin_reset_password(text, text) to authenticated;

-- 앱(Data API)이 접근할 수 있는 권한. 새 Supabase 프로젝트는 직접 적어야 합니다. 행 단위 제한은 위의 RLS가 담당.
grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles to authenticated, service_role;
grant select, insert, update, delete on public.records to authenticated;
grant select, update on public.records to service_role;  -- 오래된 캡처 삭제 작업
grant execute on function public.current_week(), public.is_admin() to authenticated, service_role;

-- 캡처 이미지 저장소 (비공개)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('captures', 'captures', false, 524288, array['image/jpeg']);
create policy "캡처 조회" on storage.objects for select to authenticated
  using (bucket_id = 'captures' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "캡처 등록" on storage.objects for insert to authenticated
  with check (bucket_id = 'captures' and name = auth.uid()::text || '/' || public.current_week()::text || '.jpg');
create policy "캡처 덮어쓰기" on storage.objects for update to authenticated
  using (bucket_id = 'captures' and name = auth.uid()::text || '/' || public.current_week()::text || '.jpg');
create policy "캡처 삭제" on storage.objects for delete to authenticated using (bucket_id = 'captures' and public.is_admin());

-- 관리자 지정 (본인이 앱에서 가입한 뒤 따로 실행)
-- update public.profiles set is_admin = true where nickname = '내아이디';
