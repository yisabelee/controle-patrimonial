import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const PAGINA = 1000;

export type Termo = {
  id: string;
  numero_termo: string;
  orgao_cessionario: string;
  localizacao_atual: string | null;
  processo_sei: string | null;
  data_assinatura: string | null;
  vigencia_inicio: string | null;
  vigencia_fim: string | null;
  observacoes: string | null;
  arquivo_path: string | null;
  arquivo_nome: string | null;
  created_at: string;
};

export type VinculoTermo = {
  termo_id: string;
  patrimonio_id: string;
};

/** A função do banco remove SEI e PDFs antes de responder a quem não tem acesso. */
export async function listarTermosCessao(): Promise<Termo[]> {
  const todos: Termo[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await supabase
      .rpc("listar_termos_cessao")
      .range(inicio, inicio + PAGINA - 1);
    if (error) throw error;
    const registros = data ?? [];
    todos.push(...registros);
    if (registros.length < PAGINA) break;
  }
  return todos;
}

export async function listarVinculosTermos(): Promise<VinculoTermo[]> {
  const todos: VinculoTermo[] = [];
  for (let inicio = 0; ; inicio += PAGINA) {
    const { data, error } = await supabase
      .from("termos_cessao_patrimonios")
      .select("termo_id, patrimonio_id")
      .order("termo_id")
      .order("patrimonio_id")
      .range(inicio, inicio + PAGINA - 1);
    if (error) throw error;
    const registros = data ?? [];
    todos.push(...registros);
    if (registros.length < PAGINA) break;
  }
  return todos;
}

/** Cada download passa novamente pelas políticas de acesso do armazenamento. */
export async function baixarPdfTermo(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from("termos-cessao").download(path);
  if (error || !data) throw new Error("Não foi possível baixar o PDF.");
  return data;
}

export const termosCessaoQuery = queryOptions({
  queryKey: ["termos-cessao"],
  queryFn: listarTermosCessao,
  staleTime: 10_000,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
});

export const vinculosTermosQuery = queryOptions({
  queryKey: ["termos-cessao-patrimonios"],
  queryFn: listarVinculosTermos,
  staleTime: 10_000,
  refetchOnMount: "always",
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
});
