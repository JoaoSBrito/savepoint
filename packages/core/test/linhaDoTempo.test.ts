import { describe, expect, it } from "vitest";
import { montarLinhaDoTempo } from "../src";

describe("montarLinhaDoTempo", () => {
  const itens = montarLinhaDoTempo(
    [
      { de: null, para: "quero_jogar", em: "2026-03-01T12:00:00Z" },
      { de: "quero_jogar", para: "jogando", em: "2026-03-12T20:00:00Z" },
      { de: "jogando", para: "pausado", em: "2026-06-10T20:00:00Z" },
    ],
    [
      { id: "s1", jogadoEm: "2026-11-24", minutos: 90, anotacao: "Explorei o Abismo.", criadoEm: "2026-11-24T23:00:00Z" },
      { id: "s2", jogadoEm: "2026-11-29", minutos: 120, anotacao: "", criadoEm: "2026-11-29T23:00:00Z" },
    ],
  );

  it("mistura sessões e status, do mais recente ao mais antigo", () => {
    expect(itens.map((i) => i.titulo)).toEqual(["Sessão de 2 h", "Sessão de 1 h 30", "Jogando → Pausado", "Quero jogar → Jogando", "Entrou na toca"]);
  });

  it("a entrada na toca diz o que aconteceu, na data real", () => {
    const [zerado] = montarLinhaDoTempo([{ de: null, para: "concluido", em: "2019-11-04T15:00:00Z" }], []);
    expect(zerado).toMatchObject({ titulo: "Zerou o jogo", data: "2019-11-04", nota: "" });
    const [jogando] = montarLinhaDoTempo([{ de: null, para: "jogando", em: "2026-03-12T15:00:00Z" }], []);
    expect(jogando?.titulo).toBe("Começou a jogar");
  });

  it("usa o dia de São Paulo (23h de 4/11 lá ainda é 4/11)", () => {
    expect(montarLinhaDoTempo([{ de: "jogando", para: "pausado", em: "2026-11-05T02:00:00Z" }], [])[0]?.data).toBe("2026-11-04");
  });

  it("guarda o dia, o tipo e a anotação", () => {
    expect(itens[1]).toMatchObject({ data: "2026-11-24", tipo: "sessao", nota: "Explorei o Abismo." });
    expect(itens.at(-1)).toMatchObject({ tipo: "inicio", nota: "Como “Quero jogar”.", status: "quero_jogar" });
  });
});
