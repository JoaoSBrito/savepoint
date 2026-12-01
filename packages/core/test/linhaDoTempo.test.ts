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

  it("guarda o dia, o tipo e a anotação", () => {
    expect(itens[1]).toMatchObject({ data: "2026-11-24", tipo: "sessao", nota: "Explorei o Abismo." });
    expect(itens.at(-1)).toMatchObject({ tipo: "inicio", nota: "Como “Quero jogar”.", status: "quero_jogar" });
  });
});
