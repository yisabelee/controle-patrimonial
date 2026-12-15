-- Acrescenta a localização física atual dos bens vinculados a cada Termo de Cessão.
alter table public.termos_cessao
  add column if not exists localizacao_atual text;

comment on column public.termos_cessao.localizacao_atual is
  'Localização física atual dos bens abrangidos pelo termo, informada pelo administrador (ex.: sala 203, recepção, depósito).';
