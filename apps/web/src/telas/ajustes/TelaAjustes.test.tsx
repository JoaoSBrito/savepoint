import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import { TelaAjustes } from "./TelaAjustes";

const setMode = vi.fn();
const atualizarPerfil = vi.fn();
const salvarPlataformas = vi.fn();
const importarBackup = vi.fn();
const montarBackupDaConta = vi.fn();
const baixarArquivo = vi.fn();
const invalidateQueries = vi.fn();
let perfil: { tema: string; meta_anual: number | null; ultimo_backup_em: string | null };

vi.mock("@mui/material/styles", async (original) => ({ ...(await original<object>()), useColorScheme: () => ({ setMode }) }));
vi.mock("@tanstack/react-query", async (original) => ({ ...(await original<object>()), useQueryClient: () => ({ invalidateQueries }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/hooks/usePerfil", () => ({ usePerfil: () => ({ data: { id: "p", ...perfil } }), useAtualizarPerfil: () => ({ mutate: atualizarPerfil }) }));
vi.mock("@/hooks/useCatalogo", () => ({ useMinhasPlataformas: () => ({ data: ["pc"], isPending: false }), useSalvarMinhasPlataformas: () => ({ mutate: salvarPlataformas }) }));
vi.mock("@/hooks/useJogos", () => ({
  usePlataformas: () => ({ data: [{ id: "pc", nome: "PC" }, { id: "switch", nome: "Nintendo Switch" }], isPending: false }),
  useJogos: () => ({ data: [umJogo({ idExterno: 1, plataformaId: "pc", titulo: "Hollow Knight" })] }),
}));
vi.mock("@/services/backup", () => ({
  importarBackup: (...a: unknown[]) => importarBackup(...a),
  montarBackupDaConta: () => montarBackupDaConta(),
  baixarArquivo: (...a: unknown[]) => baixarArquivo(...a),
}));

const umBackup = (jogos: { id_externo: number; plataforma_id: string }[]) => ({
  formato: "savepoint-backup", versao: 1, exportado_em: "2026-11-01T10:00:00Z", perfil: { tema: "escuro", meta_anual: 10 }, plataformas: ["pc"],
  jogos: jogos.map((j) => ({
    catalogo: { id_externo: j.id_externo, titulo: `Jogo ${j.id_externo}`, ano: null, estudio: null, generos: [], plataformas: [], capa_url: null, duracao_media_min: null },
    plataforma_id: j.plataforma_id, status: "quero_jogar", prioridade: null, posicao_fila: null, nota: null, minutos_jogados: 0, iniciado_em: null, concluido_em: null, anotacoes: "", criado_em: "2026-01-01T00:00:00Z", sessoes: [], historico: [],
  })),
});
const enviar = (conteudo: string, nome = "savepoint-backup.json") => {
  const arquivo = new File([conteudo], nome, { type: "application/json" });
  fireEvent.change(screen.getByLabelText("Arquivo de backup"), { target: { files: [arquivo] } });
};

beforeEach(() => {
  [setMode, atualizarPerfil, salvarPlataformas, importarBackup, montarBackupDaConta, baixarArquivo, invalidateQueries].forEach((f) => f.mockReset());
  perfil = { tema: "auto", meta_anual: null, ultimo_backup_em: null };
});

describe("TelaAjustes", () => {
  it("troca o tema na hora e salva na conta", async () => {
    renderizar(<TelaAjustes email="voce@email.com" />);
    expect(screen.getByRole("radio", { name: /Automático/ })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("radio", { name: /Escuro/ }));
    expect(setMode).toHaveBeenCalledWith("dark");
    expect(atualizarPerfil).toHaveBeenCalledWith({ tema: "escuro" });
    expect(screen.getByText("voce@email.com")).toBeInTheDocument();
  });

  it("liga e desliga plataformas e define a meta", async () => {
    renderizar(<TelaAjustes email={null} />);
    await userEvent.click(screen.getByRole("button", { name: "+ Nintendo Switch" }));
    expect(salvarPlataformas).toHaveBeenCalledWith(["pc", "switch"], expect.anything());
    await userEvent.click(screen.getByRole("button", { name: "Definir uma meta" }));
    expect(atualizarPerfil).toHaveBeenCalledWith({ meta_anual: 12 });
  });

  it("lembra de fazer backup e exporta o JSON", async () => {
    montarBackupDaConta.mockResolvedValue(umBackup([{ id_externo: 1, plataforma_id: "pc" }]));
    renderizar(<TelaAjustes email={null} />);
    expect(screen.getByText(/Você ainda não fez nenhum backup. Que tal salvar uma cópia agora\?/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Exportar backup (.json)" }));
    await waitFor(() => expect(baixarArquivo).toHaveBeenCalledWith(expect.stringMatching(/^savepoint-backup-\d{4}-\d{2}-\d{2}\.json$/), expect.stringContaining('"savepoint-backup"'), "application/json"));
    expect(atualizarPerfil).toHaveBeenCalledWith({ ultimo_backup_em: expect.any(String) });
  });

  it("exporta a planilha CSV", async () => {
    renderizar(<TelaAjustes email={null} />);
    await userEvent.click(screen.getByRole("button", { name: "Exportar planilha (.csv)" }));
    expect(baixarArquivo).toHaveBeenCalledWith(expect.stringMatching(/\.csv$/), expect.stringContaining("Hollow Knight"), "text/csv;charset=utf-8");
  });

  it("explica quando o arquivo não é um backup", async () => {
    renderizar(<TelaAjustes email={null} />);
    enviar('{"a": 1}');
    expect(await screen.findByRole("alert")).toHaveTextContent("Esse arquivo não parece um backup do Save Point.");
  });

  it("importa mesclando: mostra o resumo, conta os repetidos e recarrega tudo", async () => {
    importarBackup.mockResolvedValue({ importados: 1, ignorados: 1, sessoes: 0 });
    renderizar(<TelaAjustes email={null} />);
    enviar(JSON.stringify(umBackup([{ id_externo: 1, plataforma_id: "pc" }, { id_externo: 2, plataforma_id: "pc" }])));
    const dialogo = await screen.findByRole("dialog", { name: "Importar backup" });
    expect(dialogo).toHaveTextContent("1 novo, 1 repetido fica como está");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Importar" }));
    expect(importarBackup).toHaveBeenCalledWith(expect.objectContaining({ formato: "savepoint-backup" }), false);
    await waitFor(() => expect(invalidateQueries).toHaveBeenCalled());
  });

  it("substituir avisa que apaga a biblioteca atual", async () => {
    importarBackup.mockResolvedValue({ importados: 2, ignorados: 0, sessoes: 0 });
    renderizar(<TelaAjustes email={null} />);
    enviar(JSON.stringify(umBackup([{ id_externo: 2, plataforma_id: "pc" }])));
    const dialogo = await screen.findByRole("dialog", { name: "Importar backup" });
    await userEvent.click(within(dialogo).getByRole("radio", { name: "Substituir" }));
    expect(within(dialogo).getByRole("alert")).toHaveTextContent("A biblioteca atual será apagada");
    await userEvent.click(within(dialogo).getByRole("button", { name: "Apagar e importar" }));
    expect(importarBackup).toHaveBeenCalledWith(expect.anything(), true);
  });
});
