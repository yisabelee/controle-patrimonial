import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { termosCessaoQuery, vinculosTermosQuery } from "@/lib/termos-cessao";
import type { PatrimonioView } from "@/lib/patrimonio";

const SETORES_FAPDF = new Set([
  "FAPDF", "ASCOM", "GEDOC", "UGG", "UCI", "UCIGR", "PROJUR", "GABINETE", "SUCTI",
  "COOAC", "COOTI", "COOTEC", "COOBE", "CPTCE", "SUAG", "DGA", "GEINF", "GEMS",
  "GEPAT", "GEGEP", "DIOCF",
]);
const CORES: Record<string, string> = {
  FAPDF: "#365d77", ASCOM: "#477f9d", GEDOC: "#628ba9", UGG: "#285f78",
  UCI: "#729bb3", UCIGR: "#3c718c", PROJUR: "#527f9a", GABINETE: "#234e68",
  SUCTI: "#6b91a5", COOAC: "#3e8290", COOTI: "#26716d", COOTEC: "#568f85",
  COOBE: "#397c70", CPTCE: "#78a397", SUAG: "#446c85", DGA: "#365d77",
  GEINF: "#597b99", GEMS: "#7694ad", GEPAT: "#2d617f", GEGEP: "#68859b",
  DIOCF: "#466d8b", "BEM OCIOSO": "#d49a32", "BEM INSERVÍVEL": "#bd704c",
  "Outros": "#8a929b",
};
const COR_CESSAO = "#a477b5";
const normalizar = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleUpperCase("pt-BR");
const numeroBR = (n: number) => n.toLocaleString("pt-BR");
const pct = (n: number, total: number) => total ? (n / total * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "0,0";

type Item = { id: string; nome: string; quantidade: number; ids: string[]; tipo?: "situacao" | "setor" | "cessao" | "outros"; termo?: string };
type Grupo = { itens: Item[]; total: number; ids: string[] };

function Barra({ item, total, grupoTotal, maxValue, acumulado, selecionado, onClick }: {
  item: Item; total: number; grupoTotal: number; maxValue: number; acumulado: number; selecionado: boolean; onClick: () => void;
}) {
  const cor = item.tipo === "cessao" ? COR_CESSAO : CORES[item.id] ?? CORES.Outros;
  const largura = maxValue ? item.quantidade / maxValue * 100 : 0;
  return (
    <button type="button" onClick={onClick} aria-pressed={selecionado}
      title={`${item.nome}: ${numeroBR(item.quantidade)} bens; ${pct(item.quantidade, total)}% do total geral; ${pct(acumulado, grupoTotal)}% acumulado no grupo.`}
      className={`w-full rounded-md p-2 text-left transition hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selecionado ? "bg-muted ring-2 ring-primary" : ""}`}>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex min-w-0 items-center gap-2 font-medium">
          <span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: cor }} />
          <span className="truncate">{item.nome}{item.tipo === "situacao" && <span className="ml-2 rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">Situação</span>}</span>
        </span>
        <span className="shrink-0 tabular-nums">{numeroBR(item.quantidade)} ({pct(item.quantidade, total)}%)</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${item.nome}: ${pct(item.quantidade, total)} por cento do total geral`}>
        <div className="h-full rounded-full" style={{ width: `${largura}%`, backgroundColor: cor }} />
      </div>
    </button>
  );
}

export function DistribuicaoAcervo({ rows, isLoadingAcervo, onFilter }: {
  rows: PatrimonioView[]; isLoadingAcervo: boolean; onFilter: (ids: string[] | null) => void;
}) {
  const [verTodos, setVerTodos] = useState(false);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const { data: termos = [], isLoading: carregandoTermos, error: erroTermos } = useQuery(termosCessaoQuery);
  const { data: vinculos = [], isLoading: carregandoVinculos, error: erroVinculos } = useQuery(vinculosTermosQuery);

  const dados = useMemo(() => {
    const bens = rows.filter((r) => !r.is_teste);
    const mapaTermos = new Map(termos.map((t) => [t.id, t]));
    const porBem = new Map<string, typeof vinculos>();
    for (const v of vinculos) porBem.set(v.patrimonio_id, [...(porBem.get(v.patrimonio_id) ?? []), v]);

    const fapdf = new Map<string, Item>();
    const cessao = new Map<string, Item>();
    const outros = new Map<string, Item>();
    const add = (map: Map<string, Item>, key: string, nome: string, bem: PatrimonioView, tipo: Item["tipo"], termo?: string) => {
      const item = map.get(key) ?? { id: key, nome, quantidade: 0, ids: [], tipo, termo };
      item.quantidade += 1; item.ids.push(bem.id); map.set(key, item);
    };

    for (const bem of bens) {
      const categoria = normalizar(bem.setor || "");
      if (categoria === "BEM OCIOSO" || categoria === "BEM INSERVIVEL") {
        const nome = categoria === "BEM OCIOSO" ? "BEM OCIOSO" : "BEM INSERVÍVEL";
        add(fapdf, nome, nome, bem, "situacao");
      } else if (SETORES_FAPDF.has(categoria)) {
        add(fapdf, categoria, categoria, bem, "setor");
      } else {
        const vinculosBem = porBem.get(bem.id) ?? [];
        const vinculo = vinculosBem.find((v) => mapaTermos.has(v.termo_id));
        const termo = vinculo ? mapaTermos.get(vinculo.termo_id) : undefined;
        if (termo) {
          const key = termo.id;
          add(cessao, key, `${termo.orgao_cessionario} — Termo ${termo.numero_termo}`, bem, "cessao", termo.numero_termo);
        } else {
          const nome = bem.setor?.trim() && bem.setor !== "—" ? bem.setor.trim() : "Categoria não informada";
          add(outros, nome, nome, bem, "outros");
        }
      }
    }
    const ordenar = (m: Map<string, Item>) => [...m.values()].sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR"));
    const itensFapdf = ordenar(fapdf);
    const itensCessao = ordenar(cessao);
    const itensOutros = ordenar(outros);
    const idsFapdf = itensFapdf.flatMap((i) => i.ids);
    const idsCessao = itensCessao.flatMap((i) => i.ids);
    const idsOutros = itensOutros.flatMap((i) => i.ids);
    return {
      total: bens.length,
      fapdf: { itens: itensFapdf, total: idsFapdf.length, ids: idsFapdf } as Grupo,
      cessao: { itens: itensCessao, total: idsCessao.length, ids: idsCessao } as Grupo,
      outros: { itens: itensOutros, total: idsOutros.length, ids: idsOutros } as Grupo,
    };
  }, [rows, termos, vinculos]);

  const especiais = dados.fapdf.itens.filter((i) => i.tipo === "situacao");
  const principais = dados.fapdf.itens.filter((i) => i.tipo !== "situacao").slice(0, 8);
  const idsPrincipais = new Set(principais.map((i) => i.id));
  const ocultos = dados.fapdf.itens.filter((i) => i.tipo !== "situacao" && !idsPrincipais.has(i.id));
  const itensVisiveis = [...principais, ...especiais].sort((a, b) => b.quantidade - a.quantidade);
  const itensFapdf = verTodos ? dados.fapdf.itens : itensVisiveis;
  const acumulados = (itens: Item[]) => {
    let soma = 0;
    return itens.map((item) => { soma += item.quantidade; return soma; });
  };
  const acumF = acumulados(itensFapdf);
  const acumC = acumulados(dados.cessao.itens);
  const somaGrupos = dados.fapdf.total + dados.cessao.total + dados.outros.total;
  const percentualOcioso = dados.total ? (dados.fapdf.itens.find((i) => i.id === "BEM OCIOSO")?.quantidade ?? 0) : 0;
  const percentualInservivel = dados.total ? (dados.fapdf.itens.find((i) => i.id === "BEM INSERVÍVEL")?.quantidade ?? 0) : 0;
  const descricaoGrafico = (nome: string, grupo: Grupo) => `${nome}: ${numeroBR(grupo.total)} bens, ${pct(grupo.total, dados.total)}% do total considerado. ${grupo.itens.map((i) => `${i.nome}, ${i.quantidade} bens, ${pct(i.quantidade, dados.total)} por cento.`).join("; ")}`;

  const aplicarSelecao = (key: string, ids: string[]) => {
    const novo = selecionado === key ? null : key;
    setSelecionado(novo);
    onFilter(novo ? ids : null);
  };

  const cardGrupo = (nome: string, grupo: Grupo, key: string) => (
    <button type="button" onClick={() => aplicarSelecao(key, grupo.ids)} aria-pressed={selecionado === key}
      className={`rounded-xl border p-4 text-left transition hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selecionado === key ? "border-primary bg-muted" : "bg-card"}`}>
      <div className="text-sm font-medium text-muted-foreground">{nome}</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">{numeroBR(grupo.total)}</div>
      <div className="text-sm text-muted-foreground">{pct(grupo.total, dados.total)}% do total geral</div>
      {key === "fapdf" && <div className="mt-2 text-xs text-muted-foreground">Ociosos: {numeroBR(percentualOcioso)} · Inservíveis: {numeroBR(percentualInservivel)}</div>}
    </button>
  );

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">Distribuição de todo o patrimônio da FAPDF</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quantidade de bens por setor responsável pela carga patrimonial. O gráfico considera todo o acervo e não acompanha os filtros da consulta.</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Total considerado</div>
          <div className="text-2xl font-semibold tabular-nums">{numeroBR(dados.total)}</div>
        </div>
      </div>
      {isLoadingAcervo || carregandoTermos || carregandoVinculos ? <p className="py-10 text-center text-sm text-muted-foreground">Carregando distribuição…</p> : (
        <>
          <p className="mt-4 rounded-lg bg-muted/50 p-3 text-sm leading-relaxed">
            Dos {numeroBR(dados.total)} bens, {numeroBR(dados.fapdf.total)} ({pct(dados.fapdf.total, dados.total)}%) estão na FAPDF, sendo {numeroBR(percentualOcioso)} ociosos e {numeroBR(percentualInservivel)} inservíveis, e {numeroBR(dados.cessao.total)} ({pct(dados.cessao.total, dados.total)}%) estão em termos de cessão.
            {dados.outros.total > 0 && ` Outros: ${numeroBR(dados.outros.total)} (${pct(dados.outros.total, dados.total)}%).`}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {cardGrupo("Bens na FAPDF", dados.fapdf, "fapdf")}
            {cardGrupo("Termos de cessão", dados.cessao, "cessao")}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-semibold">Bens na FAPDF</h3>
                <span className="text-xs text-muted-foreground">{numeroBR(dados.fapdf.total)} bens</span>
              </div>
              <div role="img" aria-label={descricaoGrafico("Gráfico de barras horizontais — Bens na FAPDF", dados.fapdf)} className="space-y-1">
                {itensFapdf.map((item, i) => <Barra key={item.id} item={item} total={dados.total} grupoTotal={dados.fapdf.total} maxValue={Math.max(1, ...itensFapdf.map((x) => x.quantidade))} acumulado={acumF[i]} selecionado={selecionado === item.id} onClick={() => aplicarSelecao(item.id, item.ids)} />)}
              </div>
              {ocultos.length > 0 && <div className="mt-2">
                {!verTodos ? <>
                  <Barra item={{ id: "Outros", nome: `Outros (${numeroBR(ocultos.reduce((s, i) => s + i.quantidade, 0))} itens)`, quantidade: ocultos.reduce((s, i) => s + i.quantidade, 0), ids: ocultos.flatMap((i) => i.ids), tipo: "outros" }} total={dados.total} grupoTotal={dados.fapdf.total} maxValue={Math.max(1, ...itensFapdf.map((x) => x.quantidade), ocultos.reduce((s, i) => s + i.quantidade, 0))} acumulado={dados.fapdf.total} selecionado={selecionado === "Outros"} onClick={() => aplicarSelecao("Outros", ocultos.flatMap((i) => i.ids))} />
                  <button type="button" className="mt-1 text-sm font-semibold text-primary underline underline-offset-2" onClick={() => setVerTodos(true)}>Ver todos</button>
                </> : <button type="button" className="text-sm font-semibold text-primary underline underline-offset-2" onClick={() => setVerTodos(false)}>Ver menos</button>}
              </div>}
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-semibold">Termos de cessão</h3>
                <span className="text-xs text-muted-foreground">{numeroBR(dados.cessao.total)} bens</span>
              </div>
              <div role="img" aria-label={descricaoGrafico("Gráfico de barras horizontais — Termos de cessão", dados.cessao)} className="space-y-1">
                {dados.cessao.itens.map((item, i) => <Barra key={item.id} item={item} total={dados.total} grupoTotal={dados.cessao.total} maxValue={Math.max(1, ...dados.cessao.itens.map((x) => x.quantidade))} acumulado={acumC[i]} selecionado={selecionado === item.id} onClick={() => aplicarSelecao(item.id, item.ids)} />)}
              </div>
            </div>
          </div>
          {dados.outros.total > 0 && <div className="mt-4 rounded-lg border border-amber-500/50 bg-amber-50/50 p-3 text-sm text-amber-950 dark:bg-amber-950/20 dark:text-amber-100">
            <strong>Atenção: há categorias fora dos grupos definidos.</strong> Outros reúne {numeroBR(dados.outros.total)} bem(ns): {dados.outros.itens.map((i) => `${i.nome} (${i.quantidade})`).join(", ")}. Esses registros foram mantidos no total para fechar a soma.
          </div>}
          {(erroTermos || erroVinculos) && <p className="mt-3 text-sm text-destructive">Não foi possível carregar todos os vínculos de cessão. A classificação de termos pode estar incompleta.</p>}
          {somaGrupos !== dados.total && <p className="mt-3 text-sm text-destructive">Atenção: a soma dos grupos ({numeroBR(somaGrupos)}) não confere com o total considerado ({numeroBR(dados.total)}).</p>}
          {selecionado && <div className="mt-3 flex items-center justify-between gap-2 rounded-md border p-2 text-sm">
            <span>Filtro de distribuição aplicado à tabela abaixo.</span>
            <button type="button" className="font-semibold text-primary underline underline-offset-2" onClick={() => { setSelecionado(null); onFilter(null); }}>Limpar filtro</button>
          </div>}
        </>
      )}
    </section>
  );
}
