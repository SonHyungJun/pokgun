-- '마일리지의 제왕' 색 업데이트: 저지 고르기, 저지와 자전거와 헬멧의 색 통일(노랑을 뺀 무지개 순서와 흰색). level.sql을 실행한 뒤 한 번 실행합니다.
-- 회원, 기록, 점수, 하트는 바꾸지 않습니다. 없어지는 색(검정, 노랑, 민트, 황금)을 고른 장비만 빨강으로 바뀌고, 흰색은 레벨 60부터 보입니다. 다시 실행해도 안전합니다.
begin;

alter table public.looks add column if not exists shirt text not null default 'red' constraint looks_shirt_colors check (shirt in ('red', 'orange', 'green', 'blue', 'navy', 'purple', 'white'));
alter table public.looks drop constraint if exists looks_bike_colors, drop constraint if exists looks_helmet_colors;
update public.looks set bike = 'red' where bike not in ('red', 'orange', 'green', 'blue', 'navy', 'purple', 'white');
update public.looks set helmet = 'red' where helmet not in ('red', 'orange', 'green', 'blue', 'navy', 'purple', 'white');
alter table public.looks alter column bike set default 'red', alter column helmet set default 'red',
  add constraint looks_bike_colors check (bike in ('red', 'orange', 'green', 'blue', 'navy', 'purple', 'white')),
  add constraint looks_helmet_colors check (helmet in ('red', 'orange', 'green', 'blue', 'navy', 'purple', 'white'));

-- 저지, 자전거, 헬멧 색이 열리는 레벨. 챔피언 저지(노랑, 물방울, 분홍)는 고를 수 없음
create or replace function public.color_level(p_color text) returns int language sql immutable set search_path = '' as $$
  select case p_color when 'red' then 0 when 'orange' then 10 when 'green' then 20 when 'blue' then 30 when 'navy' then 40 when 'purple' then 50 when 'white' then 60 end
$$;

-- 모든 회원의 레벨, 꾸미기, 지난주 챔피언 저지. 돌려주는 칸이 늘어 지웠다 다시 만든다
drop function if exists public.riders();
create function public.riders()
returns table (user_id uuid, nickname text, points numeric, level int, bike text, helmet text, flag boolean, wheel boolean, cape boolean,
  jerseys text[], last_points numeric, last_elevation bigint, last_hearts bigint, shirt text)
language sql stable security definer set search_path = '' as $$
  with a as (select m.user_id, m.points, floor(m.points / 100)::int lv from public.member_points(null) m),
  w as (select * from public.member_points(public.current_week() - 7)),
  t as (select max(w.points) p, max(w.elevation) e, max(w.received) h from w)
  select a.user_id, p.nickname, a.points, a.lv,
    -- 기록이 지워져 레벨이 내려가면 그 레벨의 꾸미기도 벗는다
    case when a.lv >= public.color_level(l.bike) then l.bike else 'red' end,
    case when a.lv >= public.color_level(l.helmet) then l.helmet else 'red' end,
    coalesce(l.flag, false) and a.lv >= 20, coalesce(l.wheel, false) and a.lv >= 30, coalesce(l.cape, false) and a.lv >= 100,
    array_remove(array[
      case when w.points > 0 and w.points = t.p then 'yellow' end,
      case when w.elevation > 0 and w.elevation = t.e then 'polka' end,
      case when w.received > 0 and w.received = t.h then 'pink' end], null),
    w.points, w.elevation, w.received,
    case when a.lv >= public.color_level(l.shirt) then l.shirt else 'red' end
  from a join public.profiles p on p.id = a.user_id join w on w.user_id = a.user_id cross join t
  left join public.looks l on l.user_id = a.user_id
  where auth.uid() is not null
$$;

-- 꾸미기 고르기. 아직 열리지 않은 것은 막음. 저지를 보내지 않는 예전 앱에서는 고른 저지를 그대로 둠
drop function if exists public.set_look(text, text, boolean, boolean, boolean);
create or replace function public.set_look(p_bike text, p_helmet text, p_flag boolean, p_wheel boolean, p_cape boolean, p_shirt text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare lv int;
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
  select floor(m.points / 100)::int into lv from public.member_points(null) m where m.user_id = auth.uid();
  if lv is null then raise exception '회원을 찾을 수 없습니다'; end if;
  if public.color_level(p_bike) is null or public.color_level(p_helmet) is null or (p_shirt is not null and public.color_level(p_shirt) is null) then raise exception '없는 색입니다'; end if;
  if lv < greatest(public.color_level(p_bike), public.color_level(p_helmet), public.color_level(p_shirt),
      case when p_flag then 20 else 0 end, case when p_wheel then 30 else 0 end, case when p_cape then 100 else 0 end) then
    raise exception '아직 열리지 않은 꾸미기입니다';
  end if;
  insert into public.looks as l (user_id, bike, helmet, flag, wheel, cape, shirt) values (auth.uid(), p_bike, p_helmet, p_flag, p_wheel, p_cape, coalesce(p_shirt, 'red'))
  on conflict (user_id) do update set bike = excluded.bike, helmet = excluded.helmet, flag = excluded.flag, wheel = excluded.wheel, cape = excluded.cape, shirt = coalesce(p_shirt, l.shirt);
end $$;

revoke execute on function public.color_level(text) from public, anon, authenticated;
revoke execute on function public.riders(), public.set_look(text, text, boolean, boolean, boolean, text) from public, anon;
grant execute on function public.riders(), public.set_look(text, text, boolean, boolean, boolean, text) to authenticated;

commit;
notify pgrst, 'reload schema';  -- 앱이 새 기능을 바로 찾게 함
select '저지 업데이트 완료' as 결과;
