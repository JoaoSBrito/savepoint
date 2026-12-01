import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import type { Jogo } from "@/services/jogos";
import { usePreferencias } from "@/stores/preferencias";
import { TelaBiblioteca } from "./TelaBiblioteca";

const mudar = vi.fn();
const reordenar = vi.fn();
const atualizar = vi.fn();
let consulta: { data?: Jogo[]; isPending: boolean; isError: boolean; error?: Error; refetch: () => void };
vi.mock("@/hooks/useJogos", () => ({
  useJogos: () => consulta,
  useMudarStatus: () => ({ mudar, pendente: false }),
  useReordenarFila: () => ({ mutate: reordenar }),
  useAtualizarJogo: () => ({ mutate: atualizar }),
}));

const jogos = [
  umJogo({ titulo: "Hollow Knight", status: "jogando", generos: ["Metroidvania"], minutosJogados: 1920 }),
  umJogo({ titulo: "Hades II", prioridade: "alta", posicaoFila: 1, generos: ["Roguelike"] }),
  umJogo({ titulo: "Sea of Stars", prioridade: "media", posicaoFila: 2, plataformaId: "switch", plataformaNome: "Nintendo Switch", generos: ["RPG"] }),
  umJogo({ titulo: "Outer Wilds", status: "concluido", nota: 5, minutosJogados: 1320 }),
];

beforeEach(() => {
  mudar.mockReset();
  reordenar.mockReset();
  atualizar.mockReset();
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

/** Faz o useMediaQuery responder “desktop” (≥ 900 px). */
function simularDesktop(ligado: boolean) {
  window.matchMedia = ((q: string) => ({ matches: ligado && q.includes("min-width"), media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
}

describe("Kanban", () => {
  const fila = () => consulta.data!.filter((j) => j.status === "quero_jogar");

  it("no celular: abas por status, a fila primeiro, sem os chips de status", async () => {
    simularDesktop(false);
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("radio", { name: "Kanban" }));
    expect(screen.queryByRole("group", { name: "Filtrar por status" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Quero jogar 2" })).toHaveAttribute("aria-selected", "true");
    const painel = screen.getByRole("tabpanel", { name: "Quero jogar" });
    expect(within(painel).getAllByRole("article").map((a) => a.getAttribute("aria-label"))).toEqual(["Hades II", "Sea of Stars"]);
    await userEvent.click(screen.getByRole("tab", { name: "Concluído 1" }));
    expect(within(screen.getByRole("tabpanel", { name: "Concluído" })).getByRole("article", { name: "Outer Wilds" })).toBeInTheDocument();
  });

  it("move pelo menu ⋯ e reordena a fila com ▲", async () => {
    simularDesktop(false);
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("radio", { name: "Kanban" }));
    await userEvent.click(screen.getByRole("button", { name: "Mover Hades II" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Jogando" }));
    expect(mudar).toHaveBeenCalledWith(expect.objectContaining({ titulo: "Hades II" }), "jogando");
    await userEvent.click(screen.getByRole("button", { name: "Subir Sea of Stars na fila" }));
    expect(reordenar).toHaveBeenCalledWith([fila()[1]!.id, fila()[0]!.id]);
  });

  it("zerar abre a comemoração pedindo a nota", async () => {
    simularDesktop(false);
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("radio", { name: "Kanban" }));
    await userEvent.click(screen.getByRole("button", { name: "Mover Hades II" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Concluído" }));
    const dialogo = screen.getByRole("dialog", { name: "Jogo zerado!" });
    await userEvent.click(within(dialogo).getByRole("radio", { name: "5 corações" }));
    await userEvent.click(within(dialogo).getByRole("button", { name: "Salvar nota" }));
    expect(atualizar).toHaveBeenCalledWith({ id: fila()[0]!.id, campos: { nota: 5 } });
  });

  it("com filtro ligado, a fila não é reordenada (estaria incompleta)", async () => {
    simularDesktop(false);
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("radio", { name: "Kanban" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Buscar por nome" }), "a");
    expect(screen.getByText(/Limpe os filtros para reordenar a fila/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /na fila$/ })).toBeNull();
  });

  it("no desktop: 5 colunas, arrastar entre colunas muda o status e dentro da fila reordena", async () => {
    simularDesktop(true);
    renderizar(<TelaBiblioteca />);
    await userEvent.click(screen.getByRole("radio", { name: "Kanban" }));
    expect(screen.getAllByRole("region")).toHaveLength(5);
    const dados = { setData: vi.fn(), effectAllowed: "", dropEffect: "" };
    const [hades, sea] = fila();

    fireEvent.dragStart(screen.getByRole("article", { name: "Hades II" }), { dataTransfer: dados });
    const pausado = screen.getByRole("region", { name: "Pausado, 0 jogos" });
    fireEvent.dragOver(pausado, { dataTransfer: dados });
    expect(within(pausado).getByText("Soltar em Pausado")).toBeInTheDocument();
    fireEvent.drop(pausado, { dataTransfer: dados });
    expect(mudar).toHaveBeenCalledWith(expect.objectContaining({ id: hades!.id }), "pausado");

    fireEvent.dragStart(screen.getByRole("article", { name: "Sea of Stars" }), { dataTransfer: dados });
    const alvo = screen.getByRole("article", { name: "Hades II" }).parentElement!;
    fireEvent.dragOver(alvo, { dataTransfer: dados });
    fireEvent.drop(alvo, { dataTransfer: dados });
    expect(reordenar).toHaveBeenCalledWith([sea!.id, hades!.id]);
    simularDesktop(false);
  });
});
