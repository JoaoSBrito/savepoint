import { describe, expect, it } from "vitest";
import { escaparBusca, montarItemCatalogo, pedidoAdicionarSchema, plataformasDoIgdb, termoDeBuscaSchema, traduzirGenero } from "../src";

describe("plataformasDoIgdb", () => {
  it("traduz as atuais e junta as antigas em retrô", () => {
    expect(plataformasDoIgdb(["PlayStation 5", "Nintendo Switch", "Super Nintendo Entertainment System", "Game Boy"])).toEqual(["playstation-5", "switch", "retro"]);
  });
  it("PC também vale para o Steam Deck, e Mac/Linux contam como PC", () => {
    expect(plataformasDoIgdb(["PC (Microsoft Windows)", "Mac", "Linux"])).toEqual(["pc", "steam-deck"]);
  });
  it("ignora realidade virtual e serviços extintos", () => expect(plataformasDoIgdb(["Google Stadia", "Meta Quest 3"])).toEqual([]));
});

describe("montarItemCatalogo", () => {
  it("monta o item com capa, ano, estúdio desenvolvedor, gêneros e duração", () => {
    const item = montarItemCatalogo(
      {
        id: 113112,
        name: " Hades ",
        first_release_date: 1600300800, // 17/09/2020
        cover: { image_id: "co39vc" },
        genres: [{ name: "Role-playing (RPG)" }, { name: "Indie" }, { name: "Hack and slash/Beat 'em up" }],
        platforms: [{ id: 6, name: "PC (Microsoft Windows)" }, { id: 130, name: "Nintendo Switch" }],
        involved_companies: [{ developer: false, company: { name: "Publicadora" } }, { developer: true, company: { name: "Supergiant Games" } }],
      },
      79200,
    );
    expect(item).toEqual({
      id_externo: 113112,
      titulo: "Hades",
      ano: 2020,
      estudio: "Supergiant Games",
      generos: ["RPG", "Indie", "Hack and slash"],
      plataformas: ["pc", "switch", "steam-deck"],
      capa_url: "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co39vc.jpg",
      duracao_media_min: 1320,
    });
  });
  it("aguenta jogos com poucos dados", () => {
    expect(montarItemCatalogo({ id: 1, name: "Jogo raro" })).toMatchObject({ ano: null, estudio: null, generos: [], plataformas: [], capa_url: null, duracao_media_min: null });
  });
  it("gênero sem tradução fica como veio", () => expect(traduzirGenero("Novo gênero")).toBe("Novo gênero"));
});

describe("validações", () => {
  it("a busca pede ao menos 2 letras", () => {
    expect(termoDeBuscaSchema.safeParse(" h ").success).toBe(false);
    expect(termoDeBuscaSchema.safeParse("ha").success).toBe(true);
  });
  it("escapa aspas para o IGDB", () => expect(escaparBusca('o "jogo"')).toBe('o \\"jogo\\"'));
  const pedido = { idExterno: 1, plataformaId: "pc", status: "quero_jogar" as const, prioridade: "alta" as const, iniciadoEm: null, concluidoEm: null, nota: null, minutos: 0 };
  it("o pedido de adicionar é validado", () => {
    expect(pedidoAdicionarSchema.safeParse(pedido).success).toBe(true);
    expect(pedidoAdicionarSchema.safeParse({ ...pedido, status: "zerado" }).success).toBe(false);
  });
  it("zerado sem início (“não lembro”) vale; sem conclusão, não", () => {
    expect(pedidoAdicionarSchema.safeParse({ ...pedido, status: "concluido", concluidoEm: "2019-11-04", nota: 5 }).success).toBe(true);
    expect(pedidoAdicionarSchema.safeParse({ ...pedido, status: "concluido" }).error?.issues[0]?.message).toBe("Informe quando você zerou o jogo");
  });
  it("conclusão antes do início é recusada", () => {
    expect(pedidoAdicionarSchema.safeParse({ ...pedido, status: "concluido", iniciadoEm: "2020-05-01", concluidoEm: "2020-01-01" }).error?.issues[0]?.message).toBe("A data em que você zerou está antes da data em que começou");
  });
});
