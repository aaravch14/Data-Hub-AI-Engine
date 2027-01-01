-- Shared demonstration catalog. Only put information here that every signed-in user may read.
begin;
create table if not exists public.datahub_catalog (
  code text primary key check(length(code) between 1 and 40),
  topic text not null check(length(topic) between 1 and 100),
  detail text not null check(length(detail) between 1 and 500)
);
alter table public.datahub_catalog enable row level security;
revoke all on public.datahub_catalog from public, anon, authenticated;
grant select on public.datahub_catalog to authenticated;
drop policy if exists catalog_read on public.datahub_catalog;
create policy catalog_read on public.datahub_catalog for select to authenticated using (true);
insert into public.datahub_catalog(code,topic,detail) values
 ('LIB-12','Amber Box','The Amber Box recovery desk is in Cedar Hall, room 204.'),
 ('ADM-07','Blue Box','The Blue Box recovery desk is in Maple Hall, room 105.'),
 ('FIN-09','Green Box','The Green Box recovery desk is in Pine Hall, room 301.')
on conflict (code) do nothing;
commit;
