begin;
create schema if not exists datahub_private;
revoke all on schema datahub_private from public, anon, authenticated;
create table if not exists datahub_private.workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  snapshot jsonb not null check (octet_length(snapshot::text) <= 15000000),
  expires_at timestamptz not null default (now()+interval '7 days')
);
alter table datahub_private.workspaces enable row level security;
revoke all on datahub_private.workspaces from public, anon, authenticated;

-- No caller-supplied user ID. Only these functions can read or change a snapshot.
create or replace function public.datahub_workspace(operation text, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); result jsonb;
begin
  if uid is null then raise exception 'Login required'; end if;
  case operation
    when 'save' then
      insert into datahub_private.workspaces(owner_id,snapshot) values(uid,payload)
      on conflict(owner_id) do update set snapshot=excluded.snapshot,expires_at=excluded.expires_at;
    when 'load' then
      select snapshot into result from datahub_private.workspaces
      where owner_id=uid and expires_at>now();
    when 'delete' then
      delete from datahub_private.workspaces where owner_id=uid;
    else raise exception 'Invalid operation';
  end case;
  return result;
end $$;
revoke all on function public.datahub_workspace(text,jsonb) from public, anon;
grant execute on function public.datahub_workspace(text,jsonb) to authenticated;

create extension if not exists pg_cron;
select cron.schedule('datahub-expiry','*/15 * * * *',
  'delete from datahub_private.workspaces where expires_at <= now()');
commit;
