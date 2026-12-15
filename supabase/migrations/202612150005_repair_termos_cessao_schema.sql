-- Reparo idempotente do módulo Termos de Cessão.
-- Garante as tabelas, colunas de consulta e leitura pública utilizadas pela aplicação.

create table if not exists public.termos_cessao (
  id uuid primary key default gen_random_uuid(),
  numero_termo text not null,
  orgao_cessionario text not null,
  processo_sei text,
  data_assinatura date,
  vigencia_inicio date,
  vigencia_fim date,
  observacoes text,
  arquivo_path text,
  arquivo_nome text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.termos_cessao
  add column if not exists numero_termo text,
  add column if not exists orgao_cessionario text,
  add column if not exists processo_sei text,
  add column if not exists localizacao_atual text,
  add column if not exists data_assinatura date,
  add column if not exists vigencia_inicio date,
  add column if not exists vigencia_fim date,
  add column if not exists observacoes text,
  add column if not exists arquivo_path text,
  add column if not exists arquivo_nome text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists termos_cessao_numero_termo_unique_idx
  on public.termos_cessao (numero_termo)
  where numero_termo is not null;
create index if not exists termos_cessao_orgao_idx
  on public.termos_cessao (orgao_cessionario);
create index if not exists termos_cessao_vigencia_fim_idx
  on public.termos_cessao (vigencia_fim);

alter table public.termos_cessao enable row level security;
grant select on public.termos_cessao to anon, authenticated;
grant insert, update, delete on public.termos_cessao to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='termos_cessao' and policyname='termos_cessao_leitura') then
    create policy termos_cessao_leitura on public.termos_cessao for select to public using (true);
  end if;
end $$;

create table if not exists public.termos_cessao_patrimonios (
  id uuid primary key default gen_random_uuid(),
  termo_id uuid not null references public.termos_cessao(id) on delete cascade,
  patrimonio_id uuid not null references public.patrimonios(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint termos_cessao_patrimonios_patrimonio_unique unique (patrimonio_id),
  constraint termos_cessao_patrimonios_termo_patrimonio_unique unique (termo_id, patrimonio_id)
);
create index if not exists termos_cessao_patrimonios_termo_idx on public.termos_cessao_patrimonios (termo_id);
alter table public.termos_cessao_patrimonios enable row level security;
grant select on public.termos_cessao_patrimonios to anon, authenticated;
grant insert, update, delete on public.termos_cessao_patrimonios to authenticated;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='termos_cessao_patrimonios' and policyname='termos_cessao_patrimonios_leitura') then
    create policy termos_cessao_patrimonios_leitura on public.termos_cessao_patrimonios for select to public using (true);
  end if;
end $$;

do $$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='termos_cessao') then
      alter publication supabase_realtime add table public.termos_cessao;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='termos_cessao_patrimonios') then
      alter publication supabase_realtime add table public.termos_cessao_patrimonios;
    end if;
  end if;
end $$;
