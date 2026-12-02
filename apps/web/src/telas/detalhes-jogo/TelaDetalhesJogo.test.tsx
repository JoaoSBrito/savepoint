import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import type { Jogo } from "@/services/jogos";
import { TelaDetalhesJogo } from "./TelaDetalhesJogo";

const mudar = vi.fn();
const mutate = vi.fn();
const remover = vi.fn();
const push = vi.fn();
let consulta: { data?: Jogo | null; isPending: boolean; isError: boolean; error?: Error; refetch: () => void };

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useJogos", () => ({
  useJogo: () => consulta,
  useMudarStatus: () => ({ mudar }),
  useAtualizarJogo: () => ({ mutate }),
  useRemoverJogo: () => ({ mutate: remover, isPending: false }),
  usePlataformas: () => ({ data: [{ id: "pc", nome: "PC" }, { id: "switch", nome: "Nintendo Switch" }] }),
  useLinhaDoTempo: () => ({ isPending: false, isError: false, data: [{ chave: "a", data: "2026-11-29", titulo: "Sessão de 2 h", nota: "Passei da Hornet.", tipo: "sessao", status: "jogando" }] }),
}));

const hk = umJogo({ titulo: "Hollow Knight", status: "jogando", minutosJogados: 1920, iniciadoEm: "2026-03-12", generos: ["Metroidvania"], ano: 2017, estudio: "Team Cherry" });

beforeEach(() => {
  [mudar, mutate, remover, push].forEach((f) => f.mockReset());
  consulta = { data: hk, isPending: false, isError: false, refetch: vi.fn() };
});

describe("TelaDetalhesJogo", () => {
  it("mostra os dados do jogo e a linha do tempo", () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hollow Knight" })).toBeInTheDocument();
    expect(screen.getByText("2017 · Team Cherry")).toBeInTheDocument();
    expect(screen.getByText("32 h")).toBeInTheDocument();
    expect(screen.getByText("Passei da Hornet.")).toBeInTheDocument();
  });

  it("muda o status com um clique", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    const grupo = screen.getByRole("radiogroup", { name: "Status — um clique para mudar" });
    expect(within(grupo).getByRole("radio", { name: "Jogando" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(within(grupo).getByRole("radio", { name: "Pausado" }));
    expect(mudar).toHaveBeenCalledWith(hk, "pausado");
  });

  it("salva nota e horas", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("radio", { name: "4 corações" }));
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { nota: 4 } });
    await userEvent.click(screen.getByRole("button", { name: "Mais 1 hora" }));
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { minutosJogados: 1980 } });
  });

  it("a prioridade só aparece para jogos na fila", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.queryByRole("radiogroup", { name: "Prioridade na fila" })).toBeNull();
    consulta = { ...consulta, data: { ...hk, status: "quero_jogar", posicaoFila: 1 } };
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("radio", { name: "Alta" }));
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { prioridade: "alta" } });
  });

  it("salva as anotações sozinho depois de parar de digitar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await user.type(screen.getByRole("textbox", { name: "Anotações" }), "Falta o último chefe");
    expect(screen.getByText("Salvando…")).toBeInTheDocument();
    vi.advanceTimersByTime(900);
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { anotacoes: "Falta o último chefe" } });
    vi.useRealTimers();
  });

  it("convida a dar nota depois de zerar", () => {
    consulta = { ...consulta, data: { ...hk, status: "concluido", concluidoEm: "2026-11-30" } };
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.getByText("Jogo zerado!")).toBeInTheDocument();
  });

  it("avisa quando a conclusão está antes do início", () => {
    consulta = { ...consulta, data: { ...hk, concluidoEm: "2026-01-01" } };
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.getByRole("alert")).toHaveTextContent("antes da data em que começou");
  });

  it("remove só depois de confirmar", async () => {
    remover.mockImplementation((_j, { onSuccess }) => onSuccess());
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("button", { name: "Remover" }));
    const dialogo = screen.getByRole("dialog", { name: "Remover Hollow Knight da toca?" });
    await userEvent.click(within(dialogo).getByRole("button", { name: "Remover" }));
    expect(remover).toHaveBeenCalledWith(hk, expect.anything());
    expect(push).toHaveBeenCalledWith("/biblioteca");
  });

  it("jogo inexistente leva de volta à biblioteca", () => {
    consulta = { data: null, isPending: false, isError: false, refetch: vi.fn() };
    renderizar(<TelaDetalhesJogo jogoId="x" />);
    expect(screen.getByText("Esse jogo não está na sua toca")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a biblioteca" })).toHaveAttribute("href", "/biblioteca");
  });

  it("início “Não lembro” e a conclusão só aparece para zerados", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.queryByRole("radiogroup", { name: "Zerei em" })).toBeNull();
    const inicio = screen.getByRole("radiogroup", { name: "Comecei em" });
    expect(within(inicio).getByRole("radio", { name: "Outra data…" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText("Comecei em: data")).toHaveValue("2026-03-12");
    await userEvent.click(within(inicio).getByRole("radio", { name: "Não lembro" }));
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { iniciadoEm: null } });
  });

  it("zerado com a data para conferir mostra o aviso e confirma", async () => {
    consulta = { ...consulta, data: { ...hk, status: "concluido", iniciadoEm: null, concluidoEm: "2026-11-01", revisarConclusao: true, nota: 5 } };
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.getByText("Confira quando você zerou")).toBeInTheDocument();
    const fim = screen.getByRole("radiogroup", { name: "Zerei em" });
    expect(within(fim).queryByRole("radio", { name: "Não lembro" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "A data está certa" }));
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { revisarConclusao: false } });
  });
});
