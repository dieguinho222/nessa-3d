-- ATTENZIONE: dati pubblici, leggibili e modificabili da chiunque.
-- Tabella separata: non modifica i dati privati della versione precedente.
create table if not exists public.nessa_public_records (
 id uuid primary key default gen_random_uuid(),
 kind text not null check (kind in ('product','order','payment','expense','filament','recovery')),
 data jsonb not null,
 created_at timestamptz not null default now()
);
alter table public.nessa_public_records enable row level security;
grant select,insert,update,delete on public.nessa_public_records to anon, authenticated;
drop policy if exists public_access on public.nessa_public_records;
create policy public_access on public.nessa_public_records for all to anon, authenticated using (true) with check (true);
