import { describe, expect, it } from "vitest";
import { blocosAcesos, desdeQuando, diaAnterior, haQuantoTempo, horaEmSaoPaulo, pausadoEsquecido, progresso, resumirInicio, saudacao, novaSessaoSchema, type JogoParaInicio } from "../src";

const HOJE = "2026-12-01";
const j = (id: string, extra: Partial<JogoParaInicio>): JogoParaInicio => ({
  id, titulo: id, status: "quero_jogar", prioridade: null, posicaoFila: null, plataformaId: "pc", minutosJogados: 0, concluidoEm: null, atualizadoEm: "2026-11-01T10:00:00Z", ultimaSessaoEm: null, ...extra,
});

describe("saudação e hora", () => {
  it.each([[6, "Bom dia"], [13, "Boa tarde"], [20, "Boa noite"], [2, "Boa noite"]])("%i h → %s", (h, s) => expect(saudacao(h)).toBe(s));
  it("usa o fuso de São Paulo", () => expect(horaEmSaoPaulo(new Date("2026-12-01T01:30:00Z"))).toBe(22));
});

describe("haQuantoTempo", () => {
  it.each([
    ["2026-12-01", "hoje"],
    ["2026-11-30", "ontem"],
    ["2026-11-27", "há 4 dias"],
    ["2026-11-22", "há 1 semana"],
    ["2026-11-10", "há 3 semanas"],
    ["2026-08-15", "em 15/08"],
  ])("%s → %s", (d, t) => expect(haQuantoTempo(d, HOJE)).toBe(t));
});

describe("progresso", () => {
  it("compara com a duração média e para no 100%", () => {
    expect(progresso(810, 1620)).toBe(0.5);
    expect(progresso(5000, 1620)).toBe(1);
    expect(progresso(100, null)).toBeNull();
    expect(blocosAcesos(0.66)).toBe(7);
  });
});

describe("resumirInicio", () => {
  const jogos = [
    j("hk", { status: "jogando", ultimaSessaoEm: "2026-11-29", plataformaId: "pc" }),
    j("celeste", { status: "jogando", ultimaSessaoEm: "2026-11-30", plataformaId: "switch" }),
    j("hades", { posicaoFila: 2, prioridade: "alta" }),
    j("sea", { posicaoFila: 1, prioridade: "alta" }),
    j("disco", { posicaoFila: 3, prioridade: "media" }),
    j("ow", { status: "concluido", concluidoEm: "2026-11-04" }),
    j("stardew", { status: "concluido", concluidoEm: "2026-04-22" }),
    j("velho", { status: "concluido", concluidoEm: "2025-06-01" }),
  ];
  const r = resumirInicio(jogos, [{ jogadoEm: "2026-11-29", minutos: 120 }, { jogadoEm: "2026-03-01", minutos: 60 }, { jogadoEm: "2025-12-31", minutos: 999 }], 2026, 2);

  it("jogando: o mais recente primeiro", () => expect(r.jogando.map((x) => x.id)).toEqual(["celeste", "hk"]));
  it("fila na ordem, limitada", () => {
    expect(r.proximos.map((x) => x.id)).toEqual(["sea", "hades"]);
    expect([r.naFila, r.naFilaAlta]).toEqual([3, 2]);
  });
  it("conta zerados e horas só do ano", () => {
    expect([r.zeradosNoAno, r.ultimoZerado?.id]).toEqual([2, "ow"]);
    expect([r.minutosNoAno, r.sessoesNoAno]).toEqual([180, 2]);
  });
  it("totais", () => expect([r.total, r.plataformas]).toEqual([8, 2]));
});

describe("pausadoEsquecido", () => {
  it("lembra do pausado parado há mais tempo, a partir de 30 dias", () => {
    const jogos = [
      j("recente", { status: "pausado", atualizadoEm: "2026-11-20T10:00:00Z" }),
      j("tunic", { status: "pausado", atualizadoEm: "2026-08-10T10:00:00Z" }),
      j("bg3", { status: "pausado", atualizadoEm: "2026-09-01T10:00:00Z" }),
    ];
    expect(pausadoEsquecido(jogos, HOJE)?.id).toBe("tunic");
    expect(pausadoEsquecido([jogos[0]!], HOJE)).toBeNull();
  });
  it("uma sessão recente conta como mexer no jogo", () => {
    expect(pausadoEsquecido([j("x", { status: "pausado", atualizadoEm: "2026-01-01T00:00:00Z", ultimaSessaoEm: "2026-11-25" })], HOJE)).toBeNull();
  });
  it("diz desde quando", () => {
    expect(desdeQuando("2026-08-10T10:00:00Z", HOJE)).toBe("desde agosto");
    expect(desdeQuando("2025-03-02", HOJE)).toBe("desde março de 2025");
  });
});

describe("sessão", () => {
  const schema = novaSessaoSchema(HOJE);
  const valida = { jogoId: "11111111-1111-4111-8111-111111111111", minutos: 60, jogadoEm: HOJE, anotacao: "", zerou: false, nota: null };
  it("aceita uma sessão normal", () => expect(schema.safeParse(valida).success).toBe(true));
  it("recusa tempo zero, mais de 24 h e datas futuras", () => {
    expect(schema.safeParse({ ...valida, minutos: 0 }).error?.issues[0]?.message).toBe("Informe quanto tempo você jogou");
    expect(schema.safeParse({ ...valida, minutos: 1441 }).success).toBe(false);
    expect(schema.safeParse({ ...valida, jogadoEm: "2026-12-02" }).error?.issues[0]?.message).toBe("A sessão não pode ser no futuro");
  });
  it("sabe o dia anterior, inclusive na virada do mês", () => expect(diaAnterior("2026-12-01")).toBe("2026-11-30"));
});
