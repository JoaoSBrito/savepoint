import { describe, expect, it } from "vitest";
import { agruparPorStatus, colocarAntesDe, type JogoParaKanban } from "../src";

const j = (id: string, extra: Partial<JogoParaKanban>): JogoParaKanban => ({ id, titulo: id, status: "quero_jogar", posicaoFila: null, concluidoEm: null, atualizadoEm: "2026-01-01T00:00:00Z", ultimaSessaoEm: null, ...extra });

describe("agruparPorStatus", () => {
  const c = agruparPorStatus([
    j("disco", { posicaoFila: 3 }),
    j("hades", { posicaoFila: 1 }),
    j("sea", { posicaoFila: 2 }),
    j("hk", { status: "jogando", ultimaSessaoEm: "2026-11-29" }),
    j("celeste", { status: "jogando", ultimaSessaoEm: "2026-11-30" }),
    j("stardew", { status: "concluido", concluidoEm: "2026-04-22" }),
    j("ow", { status: "concluido", concluidoEm: "2026-11-04" }),
    j("tunic", { status: "pausado", atualizadoEm: "2026-08-01T00:00:00Z" }),
    j("bg3", { status: "pausado", atualizadoEm: "2026-09-01T00:00:00Z" }),
  ]);
  it("tem as 5 colunas, mesmo vazias", () => expect(Object.keys(c)).toEqual(["quero_jogar", "jogando", "concluido", "pausado", "abandonado"]));
  it("a fila segue a posição", () => expect(c.quero_jogar.map((x) => x.id)).toEqual(["hades", "sea", "disco"]));
  it("as outras mostram o mais recente primeiro", () => {
    expect(c.jogando.map((x) => x.id)).toEqual(["celeste", "hk"]);
    expect(c.concluido.map((x) => x.id)).toEqual(["ow", "stardew"]);
    expect(c.pausado.map((x) => x.id)).toEqual(["bg3", "tunic"]);
    expect(c.abandonado).toEqual([]);
  });
});

describe("colocarAntesDe", () => {
  const fila = ["a", "b", "c", "d"];
  it("move para antes do alvo", () => {
    expect(colocarAntesDe(fila, "d", "b")).toEqual(["a", "d", "b", "c"]);
    expect(colocarAntesDe(fila, "a", "d")).toEqual(["b", "c", "a", "d"]);
  });
  it("sem alvo vai para o fim; sobre si mesmo não muda", () => {
    expect(colocarAntesDe(fila, "a", null)).toEqual(["b", "c", "d", "a"]);
    expect(colocarAntesDe(fila, "b", "b")).toEqual(fila);
  });
  it("jogo novo na fila (vindo de outra coluna) entra antes do alvo", () => expect(colocarAntesDe(fila, "x", "c")).toEqual(["a", "b", "x", "c", "d"]));
});
