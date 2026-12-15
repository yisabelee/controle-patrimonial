import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import type { PatrimonioView } from "@/lib/patrimonio";

type Vinculo = {
  patrimonio_id: string;
  termos_cessao: { numero_termo: string; orgao_cessionario: string } | null;
};

const CORES = ["#365d77", "#e2a22a", "#5b8a72", "#8a6ca8", "#d17b59", "#5d91a8", "#a58b58", "#7b8794", "#b56c86", "#6e9b91"];

export function DistribuicaoAcervo({ rows, isLoadingAcervo }: { rows: PatrimonioView[]; isLoadingAcervo: boolean }) {
  const { data: vinculos = [], isLoading, error } = useQuery({
    queryKey: ["termos-cessao-patrimonios-distribuicao"],
    queryFn: async (): Promise<Vinculo[]> => {
      const { data, error } = await supabase
        .from("termos_cessao_patrimonios")
        .select("patrimonio_id, termos_cessao(numero_termo, orgao_cessionario)");
      if (error) throw error;
      return (data ?? []) as unknown as Vinculo[];
    },
  });

  const dados = useMemo(() => {
    const porPatrimonio = new Map(vinculos.map((v) => [v.patrimonio_id, v.termos_cessao]));
    const grupos = new Map<string, { nome: string; quantidade: number; tipo: string }>();
    for (const item of rows) {
      if (item.is_teste) continue;
      const termo = porPatrimonio.get(item.id);
      const nome = termo
        ? `${termo.numero_termo} — ${termo.orgao_cessionario}`
        : (item.setor !== "—" && item.localizacao !== "—" && item.setor !== item.localizacao
          ? `${item.setor} — ${item.localizacao}`
          : (item.localizacao !== "—" ? item.localizacao : item.setor));
      const chave = termo ? `termo:${termo.numero_termo}` : `local:${nome}`;
      const atual = grupos.get(chave) ?? { nome, quantidade: 0, tipo: termo ? "Termo de cessão" : "Localização / setor" };
      atual.quantidade += 1;
      grupos.set(chave, atual);
    }
    return [...grupos.values()].sort((a, b) => b.quantidade - a.quantidade);
  }, [rows, vinculos]);

  const total = dados.reduce((s, d) => s + d.quantidade, 0);

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Distribuição de todo o patrimônio da FAPDF</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quantidade de bens por termo de cessão ou pela localização atual. O gráfico não acompanha os filtros da consulta.</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Total considerado</div>
          <div className="text-2xl font-semibold tabular-nums">{total.toLocaleString("pt-BR")}</div>
        </div>
      </div>
      {(isLoading || isLoadingAcervo) ? <p className="py-10 text-center text-sm text-muted-foreground">Carregando distribuição…</p>
        : error ? <p className="py-6 text-sm text-destructive">Não foi possível carregar os vínculos dos termos. Verifique se a migração da relação entre termos e patrimônios foi aplicada.</p>
        : dados.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Nenhum patrimônio cadastrado.</p>
        : (
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(240px,0.9fr)_1.1fr] lg:items-center">
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={dados} dataKey="quantidade" nameKey="nome" innerRadius={66} outerRadius={112} paddingAngle={1}>
                  {dados.map((item, i) => <Cell key={item.nome} fill={CORES[i % CORES.length]} />)}
                </Pie>
                <Tooltip formatter={(value: number) => [`${value} bem(ns)`, "Quantidade"]} />
              </PieChart>
            </ResponsiveContainer>
            <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
              {dados.map((item, i) => (
                <div key={item.nome} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: CORES[i % CORES.length] }} />
                    <div className="min-w-0">
                      <div className="truncate font-medium" title={item.nome}>{item.nome}</div>
                      <div className="text-xs text-muted-foreground">{item.tipo}</div>
                    </div>
                  </div>
                  <strong className="shrink-0 tabular-nums">{item.quantidade}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
    </section>
  );
}
