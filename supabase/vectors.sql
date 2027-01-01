begin;
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
set local search_path = pg_catalog, extensions, public;
create table if not exists datahub_private.vectors (
 owner_id uuid references datahub_private.workspaces(owner_id) on delete cascade,
 position integer check(position between 0 and 95),
 embedding vector(384) not null,
 primary key(owner_id, position)
);
create table if not exists datahub_private.embed_usage (
 scope text primary key, used integer not null, day date not null
);
alter table datahub_private.vectors enable row level security;
alter table datahub_private.embed_usage enable row level security;
revoke all on datahub_private.vectors,datahub_private.embed_usage from public,anon,authenticated;

-- Count each batch before calling Cloudflare. Limit 200 batches/day across the app and 40 per user.
create or replace function public.datahub_embed_budget() returns boolean
language plpgsql security definer set search_path='' as $$
declare who text := auth.uid()::text; k text; n integer;
begin
 if who is null then raise exception 'Login required'; end if;
 foreach k in array array[who,'all'] loop
 insert into datahub_private.embed_usage as u values(k,1,current_date)
 on conflict(scope) do update set used=case when u.day=current_date then u.used+1 else 1 end, day=current_date returning used into n;
 if n>(case when k='all' then 200 else 40 end) then return false; end if;
 end loop;
 return true;
end $$;

-- The workspace and its index change in one transaction.
create or replace function datahub_private.store_vectors() returns trigger
language plpgsql set search_path=pg_catalog,extensions,public as $$
begin
 delete from datahub_private.vectors where owner_id=new.owner_id;
 insert into datahub_private.vectors
 select new.owner_id, ord-1, v::text::vector(384)
 from jsonb_array_elements(new.snapshot->'embeddings') with ordinality as e(v,ord);
 return new;
end $$;
create or replace trigger datahub_store_vectors after insert or update on datahub_private.workspaces
for each row execute function datahub_private.store_vectors();

create or replace function public.datahub_match(version_id text, query_embedding text)
returns table(slot integer, similarity double precision)
language sql stable security definer set search_path=pg_catalog,extensions,public as $$
 select v.position, 1-(v.embedding <=> query_embedding::vector(384))
 from datahub_private.vectors v join datahub_private.workspaces w using(owner_id)
 where v.owner_id=auth.uid() and w.expires_at>now() and w.snapshot->>'vectorId'=version_id
 order by 2 desc
$$;
revoke all on function public.datahub_match(text,text),public.datahub_embed_budget() from public,anon;
grant execute on function public.datahub_match(text,text),public.datahub_embed_budget() to authenticated;
commit;
