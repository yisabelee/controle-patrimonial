-- Módulo de Termos de Cessão da FAPDF.
-- Consulta disponível a visitantes; inclusão, edição e exclusão somente para a conta ADM autorizada.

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
  updated_at timestamptz not null default now(),
  constraint termos_cessao_numero_termo_unique unique (numero_termo)
);

create index if not exists termos_cessao_orgao_idx
  on public.termos_cessao (orgao_cessionario);
create index if not exists termos_cessao_vigencia_fim_idx
  on public.termos_cessao (vigencia_fim);

alter table public.termos_cessao enable row level security;
grant select on public.termos_cessao to anon, authenticated;
grant insert, update, delete on public.termos_cessao to authenticated;

create policy termos_cessao_leitura
  on public.termos_cessao for select to public
  using (true);

create policy termos_cessao_insercao_admin
  on public.termos_cessao as restrictive for insert to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_insercao_permissao
  on public.termos_cessao for insert to authenticated
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

create policy termos_cessao_atualizacao_admin
  on public.termos_cessao as restrictive for update to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  )
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_atualizacao_permissao
  on public.termos_cessao for update to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  )
  with check (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

create policy termos_cessao_exclusao_admin
  on public.termos_cessao as restrictive for delete to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_exclusao_permissao
  on public.termos_cessao for delete to authenticated
  using (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

-- Repositório de PDFs: leitura pública para consulta e escrita restrita ao ADM.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('termos-cessao', 'termos-cessao', true, 20971520, array['application/pdf'])
on conflict (id) do update
set public = true, file_size_limit = 20971520, allowed_mime_types = array['application/pdf'];

create policy termos_cessao_arquivos_leitura
  on storage.objects for select to public
  using (bucket_id = 'termos-cessao');

create policy termos_cessao_arquivos_insercao_admin
  on storage.objects as restrictive for insert to authenticated
  with check (
    bucket_id = 'termos-cessao'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_arquivos_insercao_permissao
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'termos-cessao'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

create policy termos_cessao_arquivos_atualizacao_admin
  on storage.objects as restrictive for update to authenticated
  using (
    bucket_id = 'termos-cessao'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  )
  with check (
    bucket_id = 'termos-cessao'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
create policy termos_cessao_arquivos_exclusao_admin
  on storage.objects as restrictive for delete to authenticated
  using (
    bucket_id = 'termos-cessao'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );

create policy termos_cessao_arquivos_exclusao_permissao
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'termos-cessao'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    and public.has_role('admin'::public.app_role, auth.uid())
  );
