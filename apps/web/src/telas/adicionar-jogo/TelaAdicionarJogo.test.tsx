import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ResultadoBusca } from "@savepoint/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ErroDeDados } from "@/lib/erros";
import { renderizar } from "@/teste/fabricas";
import { opcoesDePlataforma, TelaAdicionarJogo } from "./TelaAdicionarJogo";

const push = vi.fn();
const mutate = vi.fn();
let busca: Record<string, unknown>;
let adicionar: Record<string, unknown>;

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useJogos", () => ({
  usePlataformas: () => ({ data: [{ id: "pc", nome: "PC" }, { id: "switch", nome: "Nintendo Switch" }, { id: "steam-deck", nome: "Steam Deck" }, { id: "playstation-5", nome: "PlayStation 5" }], isPending: false }),
}));
vi.mock("@/hooks/useCatalogo", () => ({
  useBuscaCatalogo: (texto: string) => ({ ...busca, termo: texto.trim(), valido: texto.trim().length >= 2, digitando: false }),
  useMinhasPlataformas: () => ({ data: ["switch"] }),
  useAdicionarJogo: () => adicionar,
}));

const hades: ResultadoBusca = { id_externo: 113112, titulo: "Hades", ano: 2020, estudio: "Supergiant Games", generos: ["RPG"], plataformas: ["pc", "switch", "steam-deck"], capa_url: null, duracao_media_min: 1320, ja_na_toca: [] };
const hadesII: ResultadoBusca = { ...hades, id_externo: 2, titulo: "Hades II", ano: 2025, ja_na_toca: ["pc"] };

beforeEach(() => {
  push.mockReset();
  mutate.mockReset();
  busca = { data: [hades, hadesII], isFetching: false, isError: false, refetch: vi.fn() };
  adicionar = { mutate, isPending: false, isError: false };
});

async function buscarEEscolher(titulo: string) {
  await userEvent.type(screen.getByRole("textbox", { name: "Nome do jogo" }), "hades");
  await userEvent.click(within(screen.getByRole("list", { name: "Resultados da busca" })).getByRole("button", { name: new RegExp(`^${titulo} \\(`) }));
}

describe("TelaAdicionarJogo", () => {
  it("guia a busca: vazio, 1 letra e resultados", async () => {
    renderizar(<TelaAdicionarJogo />);
    expect(screen.getByText("Comece a digitar para buscar.")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox", { name: "Nome do jogo" }), "h");
    expect(screen.getByText("Digite pelo menos 2 letras.")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox", { name: "Nome do jogo" }), "a");
    expect(screen.getByText("2 resultados na base de jogos")).toBeInTheDocument();
    expect(screen.getByText("Na toca: PC")).toBeInTheDocument();
  });

  it("sem resultados sugere conferir a grafia", async () => {
    busca = { ...busca, data: [] };
    renderizar(<TelaAdicionarJogo />);
    await userEvent.type(screen.getByRole("textbox", { name: "Nome do jogo" }), "holow nite");
    expect(screen.getByText(/Nenhum jogo com “holow nite”/)).toBeInTheDocument();
  });

  it("explica quando a busca não está configurada", async () => {
    busca = { ...busca, data: undefined, isError: true, error: new ErroDeDados("x", 503, "sem_credenciais") };
    renderizar(<TelaAdicionarJogo />);
    await userEvent.type(screen.getByRole("textbox", { name: "Nome do jogo" }), "hades");
    expect(screen.getByRole("alert")).toHaveTextContent("A busca ainda não foi configurada");
  });

  it("escolhe, ajusta e salva na fila; a plataforma que a pessoa tem vem primeiro", async () => {
    mutate.mockImplementation((_p, { onSuccess }) => onSuccess("novo-id"));
    renderizar(<TelaAdicionarJogo />);
    await buscarEEscolher("Hades");
    expect(screen.getByText("Passo 2 de 2")).toBeInTheDocument();
    const grupo = screen.getByRole("group", { name: "Onde você vai jogar" });
    expect(within(grupo).getAllByRole("button").map((b) => b.textContent)).toEqual(["Nintendo Switch", "PC", "Steam Deck"]);
    expect(within(grupo).getByRole("button", { name: "Nintendo Switch" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("radio", { name: "Alta" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar na toca" }));
    expect(mutate).toHaveBeenCalledWith({ idExterno: 113112, plataformaId: "switch", status: "quero_jogar", prioridade: "alta", iniciadoEm: null, minutos: 0 }, expect.anything());
    expect(push).toHaveBeenCalledWith("/jogos/novo-id");
  });

  it("começando a jogar pede a data e as horas, e esconde a prioridade", async () => {
    renderizar(<TelaAdicionarJogo />);
    await buscarEEscolher("Hades");
    await userEvent.click(screen.getByRole("radio", { name: "Jogando" }));
    expect(screen.queryByRole("radiogroup", { name: "Prioridade na fila" })).toBeNull();
    expect(screen.getByLabelText("Comecei em")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mais 1 hora" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar na toca" }));
    expect(mutate.mock.calls[0]![0]).toMatchObject({ status: "jogando", prioridade: null, minutos: 60, iniciadoEm: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  });

  it("não oferece plataformas em que o jogo já está", async () => {
    renderizar(<TelaAdicionarJogo />);
    await buscarEEscolher("Hades II");
    const grupo = screen.getByRole("group", { name: "Onde você vai jogar" });
    expect(within(grupo).queryByRole("button", { name: "PC" })).toBeNull();
  });

  it("mostra o erro do servidor e “Trocar” volta à busca com o texto", async () => {
    adicionar = { mutate, isPending: false, isError: true, error: new ErroDeDados("Esse jogo já está na sua toca nessa plataforma") };
    renderizar(<TelaAdicionarJogo />);
    await buscarEEscolher("Hades");
    expect(screen.getByRole("alert")).toHaveTextContent("Esse jogo já está na sua toca nessa plataforma");
    await userEvent.click(screen.getByRole("button", { name: "Trocar" }));
    expect(screen.getByRole("textbox", { name: "Nome do jogo" })).toHaveValue("hades");
  });
});

describe("opcoesDePlataforma", () => {
  it("mostra as do jogo, com as minhas primeiro", () => expect(opcoesDePlataforma(["pc", "switch"], ["pc", "switch", "retro"], ["switch"])).toEqual(["switch", "pc"]));
  it("sem plataformas no IGDB, oferece todas", () => expect(opcoesDePlataforma([], ["pc", "switch"], [])).toEqual(["pc", "switch"]));
});
