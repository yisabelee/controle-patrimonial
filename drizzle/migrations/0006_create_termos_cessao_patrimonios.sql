CREATE TABLE public.termos_cessao_patrimonios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  termo_id uuid NOT NULL REFERENCES public.termos_cessao(id) ON DELETE CASCADE,
  patrimonio_id uuid NOT NULL REFERENCES public.patrimonios(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT termos_cessao_patrimonios_patrimonio_unique UNIQUE (patrimonio_id),
  CONSTRAINT termos_cessao_patrimonios_termo_patrimonio_unique UNIQUE (termo_id, patrimonio_id)
);

CREATE INDEX termos_cessao_patrimonios_termo_idx
  ON public.termos_cessao_patrimonios (termo_id);

GRANT SELECT ON public.termos_cessao_patrimonios TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.termos_cessao_patrimonios TO authenticated;
GRANT ALL ON public.termos_cessao_patrimonios TO service_role;

ALTER TABLE public.termos_cessao_patrimonios ENABLE ROW LEVEL SECURITY;

CREATE POLICY termos_cessao_patrimonios_leitura
  ON public.termos_cessao_patrimonios FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY termos_cessao_patrimonios_insercao
  ON public.termos_cessao_patrimonios FOR INSERT TO authenticated
  WITH CHECK (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );

CREATE POLICY termos_cessao_patrimonios_atualizacao
  ON public.termos_cessao_patrimonios FOR UPDATE TO authenticated
  USING (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  )
  WITH CHECK (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );

CREATE POLICY termos_cessao_patrimonios_exclusao
  ON public.termos_cessao_patrimonios FOR DELETE TO authenticated
  USING (
    lower(coalesce(auth.jwt() ->> 'email', '')) = 'lopesyasmin690@gmail.com'
    AND public.has_role(auth.uid(), 'admin'::public.app_role)
  );