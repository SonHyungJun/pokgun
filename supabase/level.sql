-- '마일리지의 제왕' 2차 업데이트: 레벨, 챔피언 저지, 지구종주. village.sql을 실행한 뒤 한 번 실행합니다.
-- 회원과 기록은 지우거나 바꾸지 않습니다. 다시 실행해도 안전합니다.
-- 레벨, 저지, 거리는 저장하지 않고 기록에서 그때그때 계산합니다. 새로 저장하는 것은 회원마다 고른 꾸미기 한 줄뿐입니다.
begin;

create table if not exists public.looks (
  user_id uuid primary key references public.profiles on delete cascade,
  bike text not null default 'black' constraint looks_bike_colors check (bike in ('black', 'red', 'orange', 'yellow', 'mint', 'white', 'gold')),
  helmet text not null default 'black' constraint looks_helmet_colors check (helmet in ('black', 'red', 'orange', 'yellow', 'mint', 'white', 'gold')),
  flag boolean not null default false,
  wheel boolean not null default false,
  cape boolean not null default false
);
-- 처음 버전(흰색이 기본)을 쓰던 앱이면 색 규칙을 새것으로 바꾼다. 흰색과 파란색은 검정으로 돌아가고, 두 번 실행해도 한 번만 바뀐다
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'looks_bike_colors' and conrelid = 'public.looks'::regclass) then
    alter table public.looks drop constraint looks_bike_check, drop constraint looks_helmet_check;
    update public.looks set bike = case when bike in ('white', 'blue') then 'black' else bike end, helmet = case when helmet in ('white', 'blue') then 'black' else helmet end;
    alter table public.looks alter column bike set default 'black', alter column helmet set default 'black',
      add constraint looks_bike_colors check (bike in ('black', 'red', 'orange', 'yellow', 'mint', 'white', 'gold')),
      add constraint looks_helmet_colors check (helmet in ('black', 'red', 'orange', 'yellow', 'mint', 'white', 'gold'));
  end if;
end $$;
-- 자전거와 헬멧 색이 열리는 레벨
create or replace function public.color_level(p_color text) returns int language sql immutable set search_path = '' as $$
  select case p_color when 'black' then 0 when 'red' then 10 when 'orange' then 20 when 'yellow' then 30 when 'mint' then 40 when 'white' then 50 when 'gold' then 60 end
$$;
alter table public.looks enable row level security;  -- 정책 없음: 아래 함수로만 읽고 쓸 수 있음
revoke all on public.looks from public, anon, authenticated;

-- 회원별 점수. p_week를 주면 그 주만, null이면 첫 기록부터 전부. 앱에서는 직접 부를 수 없음
create or replace function public.member_points(p_week date)
returns table (user_id uuid, points numeric, elevation bigint, received bigint)
language sql stable security definer set search_path = '' as $$
  select p.id, round(coalesce(r.s, 0) + coalesce(h.n, 0), 1), coalesce(r.m, 0)::bigint, coalesce(g.n, 0)::bigint
  from public.profiles p
  left join (
    select x.user_id, sum(case when x.week_start >= date '2027-01-04' then 30 else 100 end + x.distance_km + x.elevation_m / 20.0) s, sum(x.elevation_m) m
    from public.records x where p_week is null or x.week_start = p_week group by x.user_id
  ) r on r.user_id = p.id
  left join (
    select u.id, count(*) n from public.likes l cross join lateral (values (l.giver), (l.receiver)) u(id)
    where l.week_start >= date '2027-01-04' and (p_week is null or l.week_start = p_week) group by u.id
  ) h on h.id = p.id
  left join (
    select l.receiver, count(*) n from public.likes l where p_week is null or l.week_start = p_week group by l.receiver
  ) g on g.receiver = p.id
$$;

-- 모든 회원의 레벨, 꾸미기, 지난주 챔피언 저지. 레벨 = 전체 점수 / 100
create or replace function public.riders()
returns table (user_id uuid, nickname text, points numeric, level int, bike text, helmet text, flag boolean, wheel boolean, cape boolean,
  jerseys text[], last_points numeric, last_elevation bigint, last_hearts bigint)
language sql stable security definer set search_path = '' as $$
  with a as (select m.user_id, m.points, floor(m.points / 100)::int lv from public.member_points(null) m),
  w as (select * from public.member_points(public.current_week() - 7)),
  t as (select max(w.points) p, max(w.elevation) e, max(w.received) h from w)
  select a.user_id, p.nickname, a.points, a.lv,
    -- 기록이 지워져 레벨이 내려가면 그 레벨의 꾸미기도 벗는다
    case when a.lv >= public.color_level(l.bike) then l.bike else 'black' end,
    case when a.lv >= public.color_level(l.helmet) then l.helmet else 'black' end,
    coalesce(l.flag, false) and a.lv >= 20, coalesce(l.wheel, false) and a.lv >= 30, coalesce(l.cape, false) and a.lv >= 100,
    array_remove(array[
      case when w.points > 0 and w.points = t.p then 'yellow' end,
      case when w.elevation > 0 and w.elevation = t.e then 'polka' end,
      case when w.received > 0 and w.received = t.h then 'pink' end], null),
    w.points, w.elevation, w.received
  from a join public.profiles p on p.id = a.user_id join w on w.user_id = a.user_id cross join t
  left join public.looks l on l.user_id = a.user_id
  where auth.uid() is not null
$$;

-- 꾸미기 고르기. 아직 열리지 않은 것은 막음
create or replace function public.set_look(p_bike text, p_helmet text, p_flag boolean, p_wheel boolean, p_cape boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare lv int;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
  select floor(m.points / 100)::int into lv from public.member_points(null) m where m.user_id = auth.uid();
  if lv is null then raise exception '회원을 찾을 수 없습니다'; end if;
  if public.color_level(p_bike) is null or public.color_level(p_helmet) is null then raise exception '없는 색입니다'; end if;
  if lv < greatest(public.color_level(p_bike), public.color_level(p_helmet),
      case when p_flag then 20 else 0 end, case when p_wheel then 30 else 0 end, case when p_cape then 100 else 0 end) then
    raise exception '아직 열리지 않은 꾸미기입니다';
  end if;
  insert into public.looks values (auth.uid(), p_bike, p_helmet, p_flag, p_wheel, p_cape)
  on conflict (user_id) do update set bike = excluded.bike, helmet = excluded.helmet, flag = excluded.flag, wheel = excluded.wheel, cape = excluded.cape;
end $$;

-- 지구종주: 모든 회원이 지금까지 달린 거리의 합
create or replace function public.journey()
returns table (total_km numeric, week_km numeric, my_km numeric)
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(r.distance_km), 0), coalesce(sum(r.distance_km) filter (where r.week_start = public.current_week()), 0),
    coalesce(sum(r.distance_km) filter (where r.week_start = public.current_week() and r.user_id = auth.uid()), 0)
  from public.records r having auth.uid() is not null
$$;

revoke execute on function public.member_points(date), public.color_level(text) from public, anon, authenticated;
revoke execute on function public.riders(), public.set_look(text, text, boolean, boolean, boolean), public.journey() from public, anon;
grant execute on function public.riders(), public.set_look(text, text, boolean, boolean, boolean), public.journey() to authenticated;

commit;
notify pgrst, 'reload schema';  -- 앱이 새 기능을 바로 찾게 함
select '색 업데이트 완료' as 결과;
