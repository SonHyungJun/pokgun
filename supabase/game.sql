-- '안장 위의 제왕' 3차 업데이트: 미니게임 월간랭킹. level.sql을 실행한 뒤 한 번 실행합니다.
-- 회원과 라이딩 기록은 건드리지 않습니다. 다시 실행해도 안전합니다.
-- 회원마다 이번 달 최고 점수 한 줄만 저장합니다. 달이 바뀌면(한국 시간 1일 0시) 지난달 점수는 순위에서 빠지고, 그달 첫 게임 때 지워집니다.
begin;

create table if not exists public.game_scores (
  user_id uuid primary key references public.profiles on delete cascade,
  month date not null,
  points int not null check (points between 0 and 72000),
  at timestamptz not null default now()
);
alter table public.game_scores enable row level security;  -- 정책 없음: 아래 함수로만 읽고 쓸 수 있음
revoke all on public.game_scores from public, anon, authenticated;

create or replace function public.game_month() returns date language sql stable set search_path = '' as
$$ select date_trunc('month', now() at time zone 'Asia/Seoul')::date $$;

-- 한 판이 끝났을 때. 이번 달 최고 점수보다 높을 때만 바뀐다. 1초에 20점을 넘을 수 없으므로 그보다 큰 점수는 막는다
create or replace function public.save_game(p_points int, p_seconds numeric) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception '로그인이 필요합니다'; end if;
  if p_points is null or p_seconds is null or p_points < 0 or p_seconds < 0 or p_seconds > 3600 or p_points > p_seconds * 20 + 1 then raise exception '점수가 올바르지 않습니다'; end if;
  delete from public.game_scores where month <> public.game_month();
  insert into public.game_scores as g (user_id, month, points) values (auth.uid(), public.game_month(), p_points)
  on conflict (user_id) do update set points = excluded.points, at = now() where excluded.points > g.points;
end $$;

-- 이번 달 순위. 점수가 같으면 같은 순위
create or replace function public.game_ranking()
returns table (place bigint, nickname text, points int, mine boolean)
language sql stable security definer set search_path = '' as $$
  select rank() over (order by g.points desc), p.nickname, g.points, g.user_id = auth.uid()
  from public.game_scores g join public.profiles p on p.id = g.user_id
  where g.month = public.game_month() and auth.uid() is not null
  order by g.points desc, g.at
$$;

revoke execute on function public.game_month() from public, anon, authenticated;
revoke execute on function public.save_game(int, numeric), public.game_ranking() from public, anon;
grant execute on function public.save_game(int, numeric), public.game_ranking() to authenticated;

commit;
notify pgrst, 'reload schema';  -- 앱이 새 기능을 바로 찾게 함
select '월간랭킹 준비 완료' as 결과;
