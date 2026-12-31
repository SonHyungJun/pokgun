-- '안장 위의 제왕' 마을 업데이트: 하트(좋아요)와 새 점수. schema.sql을 실행한 뒤 한 번 실행합니다.
-- 회원과 기록은 지우거나 바꾸지 않습니다. 다시 실행해도 안전합니다.
begin;

create table if not exists public.likes (
  giver uuid not null references public.profiles on delete cascade,
  receiver uuid not null,
  week_start date not null,
  created_at timestamptz not null default now(),
  primary key (giver, receiver, week_start),
  check (giver <> receiver),
  foreign key (receiver, week_start) references public.records (user_id, week_start) on delete cascade  -- 기록이 지워지면 하트도 지워짐
);
create index if not exists likes_receiver on public.likes (receiver, week_start);
alter table public.likes enable row level security;  -- 정책 없음: 아래 함수로만 읽고 쓸 수 있음
revoke all on public.likes from public, anon, authenticated;

-- 하트 주기(true) / 취소(false). 항상 '이번 주'에만 적용
create or replace function public.set_like(p_receiver uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); wk date := public.current_week();
begin
  if me is null then raise exception '로그인이 필요합니다'; end if;
  if me = p_receiver then raise exception '자기 자신에게는 하트를 줄 수 없습니다'; end if;
  if not p_on then
    delete from public.likes where giver = me and receiver = p_receiver and week_start = wk;
    return;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));  -- 동시에 눌러도 10개를 넘지 않게
  if not exists (select 1 from public.records where user_id = p_receiver and week_start = wk) then
    raise exception '이번 주에 인증한 회원에게만 하트를 줄 수 있습니다';
  end if;
  if exists (select 1 from public.likes where giver = me and receiver = p_receiver and week_start = wk) then return; end if;
  if (select count(*) from public.likes where giver = me and week_start = wk) >= 10 then
    raise exception '하트는 일주일에 10개까지 줄 수 있습니다';
  end if;
  insert into public.likes (giver, receiver, week_start) values (me, p_receiver, wk);
end $$;

-- 칭찬의 광장: 이번 주에 인증한 회원
create or replace function public.plaza()
returns table (user_id uuid, nickname text, km numeric, elevation int, hearts bigint, liked boolean)
language sql stable security definer set search_path = '' as $$
  select r.user_id, p.nickname, r.distance_km, r.elevation_m, count(l.giver), coalesce(bool_or(l.giver = auth.uid()), false)
  from public.records r join public.profiles p on p.id = r.user_id
  left join public.likes l on l.receiver = r.user_id and l.week_start = r.week_start
  where auth.uid() is not null and r.week_start = public.current_week()
  group by r.user_id, p.nickname, r.distance_km, r.elevation_m
$$;

-- 새 랭킹. 2027-01-04 주부터 인증점수 30점 + 하트, 그 전 주는 인증점수 100점
create or replace function public.rankings(p_from date, p_to date)
returns table (nickname text, uploads bigint, km numeric, elevation bigint, cert bigint, hearts bigint)
language sql stable security definer set search_path = '' as $$
  with r as (
    select user_id, count(*) n, sum(distance_km) km, sum(elevation_m) m,
      sum(case when week_start >= date '2027-01-04' then 30 else 100 end) cert
    from public.records where week_start + 3 >= p_from and week_start + 3 < p_to group by user_id
  ), h as (
    select u.user_id, count(*) n from public.likes l cross join lateral (values (l.giver), (l.receiver)) u(user_id)
    where l.week_start >= date '2027-01-04' and l.week_start + 3 >= p_from and l.week_start + 3 < p_to group by u.user_id
  )
  select p.nickname, coalesce(r.n, 0), coalesce(r.km, 0), coalesce(r.m, 0)::bigint, coalesce(r.cert, 0)::bigint, coalesce(h.n, 0)
  from r full join h on h.user_id = r.user_id join public.profiles p on p.id = coalesce(r.user_id, h.user_id)
  where auth.uid() is not null
$$;

-- 엑셀 다운로드용: 회원별·주별 하트 (관리자만)
create or replace function public.admin_hearts()
returns table (user_id uuid, nickname text, week_start date, given bigint, received bigint)
language sql stable security definer set search_path = '' as $$
  select u.user_id, p.nickname, l.week_start, sum(u.g)::bigint, sum(1 - u.g)::bigint
  from public.likes l cross join lateral (values (l.giver, 1), (l.receiver, 0)) u(user_id, g)
  join public.profiles p on p.id = u.user_id
  where public.is_admin() group by u.user_id, p.nickname, l.week_start
$$;

revoke execute on function public.set_like(uuid, boolean), public.plaza(), public.rankings(date, date), public.admin_hearts() from public, anon;
grant execute on function public.set_like(uuid, boolean), public.plaza(), public.rankings(date, date), public.admin_hearts() to authenticated;

commit;
notify pgrst, 'reload schema';  -- 앱이 새 기능을 바로 찾게 함
select '마을 업데이트 완료' as 결과;
