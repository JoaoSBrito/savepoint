import { describe, expect, it } from "vitest";
import { umJogo } from "@/teste/fabricas";
import { aplicarLocalmente, mensagemDoStatus } from "./useJogos";

describe("aplicarLocalmente", () => {
  const fila = [umJogo({ posicaoFila: 1 }), umJogo({ posicaoFila: 4 })];

  it("aplica as regras de status: começar preenche o início e tira da fila", () => {
    const j = aplicarLocalmente(fila[0]!, { status: "jogando" }, fila, "2026-11-30");
    expect(j).toMatchObject({ status: "jogando", iniciadoEm: "2026-11-30", posicaoFila: null });
  });

  it("voltar para a fila vai para o fim", () => {
    const pausado = umJogo({ status: "pausado", iniciadoEm: "2026-01-01" });
    expect(aplicarLocalmente(pausado, { status: "quero_jogar" }, [...fila, pausado], "2026-11-30").posicaoFila).toBe(5);
  });

  it("desfazer respeita as datas anteriores enviadas junto", () => {
    const concluido = umJogo({ status: "concluido", iniciadoEm: "2026-03-01", concluidoEm: "2026-11-30" });
    const j = aplicarLocalmente(concluido, { status: "jogando", iniciadoEm: "2026-03-01", concluidoEm: null }, [concluido], "2026-11-30");
    expect(j).toMatchObject({ status: "jogando", iniciadoEm: "2026-03-01", concluidoEm: null });
  });

  it("campos simples só são copiados", () => {
    const revisar = { ...fila[0]!, status: "concluido" as const, concluidoEm: "2026-11-01", revisarConclusao: true };
    expect(aplicarLocalmente(revisar, { concluidoEm: "2019-11-04" }, [revisar]).revisarConclusao).toBe(false);
    expect(aplicarLocalmente(revisar, { nota: 5 }, [revisar]).revisarConclusao).toBe(true);
    expect(aplicarLocalmente(fila[0]!, { nota: 4, anotacoes: "oi" }, fila)).toMatchObject({ nota: 4, anotacoes: "oi", status: "quero_jogar" });
  });
});

describe("mensagemDoStatus", () => {
  it("comemora ao concluir", () => expect(mensagemDoStatus("Celeste", "concluido")).toBe("Jogo zerado! Celeste foi para a estante de troféus."));
  it("informa os outros status", () => expect(mensagemDoStatus("Tunic", "pausado")).toBe("Tunic agora está em “Pausado”."));
});

describe("aplicarOrdemDaFila", () => {
  it("renumera só quem está na fila, na nova ordem", async () => {
    const { aplicarOrdemDaFila } = await import("./useJogos");
    const [a, b, c] = [umJogo({ posicaoFila: 1 }), umJogo({ posicaoFila: 2 }), umJogo({ status: "jogando" })];
    const r = aplicarOrdemDaFila([a!, b!, c!], [b!.id, a!.id]);
    expect(r.map((j) => j.posicaoFila)).toEqual([2, 1, null]);
  });
});
