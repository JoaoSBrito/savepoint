import { describe, expect, it } from "vitest";
import { umJogo } from "@/teste/fabricas";
import { alteracoes, comRascunho, editarNoRascunho, mudarStatusNoRascunho, RASCUNHO_VAZIO } from "./rascunho";

const HOJE = "2026-12-02";
const fila = umJogo({ status: "quero_jogar", posicaoFila: 1, iniciadoEm: null, concluidoEm: null });

describe("rascunho dos Detalhes", () => {
  it("sair da fila sugere o início hoje; voltar à fila desfaz", () => {
    const r = mudarStatusNoRascunho(fila, RASCUNHO_VAZIO, "jogando", HOJE);
    expect(alteracoes(fila, r)).toEqual({ status: "jogando", iniciadoEm: HOJE });
    const volta = mudarStatusNoRascunho(fila, r, "quero_jogar", HOJE);
    expect(alteracoes(fila, volta)).toEqual({});
  });

  it("passar por Concluído e voltar não deixa a conclusão sugerida", () => {
    const jogando = umJogo({ status: "jogando", iniciadoEm: "2026-03-12", concluidoEm: null });
    const zerado = mudarStatusNoRascunho(jogando, RASCUNHO_VAZIO, "concluido", HOJE);
    expect(comRascunho(jogando, zerado).concluidoEm).toBe(HOJE);
    expect(alteracoes(jogando, mudarStatusNoRascunho(jogando, zerado, "pausado", HOJE))).toEqual({ status: "pausado" });
  });

  it("data escolhida à mão não é trocada pelo status, e conferir a conclusão tira a marca", () => {
    const jogando = umJogo({ status: "jogando", iniciadoEm: null, concluidoEm: null });
    const r = editarNoRascunho(RASCUNHO_VAZIO, { concluidoEm: "2019-11-04" });
    const zerado = mudarStatusNoRascunho(jogando, r, "concluido", HOJE);
    expect(alteracoes(jogando, zerado)).toEqual({ concluidoEm: "2019-11-04", status: "concluido" });
    const revisar = umJogo({ status: "concluido", concluidoEm: "2026-11-01", revisarConclusao: true });
    expect(alteracoes(revisar, editarNoRascunho(RASCUNHO_VAZIO, { concluidoEm: "2019-11-04" }))).toEqual({ concluidoEm: "2019-11-04", revisarConclusao: false });
  });

  it("mudar e desfazer à mão não conta como alteração", () => {
    const j = umJogo({ minutosJogados: 60 });
    expect(alteracoes(j, editarNoRascunho(editarNoRascunho(RASCUNHO_VAZIO, { minutosJogados: 120 }), { minutosJogados: 60 }))).toEqual({});
  });
});
