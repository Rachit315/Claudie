-- Unique-visitor counter for the nav pill.
-- Each browser keeps a random UUID in localStorage and sends it on every visit.
-- A visitor id is counted once, ever; repeat visits just read the total.
-- The browser never touches the tables: only the two functions below.

create table if not exists public.site_visitors (
  id         uuid primary key,
  first_seen timestamptz not null default now()
);
alter table public.site_visitors enable row level security; -- no policies: functions only

-- running total, so reads never need count(*)
create table if not exists public.visitor_counter (
  id         smallint primary key default 1 check (id = 1),
  total      bigint      not null default 0,
  updated_at timestamptz not null default now()
);
insert into public.visitor_counter (id, total) values (1, 0) on conflict (id) do nothing;
alter table public.visitor_counter enable row level security;

create or replace function public.register_visit(visitor uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  fresh     integer;
  new_total bigint;
begin
  if visitor is null then
    raise exception 'register_visit: visitor id is required' using errcode = '22023';
  end if;

  insert into public.site_visitors (id) values (visitor) on conflict (id) do nothing;
  get diagnostics fresh = row_count;

  if fresh = 1 then
    update public.visitor_counter
       set total = total + 1, updated_at = now()
     where id = 1
    returning total into new_total;
  else
    select total into new_total from public.visitor_counter where id = 1;
  end if;
  return new_total;
end;
$$;

create or replace function public.get_visitor_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select total from public.visitor_counter where id = 1;
$$;

revoke all on function public.register_visit(uuid) from public;
revoke all on function public.get_visitor_count() from public;
grant execute on function public.register_visit(uuid) to anon, authenticated;
grant execute on function public.get_visitor_count() to anon, authenticated;
