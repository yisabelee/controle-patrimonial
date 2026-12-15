DROP POLICY termos_cessao_patrimonios_insercao ON public.termos_cessao_patrimonios;
CREATE POLICY termos_cessao_patrimonios_insercao
  ON public.termos_cessao_patrimonios FOR INSERT TO authenticated
  WITH CHECK (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

DROP POLICY termos_cessao_patrimonios_atualizacao ON public.termos_cessao_patrimonios;
CREATE POLICY termos_cessao_patrimonios_atualizacao
  ON public.termos_cessao_patrimonios FOR UPDATE TO authenticated
  USING (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  )
  WITH CHECK (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

DROP POLICY termos_cessao_patrimonios_exclusao ON public.termos_cessao_patrimonios;
CREATE POLICY termos_cessao_patrimonios_exclusao
  ON public.termos_cessao_patrimonios FOR DELETE TO authenticated
  USING (
    lower(coalesce((select auth.jwt()) ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );