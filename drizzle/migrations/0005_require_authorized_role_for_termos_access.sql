REVOKE EXECUTE ON FUNCTION public.pode_conferir(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pode_conferir(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS termos_cessao_leitura ON public.termos_cessao;
CREATE POLICY termos_cessao_leitura ON public.termos_cessao
  FOR SELECT
  TO authenticated
  USING ((select public.pode_conferir((select auth.uid()))));

DROP POLICY IF EXISTS termos_cessao_arquivos_leitura ON storage.objects;
CREATE POLICY termos_cessao_arquivos_leitura ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'termos-cessao'
    AND (select public.pode_conferir((select auth.uid())))
  );