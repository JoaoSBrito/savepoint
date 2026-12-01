import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import type { Jogo } from "@/services/jogos";
import { usePreferencias } from "@/stores/preferencias";
import { TelaBiblioteca } from "./TelaBiblioteca";

const mudar = vi.fn();
let consulta: { data?: Jogo[]; isPending: boolean; isError: boolean; error?: Error; refetch: () => void };
vi.mock("@/hooks/useJogos", () => ({ useJogos: () => consulta, useMudarStatus: () => ({ mudar, pendente: false }) }));

const jogos = [
  umJogo({ titulo: "Hollow Knight", status: "jogando", generos: ["Metroidvania"], minutosJogados: 1920 }),
  umJogo({ titulo: "Hades II", prioridade: "alta", posicaoFila: 1, generos: ["Roguelike"] }),
  umJogo({ titulo: "Sea of Stars", prioridade: "media", posicaoFila: 2, plataformaId: "switch", plataformaNome: "Nintendo Switch", generos: ["RPG"] }),
  umJogo({ titulo: "Outer Wilds", status: "concluido", nota: 5, minutosJogados: 1320 }),
];

beforeEach(() => {
  mudar.mockReset();
  consulta = { data: jogos, isPending: false, isError: false, refetch: vi.fn() };
  usePreferencias.setState({ visaoBiblioteca: "grade", ordenacao: "prioridade" });
});

/** Ordem dos jogos na tela, pelo rótulo do seletor de status de cada card. */
const titulos = () => screen.getAllByRole("button", { name: /^Status de / }).map((b) => b.getAttribute("aria-label")?.match(/^Status de (.+?):/)?.[1]);

describe("TelaBiblioteca", () => {
  it("mostra os jogos ordenados por prioridade, com o total", () => {
    renderizar(<TelaBiblioteca />);
    expect(screen.getByText("4 jogos na toca")).toBeInTheDocument();
    expect(titulos()).toEqual(["Hollow Knight", "Hades II", "Sea of Stars", "Outer Wilds"]);
  });

  it("filtra por status com os chips e mostra as contagens", async () => {
    renderizar(<TelaBiblioteca />);
    const chips = screen.getByRole("group", { name: "Filtrar por status" });
    await userEvent.click(within(chips).getByRole("button", { name: "Quero jogar 2" }));
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.getByText("Mostrando 2 de 4")).toBeInTheDocument();
  });

  it("abre já filtrada quando vem de um link (?status=)", () => {
    renderizar(<TelaBiblioteca statusInicial="concluido" />);
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("busca ignorando acentos e oferece limpar quando não acha nada", async () => {
    renderizar(<TelaBiblioteca />);
    const busca = screen.getByRole("textbox", { name: "Buscar por nome" });
    await userEvent.type(busca, "hades");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    await userEvent.type(busca, "zzz");
    expect(screen.getByText("Nada por aqui com esses filtros")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Limpar filtros" }).at(-1)!);
    expect(screen.getAllByRole("article")).toHaveLength(4);
  });

  it("muda o status pelo selo do card", async () => {
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("button", { name: "Status de Hades II: Quero jogar. Mudar status" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Jogando" }));
    expect(mudar).toHaveBeenCalledWith(expect.objectContaining({ titulo: "Hades II" }), "jogando");
  });

  it("troca para a lista e guarda a preferência", async () => {
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("radio", { name: "Lista" }));
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.getByRole("link", { name: "Outer Wilds" })).toBeInTheDocument();
    expect(usePreferencias.getState().visaoBiblioteca).toBe("lista");
  });

  it("biblioteca vazia convida a adicionar o primeiro jogo", () => {
    consulta = { data: [], isPending: false, isError: false, refetch: vi.fn() };
    renderizar(<TelaBiblioteca />);
    expect(screen.getByText("Nenhum save por aqui ainda")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "+ Adicionar meu primeiro jogo" })).toHaveAttribute("href", "/adicionar");
  });

  it("erro permite tentar de novo", async () => {
    const refetch = vi.fn();
    consulta = { isPending: false, isError: true, error: new Error("Não foi possível carregar a biblioteca."), refetch };
    renderizar(<TelaBiblioteca />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar a biblioteca.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("mostra o esqueleto enquanto carrega", () => {
    consulta = { isPending: true, isError: false, refetch: vi.fn() };
    renderizar(<TelaBiblioteca />);
    expect(screen.getByLabelText("Carregando a biblioteca")).toBeInTheDocument();
  });
});
