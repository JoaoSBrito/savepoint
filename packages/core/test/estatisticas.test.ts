import { describe, expect, it } from "vitest";
import { anosComDados, calcularEstatisticas, formatarDias, type JogoParaEstatisticas } from "../src";

const j = (id: string, extra: Partial<JogoParaEstatisticas>): JogoParaEstatisticas => ({
  id, titulo: id, status: "quero_jogar", plataformaId: "pc", plataformaNome: "PC", generos: [], minutosJogados: 0, nota: null, iniciadoEm: null, concluidoEm: null, ...extra,
});
const jogos = [
  j("ow", { status: "concluido", concluidoEm: "2026-11-04", iniciadoEm: "2026-10-01", nota: 5, minutosJogados: 1320, generos: ["Exploração"] }),
  j("stardew", { status: "concluido", concluidoEm: "2026-04-22", iniciadoEm: "2026-01-10", nota: 4, minutosJogados: 3840, generos: ["Simulação", "RPG"] }),
  j("celeste", { status: "concluido", concluidoEm: "2026-04-02", iniciadoEm: "2026-03-30", nota: 4, minutosJogados: 600, generos: ["Plataforma"], plataformaId: "switch", plataformaNome: "Nintendo Switch" }),
  j("antigo", { status: "concluido", concluidoEm: "2025-06-01", nota: 3, minutosJogados: 900, generos: ["RPG"] }),
  j("hk", { status: "jogando", minutosJogados: 1920, generos: ["RPG"] }),
  j("hades", {}),
  j("elden", { status: "abandonado", nota: 2, minutosJogados: 840, plataformaId: "playstation-5", plataformaNome: "PlayStation 5" }),
];
const sessoes = [{ jogadoEm: "2026-11-29", minutos: 120 }, { jogadoEm: "2026-03-01", minutos: 60 }, { jogadoEm: "2024-12-31", minutos: 30 }];

describe("anosComDados", () => {
  it("junta anos de zerados e de sessões, sempre com o atual", () => expect(anosComDados(jogos, sessoes, 2027)).toEqual([2027, 2026, 2025, 2024]));
});

describe("calcularEstatisticas — um ano", () => {
  const e = calcularEstatisticas(jogos, sessoes, 2026);
  it("zerados e horas do ano (pelas sessões)", () => {
    expect(e.zerados.map((x) => x.id)).toEqual(["ow", "stardew", "celeste"]);
    expect([e.minutos, e.sessoes]).toEqual([180, 2]);
  });
  it("nota média dos zerados do ano", () => expect([e.notaMedia, e.avaliados]).toEqual([4.3, 3]));
  it("zerados por mês, na ordem em que foram zerados", () => {
    expect(e.porMes).toHaveLength(12);
    expect(e.porMes![3]).toEqual({ mes: "abr", jogos: [expect.objectContaining({ id: "celeste" }), expect.objectContaining({ id: "stardew" })] });
    expect(e.porMes![10]!.jogos.map((x) => x.id)).toEqual(["ow"]);
  });
  it("destaques do ano", () => {
    expect(e.destaques.maisLongo?.id).toBe("stardew");
    expect(e.destaques.melhorAvaliado?.id).toBe("ow");
    expect(e.destaques.generoFavorito).toEqual({ nome: "Exploração", total: 1 });
    // (34 + 102 + 3) / 3 = 46 dias
    expect(e.destaques.diasParaZerar).toBe(46);
    expect(e.destaques.baseDiasParaZerar).toBe(3);
  });
});

describe("calcularEstatisticas — desde sempre", () => {
  const e = calcularEstatisticas(jogos, sessoes, "sempre");
  it("horas somam cada jogo, e a nota usa todos os avaliados", () => {
    expect(e.minutos).toBe(1320 + 3840 + 600 + 900 + 1920 + 840);
    expect(e.notaMedia).toBe(3.6);
    expect(e.porMes).toBeNull();
  });
  it("por ano, por status e por plataforma", () => {
    expect(e.porAno).toEqual([{ ano: 2025, total: 1 }, { ano: 2026, total: 3 }]);
    expect(e.porStatus.find((s) => s.status === "concluido")).toMatchObject({ total: 4, nome: "Concluído" });
    expect(e.porPlataforma[0]).toEqual({ id: "pc", nome: "PC", jogos: 5, minutos: 1320 + 3840 + 900 + 1920 });
  });
  it("gênero favorito desde sempre", () => expect(e.destaques.generoFavorito).toEqual({ nome: "RPG", total: 3 }));
});

describe("biblioteca vazia", () => {
  it("não quebra", () => {
    const e = calcularEstatisticas([], [], 2026);
    expect([e.zerados.length, e.notaMedia, e.destaques.maisLongo, e.porStatus[0]?.fracao]).toEqual([0, null, null, 0]);
  });
});

describe("formatarDias", () => {
  it.each([[1, "1 dia"], [5, "5 dias"], [9, "1 semana"], [46, "7 semanas"], [75, "3 meses"]])("%i → %s", (d, t) => expect(formatarDias(d)).toBe(t));
});
