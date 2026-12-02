import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hojeEmSaoPaulo } from "@savepoint/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import type { Jogo } from "@/services/jogos";
import { TelaEstatisticas } from "./TelaEstatisticas";

const ANO = Number(hojeEmSaoPaulo().slice(0, 4));
let jogos: Jogo[];
vi.mock("@/hooks/useJogos", () => ({ useJogos: () => ({ data: jogos, isPending: false, isError: false }) }));
vi.mock("@/hooks/useSessoes", () => ({ useTodasSessoes: () => ({ data: [{ jogadoEm: `${ANO}-11-29`, minutos: 120 }, { jogadoEm: `${ANO - 1}-05-01`, minutos: 60 }], isPending: false, isError: false }) }));
vi.mock("@/hooks/usePerfil", () => ({ usePerfil: () => ({ data: { meta_anual: 3 } }) }));

beforeEach(() => {
  jogos = [
    umJogo({ titulo: "Outer Wilds", status: "concluido", concluidoEm: `${ANO}-11-04`, iniciadoEm: `${ANO}-10-01`, nota: 5, minutosJogados: 1320, generos: ["Exploração"] }),
    umJogo({ titulo: "Stardew Valley", status: "concluido", concluidoEm: `${ANO}-04-22`, nota: 4, minutosJogados: 3840 }),
    umJogo({ titulo: "Antigo", status: "concluido", concluidoEm: `${ANO - 1}-06-01`, nota: 3, minutosJogados: 600 }),
    umJogo({ titulo: "Hollow Knight", status: "jogando", minutosJogados: 1920, plataformaId: "switch", plataformaNome: "Nintendo Switch" }),
  ];
});

describe("TelaEstatisticas", () => {
  it("mostra os números do ano atual, com a meta", () => {
    renderizar(<TelaEstatisticas />);
    expect(screen.getByRole("radio", { name: String(ANO) })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText(`Zerados em ${ANO}`).parentElement).toHaveTextContent("2meta pessoal: 3");
    expect(screen.getByText(`Horas em ${ANO}`).parentElement).toHaveTextContent("2 hem 1 sessão registrada");
    expect(screen.getByText("Nota média").parentElement).toHaveTextContent("4,5 ♥");
  });

  it("os blocos por mês dizem qual jogo foi zerado", () => {
    renderizar(<TelaEstatisticas />);
    const grafico = screen.getByRole("region", { name: `Zerados por mês em ${ANO}` });
    expect(within(grafico).getByLabelText("Outer Wilds, zerado em nov")).toBeInTheDocument();
  });

  it("“Sempre” soma as horas de todos os jogos e esconde o gráfico por mês", async () => {
    renderizar(<TelaEstatisticas />);
    await userEvent.click(screen.getByRole("radio", { name: "Sempre" }));
    expect(screen.getByText("Horas desde sempre").parentElement).toHaveTextContent("128 h");
    expect(screen.queryByRole("region", { name: /Zerados por mês/ })).toBeNull();
    expect(within(screen.getByRole("region", { name: "Concluídos por ano" })).getAllByRole("listitem")).toHaveLength(2);
  });

  it("biblioteca vazia convida a começar", () => {
    jogos = [];
    renderizar(<TelaEstatisticas />);
    expect(screen.getByText("Seus números vão aparecer aqui")).toBeInTheDocument();
  });
});
