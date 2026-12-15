import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { PatrimonioView } from "@/lib/patrimonio";

const CORES = ["#365d77", "#e2a22a", "#5b8a72", "#8a6ca8", "#d17b59", "#5d91a8", "#a58b58", "#7b8794", "#b56c86", "#6e9b91"];

export function DistribuicaoAcervo({ rows, isLoadingAcervo }: { rows: PatrimonioView[]; isLoadingAcervo: boolean }) {
  const dados = useMemo(() => {
    const grupos = new Map<string, { nome: string; quantidade: number }>();
    for (const item of rows) {
      if (item.is_teste) continue;
      const nome = item.setor?.trim() && item.setor !== "—" ? item.setor.trim() : "Setor não informado";
      const atual = grupos.get(nome) ?? { nome, quantidade: 0 };
      atual.quantidade += 1;
      grupos.set(nome, atual);
    }
    return [...grupos.values()].sort((a, b) => b.quantidade - a.quantidade);
  }, [rows]);

  const total = dados.reduce((s, d) => s + d.quantidade, 0);

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Distribuição de todo o patrimônio da FAPDF</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quantidade de bens por setor responsável pela carga patrimonial. O gráfico considera todo o acervo e não acompanha os filtros da consulta.</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Total considerado</div>
          <div className="text-2xl font-semibold tabular-nums">{total.toLocaleString("pt-BR")}</div>
        </div>
      </div>
      {isLoadingAcervo ? <p className="py-10 text-center text-sm text-muted-foreground">Carregando distribuição…</p>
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
