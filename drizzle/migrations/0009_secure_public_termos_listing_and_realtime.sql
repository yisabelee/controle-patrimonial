CREATE OR REPLACE FUNCTION public.listar_termos_cessao()
RETURNS TABLE (
  id uuid,
  numero_termo text,
  orgao_cessionario text,
  localizacao_atual text,
  processo_sei text,
  data_assinatura date,
  vigencia_inicio date,
  vigencia_fim date,
  observacoes text,
  arquivo_path text,
  arquivo_nome text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH perfil AS (
    SELECT
      (
        lower(coalesce(((select auth.jwt()) ->> 'email'), '')) = 'lopesyasmin690@gmail.com'
        AND EXISTS (
          SELECT 1
          FROM public.user_roles ur
          WHERE ur.user_id = (select auth.uid())
            AND ur.role = 'admin'::public.app_role
        )
      ) AS administrador,
      EXISTS (
        SELECT 1
        FROM public.user_roles ur
        WHERE ur.user_id = (select auth.uid())
          AND ur.role IN ('admin'::public.app_role, 'conferente'::public.app_role)
      ) AS pode_abrir_pdf
  )
  SELECT
    t.id,
    t.numero_termo,
    t.orgao_cessionario,
    t.localizacao_atual,
    CASE WHEN perfil.administrador THEN t.processo_sei ELSE NULL::text END,
    t.data_assinatura,
    t.vigencia_inicio,
    t.vigencia_fim,
    t.observacoes,
    CASE WHEN perfil.pode_abrir_pdf THEN t.arquivo_path ELSE NULL::text END,
    CASE WHEN perfil.pode_abrir_pdf THEN t.arquivo_nome ELSE NULL::text END,
    t.created_at
  FROM public.termos_cessao t
  CROSS JOIN perfil
  ORDER BY t.created_at DESC, t.id ASC;
$$;

REVOKE ALL ON FUNCTION public.listar_termos_cessao() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.listar_termos_cessao() TO anon, authenticated, service_role;

DROP POLICY IF EXISTS termos_cessao_leitura ON public.termos_cessao;
CREATE POLICY termos_cessao_leitura
  ON public.termos_cessao
  FOR SELECT
  TO authenticated
  USING (
    lower(coalesce(((select auth.jwt()) ->> 'email'), '')) = 'lopesyasmin690@gmail.com'
    AND (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

CREATE OR REPLACE FUNCTION public.avisar_atualizacao_termos()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  mudou boolean := false;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT EXISTS (SELECT 1 FROM new_rows) INTO mudou;
  ELSIF TG_OP = 'UPDATE' THEN
    SELECT (EXISTS (SELECT 1 FROM new_rows) OR EXISTS (SELECT 1 FROM old_rows)) INTO mudou;
  ELSIF TG_OP = 'DELETE' THEN
    SELECT EXISTS (SELECT 1 FROM old_rows) INTO mudou;
  END IF;

  IF mudou THEN
    PERFORM realtime.send(
      jsonb_build_object('event', 'termos_atualizados'),
      'termos_atualizados',
      'termos-cessao',
      true
    );
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.avisar_atualizacao_termos() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER termos_cessao_avisar_insert
AFTER INSERT ON public.termos_cessao
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.avisar_atualizacao_termos();

CREATE TRIGGER termos_cessao_avisar_update
AFTER UPDATE ON public.termos_cessao
REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.avisar_atualizacao_termos();

CREATE TRIGGER termos_cessao_avisar_delete
AFTER DELETE ON public.termos_cessao
REFERENCING OLD TABLE AS old_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.avisar_atualizacao_termos();

CREATE TRIGGER termos_vinculos_avisar_insert
AFTER INSERT ON public.termos_cessao_patrimonios
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.avisar_atualizacao_termos();

CREATE TRIGGER termos_vinculos_avisar_update
AFTER UPDATE ON public.termos_cessao_patrimonios
REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.avisar_atualizacao_termos();

CREATE TRIGGER termos_vinculos_avisar_delete
AFTER DELETE ON public.termos_cessao_patrimonios
REFERENCING OLD TABLE AS old_rows
FOR EACH STATEMENT EXECUTE FUNCTION public.avisar_atualizacao_termos();

DROP POLICY IF EXISTS "visitantes acompanham termos" ON realtime.messages;
CREATE POLICY "visitantes acompanham termos"
  ON realtime.messages
  FOR SELECT
  TO anon, authenticated
  USING (realtime.topic() = 'termos-cessao');