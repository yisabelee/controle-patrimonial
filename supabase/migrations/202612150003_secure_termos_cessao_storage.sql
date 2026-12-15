-- Alinha o armazenamento de Termos de Cessão ao bucket privado usado pelo Lovable Cloud.
-- A leitura autenticada permite gerar URLs assinadas para usuários do sistema.
-- Upload, atualização e exclusão continuam restritos ao administrador autorizado.

update storage.buckets
set public = false,
    file_size_limit = 20971520,
    allowed_mime_types = array['application/pdf']
where id = 'termos-cessao';

-- Remove a política de leitura pública criada na migração inicial.
drop policy if exists termos_cessao_arquivos_leitura on storage.objects;

-- URLs assinadas são emitidas apenas para usuários autenticados do sistema.
drop policy if exists termos_cessao_arquivos_leitura_autenticada on storage.objects;
create policy termos_cessao_arquivos_leitura_autenticada
  on storage.objects for select to authenticated
  using (bucket_id = 'termos-cessao');

-- Reforça as políticas de escrita do bucket, sem ampliar privilégios.
drop policy if exists termos_cessao_arquivos_insercao_admin on storage.objects;
drop policy if exists termos_cessao_arquivos_insercao_permissao on storage.objects;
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

drop policy if exists termos_cessao_arquivos_atualizacao_admin on storage.objects;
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

drop policy if exists termos_cessao_arquivos_exclusao_admin on storage.objects;
drop policy if exists termos_cessao_arquivos_exclusao_permissao on storage.objects;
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
