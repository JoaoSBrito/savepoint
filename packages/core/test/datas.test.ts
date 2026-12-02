import { describe, expect, it } from "vitest";
import { entrarSchema, formatarData, formatarDataCurta, formatarDiaMes, hojeEmSaoPaulo, lerDataDigitada, mascararData } from "../src";

describe("datas", () => {
  it("usa o fuso de São Paulo", () => {
    // 01:00 UTC de 1º de dezembro ainda é 30 de novembro em São Paulo.
    expect(hojeEmSaoPaulo(new Date("2026-12-01T01:00:00Z"))).toBe("2026-11-30");
  });
  it("formata para o padrão brasileiro", () => {
    expect(formatarData("2026-03-12")).toBe("12/03/2026");
    expect(formatarDiaMes("2026-03-12")).toBe("12/03");
    expect(formatarDataCurta("2026-03-12", "2026-12-02")).toBe("12/03");
    expect(formatarDataCurta("2019-11-04", "2026-12-02")).toBe("04/11/2019");
  });
});

describe("datas digitadas", () => {
  const HOJE = "2026-12-02";
  it("põe as barras enquanto digita", () => {
    expect(mascararData("0")).toBe("0");
    expect(mascararData("041")).toBe("04/1");
    expect(mascararData("04/11/20199")).toBe("04/11/2019");
    expect(mascararData("ab04x11")).toBe("04/11");
  });
  it("só aceita a data completa, real, de 1970 até hoje", () => {
    expect(lerDataDigitada("04/11/2019", HOJE)).toEqual({ ok: true, data: "2019-11-04" });
    expect(lerDataDigitada("04/11/2", HOJE)).toMatchObject({ ok: false, incompleta: true });
    expect(lerDataDigitada("04/11/0002", HOJE)).toMatchObject({ ok: false, incompleta: false, erro: "Use um ano a partir de 1970." });
    expect(lerDataDigitada("31/02/2020", HOJE)).toMatchObject({ ok: false, erro: "Essa data não existe." });
    expect(lerDataDigitada("29/02/2020", HOJE)).toEqual({ ok: true, data: "2020-02-29" });
    expect(lerDataDigitada("03/12/2026", HOJE)).toMatchObject({ ok: false, erro: "A data não pode estar no futuro." });
    expect(lerDataDigitada("02/12/2026", HOJE)).toEqual({ ok: true, data: HOJE });
  });
});

describe("entrarSchema", () => {
  it("aceita e-mail e senha", () => expect(entrarSchema.safeParse({ email: "voce@email.com", senha: "x" }).success).toBe(true));
  it("explica o que está errado", () => {
    const r = entrarSchema.safeParse({ email: "voce", senha: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.message)).toEqual(["Confira o e-mail", "Digite a senha"]);
  });
});
