-- Global "stickers copied" counter for Claudie.
-- One row, changed only through add_copies(): an atomic `total = total + n`,
-- so any number of simultaneous visitors can never overwrite each other.

create table if not exists public.copy_counter (
  id         smallint primary key default 1 check (id = 1),  -- exactly one row
  total      bigint      not null default 0 check (total >= 0),
  updated_at timestamptz not null default now()
);

insert into public.copy_counter (id, total) values (1, 0) on conflict (id) do nothing;

-- RLS on with no policies: the public (anon) key cannot read or write the
-- table directly. The two functions below are the only way in.
alter table public.copy_counter enable row level security;

create or replace function public.add_copies(n integer default 1)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_total bigint;
begin
  -- a browser batches rapid copies; anything larger than this is not a person
  if n is null or n < 1 or n > 50 then
    raise exception 'add_copies: n must be between 1 and 50, got %', n using errcode = '22023';
  end if;
  update public.copy_counter
     set total = total + n, updated_at = now()
   where id = 1
  returning total into new_total;
  return new_total;
end;
$$;

create or replace function public.get_copy_count()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select total from public.copy_counter where id = 1;
$$;

revoke all on function public.add_copies(integer) from public;
revoke all on function public.get_copy_count() from public;
grant execute on function public.add_copies(integer) to anon, authenticated;
grant execute on function public.get_copy_count() to anon, authenticated;
