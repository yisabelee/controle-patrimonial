import { beforeEach, describe, expect, it, vi } from "vitest";
import { baixarPdfTermo, listarTermosCessao, listarVinculosTermos, type Termo } from "@/lib/termos-cessao";

const { rpcMock, fromMock, storageFromMock, downloadMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  fromMock: vi.fn(),
  storageFromMock: vi.fn(),
  downloadMock: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: rpcMock, from: fromMock, storage: { from: storageFromMock } },
}));

function termo(id: string): Termo {
  return {
    id,
    numero_termo: `Termo ${id}`,
    orgao_cessionario: "Órgão",
    localizacao_atual: null,
    processo_sei: null,
    data_assinatura: null,
    vigencia_inicio: null,
    vigencia_fim: null,
    observacoes: null,
    arquivo_path: null,
    arquivo_nome: null,
    created_at: "2026-12-16T00:00:00Z",
  };
}

describe("consulta de Termos de Cessão", () => {
  beforeEach(() => {
    rpcMock.mockReset();
    fromMock.mockReset();
    storageFromMock.mockReset();
    downloadMock.mockReset();
    storageFromMock.mockReturnValue({ download: downloadMock });
  });

  it("usa a consulta segura e mantém SEI e PDF ausentes para visitantes", async () => {
    const range = vi.fn().mockResolvedValue({ data: [termo("publico")], error: null });
    rpcMock.mockReturnValue({ range });

    const registros = await listarTermosCessao();

    expect(rpcMock).toHaveBeenCalledWith("listar_termos_cessao");
    expect(fromMock).not.toHaveBeenCalled();
    expect(registros[0]?.processo_sei).toBeNull();
    expect(registros[0]?.arquivo_path).toBeNull();
  });

  it("carrega todas as páginas dos vínculos patrimoniais", async () => {
    const primeira = Array.from({ length: 1000 }, (_, indice) => ({
      termo_id: "termo",
      patrimonio_id: `bem-${indice}`,
    }));
    const range = vi.fn()
      .mockResolvedValueOnce({ data: primeira, error: null })
      .mockResolvedValueOnce({ data: [{ termo_id: "termo", patrimonio_id: "bem-1000" }], error: null });
    const builder = { order: vi.fn(), range };
    builder.order.mockReturnValue(builder);
    fromMock.mockReturnValue({ select: vi.fn().mockReturnValue(builder) });

    const registros = await listarVinculosTermos();

    expect(registros).toHaveLength(1001);
    expect(range).toHaveBeenNthCalledWith(1, 0, 999);
    expect(range).toHaveBeenNthCalledWith(2, 1000, 1999);
  });

  it("baixa o PDF com uma nova verificação de acesso, sem link temporário", async () => {
    const arquivo = new Blob(["conteúdo"], { type: "application/pdf" });
    downloadMock.mockResolvedValue({ data: arquivo, error: null });

    await expect(baixarPdfTermo("termos/documento.pdf")).resolves.toBe(arquivo);

    expect(storageFromMock).toHaveBeenCalledWith("termos-cessao");
    expect(downloadMock).toHaveBeenCalledWith("termos/documento.pdf");
  });
});
