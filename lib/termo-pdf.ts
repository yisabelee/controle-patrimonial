import type { PatrimonioView } from "@/lib/patrimonio";
import type { Termo, VinculoTermo } from "@/lib/termos-cessao";

function dataBR(value: string | null | undefined): string {
  if (!value) return "Não informada";
  const [ano, mes, dia] = value.slice(0, 10).split("-");
  return dia && mes && ano ? `${dia}/${mes}/${ano}` : "Não informada";
}

function texto(value: string | null | undefined): string {
  return value?.trim() || "Não informado";
}

function nomeArquivo(numero: string): string {
  const seguro = numero.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  return `termo_cessao_${seguro || "relatorio"}.pdf`;
}

/**
 * Gera um relatório completo com os dados do termo e todos os bens vinculados.
 * O processo SEI só é incluído quando o chamador possui perfil ADM, respeitando
 * a restrição aplicada pela consulta segura do banco.
 */
export async function exportarTermoCessaoPdf(
  termo: Termo,
  vinculos: VinculoTermo[],
  patrimonios: PatrimonioView[],
  incluirProcessoSei: boolean,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const largura = doc.internal.pageSize.getWidth();
  const altura = doc.internal.pageSize.getHeight();
  const azul: [number, number, number] = [54, 93, 119];
  const dourado: [number, number, number] = [226, 162, 42];
  const ids = new Set(vinculos.filter((v) => v.termo_id === termo.id).map((v) => v.patrimonio_id));
  const bens = patrimonios.filter((p) => ids.has(p.id) && !p.is_teste)
    .sort((a, b) => a.numero.localeCompare(b.numero, "pt-BR", { numeric: true }));
  const emitidoEm = new Date().toLocaleString("pt-BR");

  doc.setProperties({
    title: `Termo de Cessão - ${termo.numero_termo}`,
    subject: "Relatório completo do Termo de Cessão e bens patrimoniais vinculados",
    author: "Fundação de Apoio à Pesquisa do Distrito Federal - FAPDF",
    creator: "Controle Patrimonial FAPDF",
  });

  doc.setFillColor(...azul);
  doc.rect(0, 0, largura, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("GOVERNO DO DISTRITO FEDERAL", 14, 11);
  doc.setFontSize(12);
  doc.text("FUNDAÇÃO DE APOIO À PESQUISA DO DISTRITO FEDERAL – FAPDF", 14, 19);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("CONTROLE PATRIMONIAL · RELATÓRIO DE TERMO DE CESSÃO", 14, 25);
  doc.setTextColor(35, 45, 55);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(termo.numero_termo, 14, 40);
  doc.setDrawColor(...dourado);
  doc.setLineWidth(1.2);
  doc.line(14, 44, largura - 14, 44);

  const dados: string[][] = [
    ["Órgão cessionário", texto(termo.orgao_cessionario), "Localização atual", texto(termo.localizacao_atual)],
    ["Data de assinatura", dataBR(termo.data_assinatura), "Início da vigência", dataBR(termo.vigencia_inicio)],
    ["Fim da vigência", dataBR(termo.vigencia_fim), "Situação do prazo", termo.vigencia_fim
      ? (new Date(`${termo.vigencia_fim}T23:59:59`).getTime() >= Date.now() ? "Dentro do prazo" : "Prazo encerrado")
      : "Sem prazo informado"],
  ];
  if (incluirProcessoSei) {
    dados.push(["Processo SEI", texto(termo.processo_sei), "Documento anexado", texto(termo.arquivo_nome)]);
  } else {
    dados.push(["Documento anexado", texto(termo.arquivo_nome), "Processo SEI", "Informação restrita"]);
  }

  autoTable(doc, {
    startY: 49,
    margin: { left: 14, right: 14 },
    body: dados,
    theme: "grid",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 3, textColor: [45, 55, 65], lineColor: [220, 225, 230] },
    columnStyles: {
      0: { fontStyle: "bold", fillColor: [239, 243, 246], cellWidth: 38 },
      1: { cellWidth: 92 },
      2: { fontStyle: "bold", fillColor: [239, 243, 246], cellWidth: 38 },
      3: { cellWidth: "auto" },
    },
  });

  let y = (doc as any).lastAutoTable.finalY + 9;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...azul);
  doc.text(`BENS PATRIMONIAIS VINCULADOS (${bens.length})`, 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [[
      "Tombamento", "Descrição do bem", "Setor da carga", "Localização",
      "Responsável pelo uso", "Última conferência", "Status", "Observações",
    ]],
    body: bens.length ? bens.map((bem) => [
      bem.numero,
      bem.descricao,
      bem.setor,
      bem.localizacao,
      texto(bem.responsavel_uso),
      dataBR(bem.ultima_conferencia),
      bem.status === "encontrado" ? "Encontrado"
        : bem.status === "nao_encontrado" ? "Não encontrado" : "Pendente",
      texto(bem.observacoes),
    ]) : [["—", "Nenhum bem vinculado a este termo.", "", "", "", "", "", ""]],
    theme: "grid",
    headStyles: { fillColor: azul, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
    styles: { font: "helvetica", fontSize: 7.5, cellPadding: 2.2, overflow: "linebreak", valign: "top", textColor: [45, 55, 65], lineColor: [220, 225, 230] },
    alternateRowStyles: { fillColor: [247, 249, 250] },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 48 },
      2: { cellWidth: 32 },
      3: { cellWidth: 30 },
      4: { cellWidth: 34 },
      5: { cellWidth: 25 },
      6: { cellWidth: 24 },
      7: { cellWidth: "auto" },
    },
  });

  const observacoesY = (doc as any).lastAutoTable.finalY + 9;
  if (termo.observacoes?.trim()) {
    let posicao = observacoesY;
    if (posicao > altura - 28) {
      doc.addPage();
      posicao = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...azul);
    doc.text("OBSERVAÇÕES DO TERMO", 14, posicao);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(45, 55, 65);
    const linhas = doc.splitTextToSize(termo.observacoes, largura - 28);
    doc.text(linhas, 14, posicao + 6);
  }

  const totalPaginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    doc.setPage(pagina);
    doc.setDrawColor(210, 216, 222);
    doc.line(14, altura - 13, largura - 14, altura - 13);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 110, 120);
    doc.text(`Emitido em ${emitidoEm} · Controle Patrimonial FAPDF`, 14, altura - 7);
    doc.text(`Página ${pagina} de ${totalPaginas}`, largura - 14, altura - 7, { align: "right" });
  }

  doc.save(nomeArquivo(termo.numero_termo));
}


/** Gera um único PDF consolidado da listagem de Termos de Cessão, respeitando os filtros aplicados na tela. */
export async function exportarListaTermosCessaoPdf(
  termos: Termo[],
  vinculos: VinculoTermo[],
  patrimonios: PatrimonioView[],
  incluirProcessoSei: boolean,
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const largura = doc.internal.pageSize.getWidth();
  const azul: [number, number, number] = [54, 93, 119];
  const dourado: [number, number, number] = [226, 162, 42];
  const emitidoEm = new Date().toLocaleString("pt-BR");
  const dataHoje = new Date();
  dataHoje.setHours(0, 0, 0, 0);
  const data = (v: string | null) => v ? dataBR(v) : "—";
  const linhas = termos.map((termo) => {
    const ids = new Set(vinculos.filter((v) => v.termo_id === termo.id).map((v) => v.patrimonio_id));
    const bens = patrimonios.filter((p) => ids.has(p.id) && !p.is_teste);
    const prazo = termo.vigencia_fim
      ? (new Date(`${termo.vigencia_fim}T00:00:00`).getTime() < dataHoje.getTime() ? "Vencido" : "Vigente")
      : "Sem prazo";
    return [
      termo.numero_termo,
      termo.orgao_cessionario,
      termo.localizacao_atual || "—",
      bens.length ? bens.map((b) => `${b.numero} — ${b.descricao || "Descrição não informada"}`).join("\n") : "Nenhum bem vinculado",
      data(termo.data_assinatura),
      `${data(termo.vigencia_inicio)} a ${data(termo.vigencia_fim)}`,
      prazo,
      ...(incluirProcessoSei ? [termo.processo_sei || "—"] : []),
    ];
  });

  doc.setProperties({
    title: "Relação de Termos de Cessão",
    subject: "Relatório consolidado dos Termos de Cessão e bens vinculados",
    author: "Fundação de Apoio à Pesquisa do Distrito Federal - FAPDF",
    creator: "Controle Patrimonial FAPDF",
  });
  doc.setFillColor(...azul);
  doc.rect(0, 0, largura, 27, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("GOVERNO DO DISTRITO FEDERAL", 12, 10);
  doc.setFontSize(11);
  doc.text("FUNDAÇÃO DE APOIO À PESQUISA DO DISTRITO FEDERAL – FAPDF", 12, 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("CONTROLE PATRIMONIAL · RELAÇÃO DE TERMOS DE CESSÃO", 12, 23);
  doc.setTextColor(35, 45, 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Relação de Termos de Cessão", 12, 38);
  doc.setDrawColor(...dourado);
  doc.setLineWidth(1);
  doc.line(12, 42, largura - 12, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Total de termos: ${termos.length} · Emitido em ${emitidoEm}`, 12, 49);

  autoTable(doc, {
    startY: 54,
    margin: { left: 12, right: 12, bottom: 16 },
    head: [[
      "Número do termo", "Órgão cessionário", "Localização atual", "Bens vinculados (tombamento e descrição)",
      "Assinatura", "Vigência", "Situação", ...(incluirProcessoSei ? ["Processo SEI"] : []),
    ]],
    body: linhas.length ? linhas : [["Nenhum termo encontrado", "", "", "", "", "", "", ...(incluirProcessoSei ? [""] : [])]],
    theme: "grid",
    headStyles: { fillColor: azul, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7 },
    styles: { font: "helvetica", fontSize: 7, cellPadding: 2, overflow: "linebreak", valign: "top", textColor: [45, 55, 65] },
    columnStyles: { 3: { cellWidth: 72 } },
    alternateRowStyles: { fillColor: [247, 249, 250] },
  });

  const totalPaginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    doc.setPage(pagina);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 110, 120);
    doc.text("Controle Patrimonial FAPDF", 12, doc.internal.pageSize.getHeight() - 7);
    doc.text(`Página ${pagina} de ${totalPaginas}`, largura - 12, doc.internal.pageSize.getHeight() - 7, { align: "right" });
  }
  doc.save("relacao_termos_cessao.pdf");
}
