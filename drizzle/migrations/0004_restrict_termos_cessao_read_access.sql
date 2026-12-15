DROP POLICY IF EXISTS termos_cessao_leitura ON public.termos_cessao;
CREATE POLICY termos_cessao_leitura ON public.termos_cessao
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) IS NOT NULL);

REVOKE SELECT ON public.termos_cessao FROM anon;

DROP POLICY IF EXISTS termos_cessao_arquivos_leitura ON storage.objects;
CREATE POLICY termos_cessao_arquivos_leitura ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'termos-cessao'
    AND (select auth.uid()) IS NOT NULL
  );