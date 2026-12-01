import { describe, expect, it } from "vitest";
import { contarPorStatus, FILTROS_VAZIOS, filtrarJogos, generosDaBiblioteca, normalizar, ordenarJogos, temFiltro, type JogoParaLista } from "../src";

const j = (id: string, titulo: string, extra: Partial<JogoParaLista> = {}): JogoParaLista => ({
  id, titulo, status: "quero_jogar", prioridade: null, plataformaId: "pc", generos: [], minutosJogados: 0, posicaoFila: null, atualizadoEm: "2026-11-01T10:00:00Z", ...extra,
});

const jogos = [
  j("hk", "Hollow Knight", { status: "jogando", generos: ["Metroidvania"], minutosJogados: 1920, atualizadoEm: "2026-11-29T10:00:00Z" }),
  j("hades", "Hades II", { prioridade: "alta", posicaoFila: 2, generos: ["Roguelike"] }),
  j("sea", "Sea of Stars", { prioridade: "alta", posicaoFila: 1, plataformaId: "switch", generos: ["RPG"] }),
  j("disco", "Disco Elysium", { prioridade: "media", posicaoFila: 3, generos: ["RPG"] }),
  j("ow", "Outer Wilds", { status: "concluido", minutosJogados: 1320 }),
  j("poke", "Pokémon Legends", { status: "abandonado", plataformaId: "switch" }),
];

describe("filtrarJogos", () => {
  it("sem filtro devolve tudo", () => expect(filtrarJogos(jogos, FILTROS_VAZIOS)).toHaveLength(6));
  it("combina status, plataforma, gênero e prioridade", () => {
    expect(filtrarJogos(jogos, { ...FILTROS_VAZIOS, status: "quero_jogar", genero: "RPG" }).map((x) => x.id)).toEqual(["sea", "disco"]);
    expect(filtrarJogos(jogos, { ...FILTROS_VAZIOS, plataforma: "switch", prioridade: "alta" }).map((x) => x.id)).toEqual(["sea"]);
  });
  it("a busca ignora acento e maiúsculas", () => {
    expect(filtrarJogos(jogos, { ...FILTROS_VAZIOS, busca: "POKEMON" }).map((x) => x.id)).toEqual(["poke"]);
    expect(normalizar("  Pokémon ")).toBe("pokemon");
  });
});

describe("ordenarJogos", () => {
  it("por prioridade: em andamento, depois a fila por prioridade e posição, e o resto por último", () => {
    expect(ordenarJogos(jogos, "prioridade").map((x) => x.id)).toEqual(["hk", "sea", "hades", "disco", "ow", "poke"]);
  });
  it("por nome, horas e recentes", () => {
    expect(ordenarJogos(jogos, "nome").map((x) => x.id)[0]).toBe("disco");
    expect(ordenarJogos(jogos, "horas").map((x) => x.id).slice(0, 2)).toEqual(["hk", "ow"]);
    expect(ordenarJogos(jogos, "recentes")[0]?.id).toBe("hk");
  });
  it("não altera a lista original", () => {
    ordenarJogos(jogos, "nome");
    expect(jogos[0]?.id).toBe("hk");
  });
});

describe("contagens e gêneros", () => {
  it("conta por status, inclusive os zerados", () => {
    expect(contarPorStatus(jogos)).toEqual({ quero_jogar: 3, jogando: 1, concluido: 1, pausado: 0, abandonado: 1 });
  });
  it("lista os gêneros sem repetir", () => expect(generosDaBiblioteca(jogos)).toEqual(["Metroidvania", "Roguelike", "RPG"]));
  it("sabe se há filtro ligado", () => {
    expect(temFiltro(FILTROS_VAZIOS)).toBe(false);
    expect(temFiltro({ ...FILTROS_VAZIOS, busca: "  " })).toBe(false);
    expect(temFiltro({ ...FILTROS_VAZIOS, genero: "RPG" })).toBe(true);
  });
});
