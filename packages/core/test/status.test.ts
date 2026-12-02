import { describe, expect, it } from "vitest";
import { aplicarStatus, pedeNota, type CamposDeStatus } from "../src";

const HOJE = "2026-11-30";
const naFila: CamposDeStatus = { status: "quero_jogar", iniciadoEm: null, concluidoEm: null, posicaoFila: 3 };

describe("aplicarStatus", () => {
  it("começar a jogar preenche o início e tira da fila", () => {
    expect(aplicarStatus(naFila, "jogando", HOJE, 5)).toEqual({ status: "jogando", iniciadoEm: HOJE, concluidoEm: null, posicaoFila: null });
  });

  it("concluir preenche a conclusão e mantém o início que já existia", () => {
    const jogando: CamposDeStatus = { status: "jogando", iniciadoEm: "2026-03-12", concluidoEm: null, posicaoFila: null };
    expect(aplicarStatus(jogando, "concluido", HOJE, 5)).toEqual({ status: "concluido", iniciadoEm: "2026-03-12", concluidoEm: HOJE, posicaoFila: null });
  });

  it("concluir direto da fila preenche só a conclusão (o início é desconhecido)", () => {
    const r = aplicarStatus(naFila, "concluido", HOJE, 5);
    expect(r.iniciadoEm).toBeNull();
    expect(r.concluidoEm).toBe(HOJE);
  });

  it("despausar não inventa início: “não lembro” continua valendo", () => {
    const pausado: CamposDeStatus = { status: "pausado", iniciadoEm: null, concluidoEm: null, posicaoFila: null };
    expect(aplicarStatus(pausado, "jogando", HOJE, 0).iniciadoEm).toBeNull();
  });

  it("voltar para a fila coloca o jogo no fim", () => {
    const pausado: CamposDeStatus = { status: "pausado", iniciadoEm: "2026-01-02", concluidoEm: null, posicaoFila: null };
    expect(aplicarStatus(pausado, "quero_jogar", HOJE, 14).posicaoFila).toBe(15);
  });

  it("pausar e abandonar não mexem nas datas", () => {
    const jogando: CamposDeStatus = { status: "jogando", iniciadoEm: "2026-03-12", concluidoEm: null, posicaoFila: null };
    expect(aplicarStatus(jogando, "pausado", HOJE, 0)).toEqual({ ...jogando, status: "pausado" });
    expect(aplicarStatus(jogando, "abandonado", HOJE, 0)).toEqual({ ...jogando, status: "abandonado" });
  });

  it("o mesmo status não muda nada", () => {
    expect(aplicarStatus(naFila, "quero_jogar", HOJE, 9)).toBe(naFila);
  });
});

describe("pedeNota", () => {
  it("só ao concluir", () => {
    expect(pedeNota("jogando", "concluido")).toBe(true);
    expect(pedeNota("concluido", "concluido")).toBe(false);
    expect(pedeNota("jogando", "pausado")).toBe(false);
  });
});
