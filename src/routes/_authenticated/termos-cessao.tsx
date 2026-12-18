import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Plus, Search, Pencil, Trash2, Download, Upload, X, CalendarDays, Building2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAcervo, usePapeis } from "@/lib/data";
import { baixarPdfTermo, termosCessaoQuery, vinculosTermosQuery, type Termo } from "@/lib/termos-cessao";
import { exportarListaTermosCessaoPdf, exportarTermoCessaoPdf } from "@/lib/termo-pdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const ADMIN_EMAIL = "lopesyasmin690@gmail.com";

type FormValue = {
  numero_termo: string;
  orgao_cessionario: string;
  localizacao_atual: string;
  processo_sei: string;
  data_assinatura: string;
  vigencia_inicio: string;
  vigencia_fim: string;
  observacoes: string;
};

const VAZIO: FormValue = {
  numero_termo: "",
  orgao_cessionario: "",
  localizacao_atual: "",
  processo_sei: "",
  data_assinatura: "",
  vigencia_inicio: "",
  vigencia_fim: "",
  observacoes: "",
};

export const Route = createFileRoute("/_authenticated/termos-cessao")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Termos de Cessão — Controle Patrimonial FAPDF" },
      { name: "description", content: "Consulta pública dos Termos de Cessão e dos bens patrimoniais vinculados." },
      { property: "og:title", content: "Termos de Cessão — Controle Patrimonial FAPDF" },
      { property: "og:description", content: "Consulta pública dos Termos de Cessão e dos bens patrimoniais vinculados." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermosCessao,
});

function dataBR(value: string | null) {
  if (!value) return "—";
  const [ano, mes, dia] = value.slice(0, 10).split("-");
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : "—";
}

function situacao(termo: Termo) {
  if (!termo.vigencia_fim) return "Sem prazo informado";
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const fim = new Date(`${termo.vigencia_fim}T00:00:00`);
  const dias = Math.ceil((fim.getTime() - hoje.getTime()) / 86400000);
  if (dias < 0) return "Vencido";
  if (dias <= 30) return "Próximo do vencimento";
  return "Vigente";
}

function TermosCessao() {
  const { data: papeis } = usePapeis();
  const { rows: patrimonios } = useAcervo();
  const isAdmin = Boolean(papeis?.admin && papeis.email?.trim().toLowerCase() === ADMIN_EMAIL);
  const qc = useQueryClient();
  const [filtroNumero, setFiltroNumero] = useState("");
  const [filtroOrgao, setFiltroOrgao] = useState("");
  const [filtroTombamento, setFiltroTombamento] = useState("");
  const [filtroDescricao, setFiltroDescricao] = useState("");
  const [filtroLocalizacao, setFiltroLocalizacao] = useState("");
  const [filtro, setFiltro] = useState("Todos");
  const [termosSelecionados, setTermosSelecionados] = useState<string[]>([]);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<Termo | null>(null);
  const [valor, setValor] = useState<FormValue>(VAZIO);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [bensSelecionados, setBensSelecionados] = useState<string[]>([]);
  const [buscaBem, setBuscaBem] = useState("");
  const [exportandoPdf, setExportandoPdf] = useState(false);

  // O aviso não contém dados do termo; cada cliente refaz sua consulta com suas permissões.
  useEffect(() => {
    let inscritoAnteriormente = false;
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const atualizar = () => {
      if (temporizador) clearTimeout(temporizador);
      temporizador = setTimeout(() => {
        void Promise.all([
          qc.invalidateQueries({ queryKey: ["termos-cessao"] }),
          qc.invalidateQueries({ queryKey: ["termos-cessao-patrimonios"] }),
          qc.invalidateQueries({ queryKey: ["termos-cessao-patrimonios-distribuicao"] }),
        ]);
      }, 150);
    };
    const canal = supabase
      .channel("termos-cessao", { config: { private: true } })
      .on("broadcast", { event: "termos_atualizados" }, atualizar)
      .subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        if (inscritoAnteriormente) {
          atualizar();
          return;
        }
        inscritoAnteriormente = true;
        const estado = qc.getQueryState(["termos-cessao"]);
        if (estado && estado.fetchStatus !== "fetching" && Date.now() - estado.dataUpdatedAt > 10_000) atualizar();
      });

    return () => {
      if (temporizador) clearTimeout(temporizador);
      void supabase.removeChannel(canal);
    };
  }, [qc]);

  const { data: termos = [], isLoading, error } = useQuery(termosCessaoQuery);
  const { data: vinculos = [], error: erroVinculos } = useQuery(vinculosTermosQuery);

  const filtrados = useMemo(() => {
    const normalizar = (valor: string) => valor.trim().toLocaleLowerCase("pt-BR");
    const numero = normalizar(filtroNumero);
    const orgao = normalizar(filtroOrgao);
    const tombamento = normalizar(filtroTombamento);
    const descricao = normalizar(filtroDescricao);
    const localizacao = normalizar(filtroLocalizacao);

    return termos.filter((termo) => {
      const ids = new Set(vinculos.filter((v) => v.termo_id === termo.id).map((v) => v.patrimonio_id));
      const bensDoTermo = patrimonios.filter((bem) => ids.has(bem.id) && !bem.is_teste);
      const correspondeBem = (!tombamento || bensDoTermo.some((bem) => bem.numero.toLocaleLowerCase("pt-BR").includes(tombamento)))
        && (!descricao || bensDoTermo.some((bem) => (bem.descricao ?? "").toLocaleLowerCase("pt-BR").includes(descricao)))
        && (!localizacao || bensDoTermo.some((bem) => (bem.localizacao ?? "").toLocaleLowerCase("pt-BR").includes(localizacao))
          || (termo.localizacao_atual ?? "").toLocaleLowerCase("pt-BR").includes(localizacao));
      return termo.numero_termo.toLocaleLowerCase("pt-BR").includes(numero)
        && termo.orgao_cessionario.toLocaleLowerCase("pt-BR").includes(orgao)
        && correspondeBem
        && (filtro === "Todos" || situacao(termo) === filtro);
    });
  }, [termos, vinculos, patrimonios, filtroNumero, filtroOrgao, filtroTombamento, filtroDescricao, filtroLocalizacao, filtro]);

  function abrirNovo() {
    setEditando(null);
    setValor(VAZIO);
    setArquivo(null);
    setBensSelecionados([]);
    setBuscaBem("");
    setFormAberto(true);
  }

  function abrirEdicao(termo: Termo) {
    setEditando(termo);
    setValor({
      numero_termo: termo.numero_termo,
      orgao_cessionario: termo.orgao_cessionario,
      localizacao_atual: termo.localizacao_atual ?? "",
      processo_sei: termo.processo_sei ?? "",
      data_assinatura: termo.data_assinatura ?? "",
      vigencia_inicio: termo.vigencia_inicio ?? "",
      vigencia_fim: termo.vigencia_fim ?? "",
      observacoes: termo.observacoes ?? "",
    });
    setArquivo(null);
    setBensSelecionados(vinculos.filter((v) => v.termo_id === termo.id).map((v) => v.patrimonio_id));
    setBuscaBem("");
    setFormAberto(true);
  }

  function fecharForm() {
    setFormAberto(false);
    setEditando(null);
    setValor(VAZIO);
    setArquivo(null);
    setBensSelecionados([]);
    setBuscaBem("");
  }

  async function salvar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isAdmin) {
      toast.error("Somente o ADM pode cadastrar ou alterar termos.");
      return;
    }
    if (erroVinculos) {
      toast.error("Não foi possível carregar os vínculos existentes. Atualize a página antes de salvar para não perder a relação de bens.");
      return;
    }
    if (!valor.numero_termo.trim() || !valor.orgao_cessionario.trim()) {
      toast.error("Informe o número do termo e o órgão cessionário.");
      return;
    }
    if (valor.vigencia_inicio && valor.vigencia_fim && valor.vigencia_fim < valor.vigencia_inicio) {
      toast.error("A data final da vigência não pode ser anterior à data inicial.");
      return;
    }
    if (arquivo && (arquivo.type !== "application/pdf" || arquivo.size > 20 * 1024 * 1024)) {
      toast.error("Anexe um PDF de até 20 MB.");
      return;
    }

    setSalvando(true);
    let arquivoPath = editando?.arquivo_path ?? null;
    let arquivoNome = editando?.arquivo_nome ?? null;
    let novoArquivoPath: string | null = null;

    if (arquivo) {
      const nomeSeguro = arquivo.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]/g, "_");
      novoArquivoPath = `${crypto.randomUUID()}-${nomeSeguro}`;
      const { error: uploadError } = await supabase.storage.from("termos-cessao").upload(novoArquivoPath, arquivo, {
        contentType: "application/pdf",
        upsert: false,
      });
      if (uploadError) {
        setSalvando(false);
        toast.error("Não foi possível anexar o PDF. Verifique as permissões e tente novamente.");
        return;
      }
      arquivoPath = novoArquivoPath;
      arquivoNome = arquivo.name;
    }

    const payload = {
      numero_termo: valor.numero_termo.trim(),
      orgao_cessionario: valor.orgao_cessionario.trim(),
      localizacao_atual: valor.localizacao_atual.trim() || null,
      processo_sei: valor.processo_sei.trim() || null,
      data_assinatura: valor.data_assinatura || null,
      vigencia_inicio: valor.vigencia_inicio || null,
      vigencia_fim: valor.vigencia_fim || null,
      observacoes: valor.observacoes.trim() || null,
      arquivo_path: arquivoPath,
      arquivo_nome: arquivoNome,
      updated_at: new Date().toISOString(),
    };

    let termoId = editando?.id ?? null;
    let erroSalvar: { code?: string } | null = null;
    if (editando) {
      const { error: updateError } = await supabase.from("termos_cessao").update(payload).eq("id", editando.id);
      erroSalvar = updateError;
    } else {
      const { data: novoTermo, error: insertError } = await supabase.from("termos_cessao").insert(payload).select("id").single();
      erroSalvar = insertError;
      termoId = novoTermo?.id ?? null;
    }

    if (erroSalvar) {
      if (novoArquivoPath) await supabase.storage.from("termos-cessao").remove([novoArquivoPath]);
      setSalvando(false);
      toast.error(erroSalvar.code === "23505" ? "Já existe um termo cadastrado com esse número." : "Não foi possível salvar. Confirme se a migração do banco foi aplicada e se sua conta tem perfil ADM.");
      return;
    }
    if (!termoId) {
      setSalvando(false);
      toast.error("O termo foi salvo, mas não foi possível identificar seu registro para vincular os bens.");
      return;
    }

    const { error: erroRemocaoVinculos } = await supabase.from("termos_cessao_patrimonios").delete().eq("termo_id", termoId);
    if (erroRemocaoVinculos) {
      setSalvando(false);
      toast.error("O termo foi salvo, mas não foi possível atualizar a relação de bens.");
      return;
    }
    if (bensSelecionados.length) {
      const { error: erroInclusaoVinculos } = await supabase.from("termos_cessao_patrimonios").insert(
        bensSelecionados.map((patrimonio_id) => ({ termo_id: termoId!, patrimonio_id })),
      );
      if (erroInclusaoVinculos) {
        setSalvando(false);
        toast.error(erroInclusaoVinculos.code === "23505"
          ? "Um ou mais patrimônios já estão vinculados a outro Termo de Cessão."
          : "O termo foi salvo, mas não foi possível vincular todos os patrimônios.");
        return;
      }
    }

    if (novoArquivoPath && editando?.arquivo_path) {
      await supabase.storage.from("termos-cessao").remove([editando.arquivo_path]);
    }
    setSalvando(false);
    fecharForm();
    await qc.invalidateQueries({ queryKey: ["termos-cessao"] });
    await qc.invalidateQueries({ queryKey: ["termos-cessao-patrimonios"] });
    await qc.invalidateQueries({ queryKey: ["termos-cessao-patrimonios-distribuicao"] });
    toast.success(editando ? "Termo atualizado." : "Termo cadastrado.");
  }

  async function excluir(termo: Termo) {
    if (!isAdmin) return;
    if (!window.confirm(`Deseja excluir o ${termo.numero_termo} — ${termo.orgao_cessionario}? Esta ação não poderá ser desfeita.`)) return;
    const { error: deleteError } = await supabase.from("termos_cessao").delete().eq("id", termo.id);
    if (deleteError) {
      toast.error("Não foi possível excluir o termo. Verifique as permissões.");
      return;
    }
    if (termo.arquivo_path) await supabase.storage.from("termos-cessao").remove([termo.arquivo_path]);
    await qc.invalidateQueries({ queryKey: ["termos-cessao"] });
    await qc.invalidateQueries({ queryKey: ["termos-cessao-patrimonios"] });
    await qc.invalidateQueries({ queryKey: ["termos-cessao-patrimonios-distribuicao"] });
    toast.success("Termo excluído.");
  }

  async function exportarPdfIndividual(termo: Termo) {
    setExportandoPdf(true);
    try {
      await exportarTermoCessaoPdf(termo, vinculos, patrimonios, isAdmin);
      toast.success(`PDF do ${termo.numero_termo} gerado.`);
    } catch (e) {
      console.error(e);
      toast.error(`Não foi possível gerar o PDF do ${termo.numero_termo}.`);
    } finally {
      setExportandoPdf(false);
    }
  }

  async function exportarPdfsSelecionados() {
    const selecionados = filtrados.filter((termo) => termosSelecionados.includes(termo.id));
    if (!selecionados.length) {
      toast.error("Selecione ao menos um termo para gerar os PDFs.");
      return;
    }
    setExportandoPdf(true);
    let gerados = 0;
    try {
      for (const termo of selecionados) {
        await exportarTermoCessaoPdf(termo, vinculos, patrimonios, isAdmin);
        gerados += 1;
        await new Promise((resolve) => window.setTimeout(resolve, 350));
      }
      toast.success(`${gerados} PDF(s) individual(is) gerado(s).`);
      setTermosSelecionados((atuais) => atuais.filter((id) => !selecionados.some((termo) => termo.id === id)));
    } catch (e) {
      console.error(e);
      toast.error(`Foram gerados ${gerados} PDF(s). Ocorreu uma falha nos demais downloads.`);
    } finally {
      setExportandoPdf(false);
    }
  }

  function alternarSelecao(termoId: string) {
    setTermosSelecionados((atuais) => atuais.includes(termoId)
      ? atuais.filter((id) => id !== termoId)
      : [...atuais, termoId]);
  }

  function alternarTodosFiltrados() {
    const idsVisiveis = filtrados.map((termo) => termo.id);
    const todosSelecionados = idsVisiveis.length > 0 && idsVisiveis.every((id) => termosSelecionados.includes(id));
    setTermosSelecionados((atuais) => todosSelecionados
      ? atuais.filter((id) => !idsVisiveis.includes(id))
      : [...new Set([...atuais, ...idsVisiveis])]);
  }

  async function abrirPdf(path: string) {
    const novaAba = window.open("", "_blank");
    if (novaAba) novaAba.opener = null;
    try {
      const arquivo = await baixarPdfTermo(path);
      const url = URL.createObjectURL(arquivo);
      if (novaAba) {
        novaAba.location.href = url;
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = path.split("/").pop() || "termo.pdf";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch {
      novaAba?.close();
      toast.error("Não foi possível abrir o PDF. Tente novamente.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="size-4 text-primary" /> Gestão documental
          </div>
          <h1 className="mt-1 text-2xl font-semibold">Termos de Cessão</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Consulte os termos referentes aos bens patrimoniais cedidos pela FAPDF a outros órgãos públicos.</p>
        </div>
        {isAdmin && <Button onClick={abrirNovo}><Plus className="size-4" /> Adicionar termo</Button>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-muted-foreground">
          {isLoading ? "Carregando…" : `${filtrados.length} termo(s) encontrado(s)`}
          {termosSelecionados.length > 0 ? ` · ${termosSelecionados.filter((id) => filtrados.some((t) => t.id === id)).length} selecionado(s)` : ""}
        </p>
        <Button type="button" variant="outline" size="sm" disabled={exportandoPdf || isLoading || !filtrados.some((termo) => termosSelecionados.includes(termo.id))} onClick={() => void exportarPdfsSelecionados()}>
          <FileText className="size-4" /> {exportandoPdf ? "Gerando..." : "Gerar PDFs selecionados"}
        </Button>
      </div>

      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Filtros de pesquisa</h2>
          <Button type="button" variant="ghost" size="sm" onClick={() => {
            setFiltroNumero(""); setFiltroOrgao(""); setFiltroTombamento(""); setFiltroDescricao(""); setFiltroLocalizacao(""); setFiltro("Todos"); setTermosSelecionados([]);
          }}>Limpar filtros</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">Número do termo de cessão
            <Input value={filtroNumero} onChange={(e) => setFiltroNumero(e.target.value)} placeholder="Ex.: 02/2026" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">Órgão cessionário
            <Input value={filtroOrgao} onChange={(e) => setFiltroOrgao(e.target.value)} placeholder="Nome do órgão" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">Número do bem (tombamento)
            <Input value={filtroTombamento} onChange={(e) => setFiltroTombamento(e.target.value)} placeholder="Número de tombamento" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">Descrição do bem
            <Input value={filtroDescricao} onChange={(e) => setFiltroDescricao(e.target.value)} placeholder="Descrição do patrimônio" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">Localização atual
            <Input value={filtroLocalizacao} onChange={(e) => setFiltroLocalizacao(e.target.value)} placeholder="Localização do bem" />
          </label>
          <label className="grid gap-1 text-xs font-medium text-muted-foreground">Situação do termo
            <select className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar situação">
              {["Todos", "Vigente", "Próximo do vencimento", "Vencido", "Sem prazo informado"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={filtrados.length > 0 && filtrados.every((termo) => termosSelecionados.includes(termo.id))} onChange={alternarTodosFiltrados} />
            Selecionar todos os termos encontrados
          </label>
          <span className="text-xs text-muted-foreground">Cada termo selecionado será baixado em um PDF separado.</span>
        </div>
      </section>

      {formAberto && isAdmin && (
        <section className="rounded-xl border border-primary/25 bg-card p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{editando ? "Editar termo de cessão" : "Cadastrar termo de cessão"}</h2>
              <p className="text-sm text-muted-foreground">Preencha os dados e, se disponível, anexe o documento em PDF.</p>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={fecharForm} aria-label="Fechar formulário"><X className="size-4" /></Button>
          </div>
          <form onSubmit={salvar} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-medium">Número do Termo *
                <Input required maxLength={100} placeholder="Ex.: Termo de Cessão nº 02/2026" value={valor.numero_termo} onChange={(e) => setValor({ ...valor, numero_termo: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Órgão Cessionário *
                <Input required maxLength={250} placeholder="Nome do órgão público" value={valor.orgao_cessionario} onChange={(e) => setValor({ ...valor, orgao_cessionario: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Localização atual dos bens
                <Input maxLength={300} placeholder="Ex.: sala 203, recepção, depósito..." value={valor.localizacao_atual} onChange={(e) => setValor({ ...valor, localizacao_atual: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Processo SEI
                <Input maxLength={80} placeholder="00000-00000000/2026-00" value={valor.processo_sei} onChange={(e) => setValor({ ...valor, processo_sei: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Data de assinatura
                <Input type="date" value={valor.data_assinatura} onChange={(e) => setValor({ ...valor, data_assinatura: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Início da vigência
                <Input type="date" value={valor.vigencia_inicio} onChange={(e) => setValor({ ...valor, vigencia_inicio: e.target.value })} />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Fim da vigência
                <Input type="date" value={valor.vigencia_fim} onChange={(e) => setValor({ ...valor, vigencia_fim: e.target.value })} />
              </label>
            </div>
            <div className="space-y-3 rounded-lg border p-4">
              <div>
                <h3 className="text-sm font-semibold">Bens vinculados ao termo</h3>
                <p className="mt-1 text-xs font-normal text-muted-foreground">Pesquise pelo número de tombamento e adicione cada patrimônio, como na consulta patrimonial. Um bem só pode estar vinculado a um termo por vez.</p>
              </div>
              <Input
                value={buscaBem}
                onChange={(e) => setBuscaBem(e.target.value)}
                placeholder="Pesquisar tombamento ou descrição do bem..."
              />
              {buscaBem.trim() && (
                <div className="max-h-52 space-y-1 overflow-y-auto rounded-md border p-2">
                  {patrimonios
                    .filter((item) => !item.is_teste)
                    .filter((item) => {
                      const q = buscaBem.trim().toLocaleLowerCase("pt-BR");
                      return item.numero.toLocaleLowerCase("pt-BR").includes(q)
                        || item.descricao.toLocaleLowerCase("pt-BR").includes(q);
                    })
                    .slice(0, 12)
                    .map((item) => {
                      const vinculo = vinculos.find((v) => v.patrimonio_id === item.id && v.termo_id !== editando?.id);
                      const selecionado = bensSelecionados.includes(item.id);
                      return (
                        <div key={item.id} className="flex items-center justify-between gap-2 rounded px-2 py-1.5 text-sm hover:bg-muted/60">
                          <div className="min-w-0">
                            <div className="font-medium">{item.numero} — {item.descricao}</div>
                            <div className="text-xs text-muted-foreground">{item.setor} · {item.localizacao}</div>
                          </div>
                          <Button type="button" size="sm" variant={selecionado ? "secondary" : "outline"} disabled={!!vinculo || selecionado} onClick={() => setBensSelecionados((atual) => [...atual, item.id])}>
                            {vinculo ? "Em outro termo" : selecionado ? "Adicionado" : "Adicionar"}
                          </Button>
                        </div>
                      );
                    })}
                </div>
              )}
              <div className="space-y-1">
                <div className="text-xs font-medium text-muted-foreground">{bensSelecionados.length} bem(ns) vinculado(s)</div>
                {bensSelecionados.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum patrimônio adicionado.</p> : (
                  <div className="flex flex-wrap gap-2">
                    {bensSelecionados.map((id) => {
                      const item = patrimonios.find((p) => p.id === id);
                      return <span key={id} className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1.5 text-xs">
                        {item ? `${item.numero} — ${item.descricao}` : id}
                        <button type="button" className="ml-1 text-muted-foreground hover:text-destructive" onClick={() => setBensSelecionados((atual) => atual.filter((x) => x !== id))} aria-label="Remover patrimônio">×</button>
                      </span>;
                    })}
                  </div>
                )}
              </div>
              {erroVinculos && <p className="text-xs text-destructive">Não foi possível carregar os vínculos já existentes. A edição dos bens pode ficar incompleta.</p>}
            </div>
            <label className="grid gap-1.5 text-sm font-medium">Observações
              <Textarea rows={3} maxLength={3000} placeholder="Informações complementares sobre a cessão..." value={valor.observacoes} onChange={(e) => setValor({ ...valor, observacoes: e.target.value })} />
            </label>
            <div className="grid gap-1.5 text-sm font-medium">
              <span>Documento do Termo (PDF)</span>
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-5 text-center transition-colors hover:bg-muted/50">
                <Upload className="size-5 text-primary" />
                <span>{arquivo?.name ?? (editando?.arquivo_nome ? `Arquivo atual: ${editando.arquivo_nome}` : "Clique para selecionar um PDF")}</span>
                <span className="text-xs font-normal text-muted-foreground">PDF de até 20 MB. O anexo é opcional.</span>
                <input className="sr-only" type="file" accept="application/pdf,.pdf" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} />
              </label>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" onClick={fecharForm}>Cancelar</Button>
              <Button type="submit" disabled={salvando}>{salvando ? "Salvando..." : editando ? "Salvar alterações" : "Cadastrar termo"}</Button>
            </div>
          </form>
        </section>
      )}

      {isLoading ? <div className="rounded-xl border p-8 text-center text-sm text-muted-foreground">Carregando termos de cessão...</div>
        : error ? <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive"><p className="font-semibold">Não foi possível carregar os termos de cessão.</p><p className="mt-2">Detalhes técnicos: {error instanceof Error ? error.message : "Erro inesperado."}</p><p className="mt-2 text-xs">Atualize a página e tente novamente.</p></div>
        : filtrados.length === 0 ? <div className="rounded-xl border border-dashed p-10 text-center"><FileText className="mx-auto size-9 text-muted-foreground/60" /><h2 className="mt-3 font-semibold">Nenhum termo encontrado</h2><p className="mt-1 text-sm text-muted-foreground">{termos.length ? "Altere os filtros para ver outros registros." : "Os termos de cessão cadastrados aparecerão aqui."}</p></div>
        : <div className="grid gap-3">{filtrados.map((termo) => {
          const status = situacao(termo);
          const badge = status === "Vigente" ? "bg-emerald-50 text-emerald-700" : status === "Vencido" ? "bg-rose-50 text-rose-700" : status === "Próximo do vencimento" ? "bg-amber-50 text-amber-800" : "bg-muted text-muted-foreground";
          return <article key={termo.id} className="rounded-xl border bg-card p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <input type="checkbox" className="size-4 accent-primary" checked={termosSelecionados.includes(termo.id)} onChange={() => alternarSelecao(termo.id)} aria-label={`Selecionar ${termo.numero_termo}`} />
                  <h2 className="font-semibold">{termo.numero_termo}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${badge}`}>{status}</span>
                </div>
                <p className="mt-2 flex items-center gap-2 text-sm text-foreground"><Building2 className="size-4 shrink-0 text-muted-foreground" />{termo.orgao_cessionario}</p>
                <div className="mt-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Patrimônios vinculados ({vinculos.filter((v) => v.termo_id === termo.id).length}):</span>{" "}
                  {vinculos.filter((v) => v.termo_id === termo.id).length
                    ? vinculos.filter((v) => v.termo_id === termo.id).map((v) => patrimonios.find((p) => p.id === v.patrimonio_id)?.numero ?? "Tombamento não localizado").join(", ")
                    : "Nenhum bem vinculado"}
                </div>
                {termo.localizacao_atual && <p className="mt-1 text-sm text-muted-foreground"><span className="font-medium text-foreground">Localização atual:</span> {termo.localizacao_atual}</p>}
                {isAdmin && termo.processo_sei && <p className="mt-1 text-sm text-muted-foreground">Processo SEI: {termo.processo_sei}</p>}
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" /> Assinatura: {dataBR(termo.data_assinatura)}</span>
                  <span>Vigência: {dataBR(termo.vigencia_inicio)} a {dataBR(termo.vigencia_fim)}</span>
                </div>
                {termo.observacoes && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{termo.observacoes}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" disabled={exportandoPdf} onClick={() => void exportarPdfIndividual(termo)}><FileText className="size-4" /> Gerar PDF</Button>
                {papeis?.conferente && termo.arquivo_path && <Button type="button" size="sm" variant="outline" onClick={() => abrirPdf(termo.arquivo_path!)}><Download className="size-4" /> Visualizar anexo</Button>}
                {isAdmin && <><Button type="button" size="sm" variant="outline" onClick={() => abrirEdicao(termo)}><Pencil className="size-4" /> Editar</Button><Button type="button" size="sm" variant="destructive" onClick={() => void excluir(termo)}><Trash2 className="size-4" /> Excluir</Button></>}
              </div>
            </div>
          </article>;
        })}</div>}
    </div>
  );
}
