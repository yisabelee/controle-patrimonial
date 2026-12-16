-- Garante que os Termos de Cessão e seus vínculos sejam consultáveis
-- por usuários autenticados e visitantes, sem ampliar permissões de escrita.
-- Inclusão, edição e exclusão permanecem restritas pelas políticas ADM existentes.

grant select on table public.termos_cessao to anon, authenticated;
grant select on table public.termos_cessao_patrimonios to anon, authenticated;

alter table public.termos_cessao enable row level security;
alter table public.termos_cessao_patrimonios enable row level security;

drop policy if exists termos_cessao_leitura on public.termos_cessao;
create policy termos_cessao_leitura
  on public.termos_cessao
  for select
  to anon, authenticated
  using (true);

drop policy if exists termos_cessao_patrimonios_leitura on public.termos_cessao_patrimonios;
create policy termos_cessao_patrimonios_leitura
  on public.termos_cessao_patrimonios
  for select
  to anon, authenticated
  using (true);

-- Solicita ao PostgREST a atualização do cache do esquema.
notify pgrst, 'reload schema';
