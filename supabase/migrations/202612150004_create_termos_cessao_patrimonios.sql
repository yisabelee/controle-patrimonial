-- Relação dos bens patrimoniais vinculados a cada Termo de Cessão.
create table if not exists public.termos_cessao_patrimonios (
  id uuid primary key default gen_random_uuid(),
  termo_id uuid not null references public.termos_cessao(id) on delete cascade,
  patrimonio_id uuid not null references public.patrimonios(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint termos_cessao_patrimonios_patrimonio_unique unique (patrimonio_id),
  constraint termos_cessao_patrimonios_termo_patrimonio_unique unique (termo_id, patrimonio_id)
);

create index if not exists termos_cessao_patrimonios_termo_idx
  on public.termos_cessao_patrimonios (termo_id);

alter table public.termos_cessao_patrimonios enable row level security;
grant select on public.termos_cessao_patrimonios to anon, authenticated;
grant insert, update, delete on public.termos_cessao_patrimonios to authenticated;

create policy termos_cessao_patrimonios_leitura
  on public.termos_cessao_patrimonios for select to public
  using (true);

create policy termos_cessao_patrimonios_insercao_admin
  on public.termos_cessao_patrimonios as restrictive for insert to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_patrimonios_insercao_permissao
  on public.termos_cessao_patrimonios for insert to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

create policy termos_cessao_patrimonios_atualizacao_admin
  on public.termos_cessao_patrimonios as restrictive for update to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  )
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_patrimonios_atualizacao_permissao
  on public.termos_cessao_patrimonios for update to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  )
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

create policy termos_cessao_patrimonios_exclusao_admin
  on public.termos_cessao_patrimonios as restrictive for delete to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_patrimonios_exclusao_permissao
  on public.termos_cessao_patrimonios for delete to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
