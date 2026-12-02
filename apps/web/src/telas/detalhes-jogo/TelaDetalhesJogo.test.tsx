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
  useAtualizarJogo: () => ({ mutate, isPending: false }),
  mensagemDoStatus: (t: string) => `${t} mudou.`,
  useRemoverJogo: () => ({ mutate: remover, isPending: false }),
  usePlataformas: () => ({ data: [{ id: "pc", nome: "PC" }, { id: "switch", nome: "Nintendo Switch" }] }),
  useLinhaDoTempo: () => ({ isPending: false, isError: false, data: [{ chave: "a", data: "2026-11-29", titulo: "Sessão de 2 h", nota: "Passei da Hornet.", tipo: "sessao", status: "jogando" }] }),
}));

const hk = umJogo({ titulo: "Hollow Knight", status: "jogando", minutosJogados: 1920, iniciadoEm: "2026-03-12", generos: ["Metroidvania"], ano: 2017, estudio: "Team Cherry" });

beforeEach(() => {
  [mudar, mutate, remover, push].forEach((f) => f.mockReset());
  consulta = { data: hk, isPending: false, isError: false, refetch: vi.fn() };
});

const barra = () => screen.getByRole("region", { name: "Alterações não salvas" });
const salvar = () => userEvent.click(within(barra()).getByRole("button", { name: "Salvar" }));

describe("TelaDetalhesJogo", () => {
  it("mostra os dados do jogo e a linha do tempo, sem barra de salvar", () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hollow Knight" })).toBeInTheDocument();
    expect(screen.getByText("2017 · Team Cherry")).toBeInTheDocument();
    expect(screen.getByLabelText("Horas jogadas: horas")).toHaveValue("32");
    expect(screen.getByText("Passei da Hornet.")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Alterações não salvas" })).toBeNull();
  });

  it("nada é gravado até clicar em Salvar; salva tudo de uma vez", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("radio", { name: "4 corações" }));
    const horas = screen.getByLabelText("Horas jogadas: horas");
    await userEvent.clear(horas);
    await userEvent.type(horas, "120");
    await userEvent.type(screen.getByRole("textbox", { name: "Anotações" }), "Falta o último chefe");
    expect(mutate).not.toHaveBeenCalled();
    await salvar();
    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0]![0]).toEqual({ id: hk.id, campos: { nota: 4, minutosJogados: 7200, anotacoes: "Falta o último chefe" } });
  });

  it("Descartar volta ao que está salvo", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("button", { name: "Mais 1 hora" }));
    expect(screen.getByLabelText("Horas jogadas: horas")).toHaveValue("33");
    await userEvent.click(within(barra()).getByRole("button", { name: "Descartar" }));
    expect(screen.getByLabelText("Horas jogadas: horas")).toHaveValue("32");
    expect(screen.queryByRole("region", { name: "Alterações não salvas" })).toBeNull();
    expect(mutate).not.toHaveBeenCalled();
  });

  it("mudar o status entra no rascunho e sugere a conclusão; voltar desfaz", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    const grupo = screen.getByRole("radiogroup", { name: "Status" });
    expect(within(grupo).getByRole("radio", { name: "Jogando" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(within(grupo).getByRole("radio", { name: "Concluído" }));
    expect(mudar).not.toHaveBeenCalled();
    expect(within(screen.getByRole("radiogroup", { name: "Zerei em" })).getByRole("radio", { name: "Hoje" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(within(grupo).getByRole("radio", { name: "Jogando" }));
    expect(screen.queryByRole("region", { name: "Alterações não salvas" })).toBeNull();
    await userEvent.click(within(grupo).getByRole("radio", { name: "Concluído" }));
    await salvar();
    expect(mutate.mock.calls[0]![0].campos).toMatchObject({ status: "concluido", concluidoEm: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });

  it("a prioridade só aparece para jogos na fila", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.queryByRole("radiogroup", { name: "Prioridade na fila" })).toBeNull();
    consulta = { ...consulta, data: { ...hk, status: "quero_jogar", posicaoFila: 1, iniciadoEm: null } };
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("radio", { name: "Alta" }));
    await salvar();
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { prioridade: "alta" } }, expect.anything());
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

  it("datas: digitada em dd/mm/aaaa, só vale completa, e bloqueia o Salvar enquanto falta", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    const campo = screen.getByLabelText("Comecei em: data");
    expect(campo).toHaveValue("12/03/2026");
    await userEvent.clear(campo);
    await userEvent.type(campo, "0411");
    expect(campo).toHaveValue("04/11");
    await userEvent.tab();
    expect(within(barra()).getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(barra()).toHaveTextContent("Complete as datas antes de salvar.");
    await userEvent.type(campo, "2019");
    expect(campo).toHaveValue("04/11/2019");
    await salvar();
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { iniciadoEm: "2019-11-04" } }, expect.anything());
  });

  it("início “Não lembro” e a conclusão só aparece para zerados", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.queryByRole("radiogroup", { name: "Zerei em" })).toBeNull();
    const inicio = screen.getByRole("radiogroup", { name: "Comecei em" });
    expect(within(inicio).getByRole("radio", { name: "Outra data…" })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(within(inicio).getByRole("radio", { name: "Não lembro" }));
    await salvar();
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { iniciadoEm: null } }, expect.anything());
  });

  it("zerado com a data para conferir mostra o aviso e confirma", async () => {
    consulta = { ...consulta, data: { ...hk, status: "concluido", iniciadoEm: null, concluidoEm: "2026-11-01", revisarConclusao: true, nota: 5 } };
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    expect(screen.getByText("Confira quando você zerou")).toBeInTheDocument();
    const fim = screen.getByRole("radiogroup", { name: "Zerei em" });
    expect(within(fim).queryByRole("radio", { name: "Não lembro" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "A data está certa" }));
    expect(screen.queryByText("Confira quando você zerou")).toBeNull();
    await salvar();
    expect(mutate).toHaveBeenLastCalledWith({ id: hk.id, campos: { revisarConclusao: false } }, expect.anything());
  });

  it("com mudanças, sair por um link pergunta antes", async () => {
    renderizar(<TelaDetalhesJogo jogoId={hk.id} />);
    await userEvent.click(screen.getByRole("button", { name: "Mais 1 hora" }));
    await userEvent.click(screen.getByRole("link", { name: "Biblioteca" }));
    const dialogo = screen.getByRole("dialog", { name: "Sair sem salvar?" });
    expect(push).not.toHaveBeenCalled();
    await userEvent.click(within(dialogo).getByRole("button", { name: "Sair sem salvar" }));
    expect(push).toHaveBeenCalledWith("/biblioteca");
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
});
