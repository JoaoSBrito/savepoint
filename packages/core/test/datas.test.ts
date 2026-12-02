import { describe, expect, it } from "vitest";
import { entrarSchema, formatarData, formatarDataCurta, formatarDiaMes, hojeEmSaoPaulo } from "../src";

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

describe("entrarSchema", () => {
  it("aceita e-mail e senha", () => expect(entrarSchema.safeParse({ email: "voce@email.com", senha: "x" }).success).toBe(true));
  it("explica o que está errado", () => {
    const r = entrarSchema.safeParse({ email: "voce", senha: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.message)).toEqual(["Confira o e-mail", "Digite a senha"]);
  });
});
