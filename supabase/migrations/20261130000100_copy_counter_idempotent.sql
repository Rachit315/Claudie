-- Make add_copies() exactly-once: every batch carries a client-generated UUID.
-- A batch that was already applied (a retry after a lost response, a resend
-- after the page closed mid-request) is acknowledged without counting twice.

create table if not exists public.copy_batches (
  id         uuid primary key,
  n          integer     not null,
  created_at timestamptz not null default now()
);
create index if not exists copy_batches_created_at_idx on public.copy_batches (created_at);
alter table public.copy_batches enable row level security; -- no policies: functions only

drop function if exists public.add_copies(integer);

create or replace function public.add_copies(n integer default 1, batch uuid default null)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_total bigint;
  fresh     integer;
begin
  if n is null or n < 1 or n > 50 then
    raise exception 'add_copies: n must be between 1 and 50, got %', n using errcode = '22023';
  end if;

  if batch is not null then
    insert into public.copy_batches (id, n) values (batch, n) on conflict (id) do nothing;
    get diagnostics fresh = row_count;
    if fresh = 0 then
      -- already counted: just report the current total
      select total into new_total from public.copy_counter where id = 1;
      return new_total;
    end if;
    -- batch ids only need to outlive client retries; keep a week
    delete from public.copy_batches where created_at < now() - interval '7 days';
  end if;

  update public.copy_counter
     set total = total + n, updated_at = now()
   where id = 1
  returning total into new_total;
  return new_total;
end;
$$;

revoke all on function public.add_copies(integer, uuid) from public;
grant execute on function public.add_copies(integer, uuid) to anon, authenticated;
