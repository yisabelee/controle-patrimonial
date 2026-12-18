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
