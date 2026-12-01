import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hojeEmSaoPaulo } from "@savepoint/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import type { Jogo } from "@/services/jogos";
import { usePreferencias } from "@/stores/preferencias";
import { resumoDoJogando } from "./CardJogando";
import { TelaInicio, textoDoSubtitulo } from "./TelaInicio";

const mudar = vi.fn();
const push = vi.fn();
let jogos: Jogo[];
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useJogos", () => ({ useJogos: () => ({ data: jogos, isPending: false, isError: false }), useMudarStatus: () => ({ mudar }) }));
vi.mock("@/hooks/useSessoes", () => ({ useSessoesDoAno: () => ({ data: [{ jogadoEm: `${hojeEmSaoPaulo().slice(0, 4)}-03-01`, minutos: 150 }], isError: false }), useRegistrarSessao: () => ({ mutate: vi.fn(), isPending: false }) }));

const ANO = hojeEmSaoPaulo().slice(0, 4);
beforeEach(() => {
  mudar.mockReset();
  push.mockReset();
  usePreferencias.setState({ lembretesDispensados: {} });
  jogos = [
    umJogo({ titulo: "Hollow Knight", status: "jogando", minutosJogados: 1920, duracaoMediaMin: 2400, generos: ["Metroidvania"] }),
    umJogo({ titulo: "Hades II", posicaoFila: 1, prioridade: "alta" }),
    umJogo({ titulo: "Sea of Stars", posicaoFila: 2, prioridade: "media" }),
    umJogo({ titulo: "Outer Wilds", status: "concluido", concluidoEm: `${ANO}-11-04` }),
    umJogo({ titulo: "Tunic", status: "pausado", atualizadoEm: "2024-08-10T10:00:00Z" }),
  ];
});

describe("TelaInicio", () => {
  it("mostra jogando, a fila e o resumo do ano", () => {
    renderizar(<TelaInicio />);
    expect(screen.getByText("Você tem 1 jogo em andamento e 2 esperando na fila.")).toBeInTheDocument();
    const jogando = screen.getByRole("region", { name: "Jogando agora" });
    expect(within(jogando).getByRole("progressbar", { name: "80% da duração média" })).toBeInTheDocument();
    const fila = screen.getByRole("region", { name: "Próximos da fila" });
    expect(within(fila).getAllByRole("listitem").map((li) => li.textContent?.includes("#1"))).toEqual([true, false]);
    const resumo = screen.getByRole("region", { name: `Resumo de ${ANO}` });
    expect(within(resumo).getByText("o último foi Outer Wilds")).toBeInTheDocument();
    expect(within(resumo).getByText("2 h")).toBeInTheDocument();
  });

  it("abre o registro de sessão a partir do card", async () => {
    renderizar(<TelaInicio />);
    await userEvent.click(screen.getByRole("button", { name: "+ Registrar sessão" }));
    expect(screen.getByRole("dialog", { name: "Registrar sessão" })).toBeInTheDocument();
  });

  it("sem nada em andamento, oferece começar o próximo da fila", async () => {
    jogos = jogos.filter((j) => j.status !== "jogando");
    renderizar(<TelaInicio />);
    await userEvent.click(screen.getByRole("button", { name: "Começar Hades II" }));
    expect(mudar).toHaveBeenCalledWith(expect.objectContaining({ titulo: "Hades II" }), "jogando");
  });

  it("lembra com carinho do pausado esquecido, e dá para dispensar", async () => {
    renderizar(<TelaInicio />);
    const lembrete = screen.getByRole("complementary", { name: "Lembrete" });
    expect(lembrete).toHaveTextContent("Tunic está pausado desde agosto de 2024");
    await userEvent.click(within(lembrete).getByRole("button", { name: "Agora não" }));
    expect(screen.queryByRole("complementary", { name: "Lembrete" })).toBeNull();
  });

  it("a busca leva para a biblioteca", async () => {
    renderizar(<TelaInicio />);
    await userEvent.type(screen.getByRole("textbox", { name: "Buscar na biblioteca" }), "hades{Enter}");
    expect(push).toHaveBeenCalledWith("/biblioteca?busca=hades");
  });
});

describe("resumoDoJogando", () => {
  it("junta horas, última sessão e progresso", () => {
    expect(resumoDoJogando(umJogo({ minutosJogados: 1920, duracaoMediaMin: 2400, ultimaSessaoEm: "2026-11-30" }), "2026-12-01")).toBe("32 h · último jogo ontem · 80% da duração média");
    expect(resumoDoJogando(umJogo({ minutosJogados: 0 }), "2026-12-01")).toBe("0 h");
  });
});

describe("textoDoSubtitulo", () => {
  it("nunca fala em “0 jogos”", () => {
    expect(textoDoSubtitulo(2, 6)).toBe("Você tem 2 jogos em andamento e 6 esperando na fila.");
    expect(textoDoSubtitulo(1, 0)).toBe("Você tem 1 jogo em andamento.");
    expect(textoDoSubtitulo(0, 6)).toBe("6 jogos esperando na fila.");
    expect(textoDoSubtitulo(0, 0)).toBe("Sua toca está vazia por enquanto.");
  });
  it("jogo além da duração média", () => {
    expect(resumoDoJogando(umJogo({ minutosJogados: 1080, duracaoMediaMin: 960 }), "2026-12-01")).toBe("18 h · passou da duração média");
  });
});
