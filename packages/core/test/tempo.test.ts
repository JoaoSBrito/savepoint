import { describe, expect, it } from "vitest";
import { ajustarMinutos, formatarHoras, formatarMinutos, horasParaMinutos } from "../src";

describe("formatarMinutos", () => {
  it.each([
    [0, "0 h"],
    [45, "45 min"],
    [60, "1 h"],
    [90, "1 h 30"],
    [125, "2 h 05"],
    [1920, "32 h"],
  ])("%i minutos → %s", (min, texto) => expect(formatarMinutos(min)).toBe(texto));

  it("nunca mostra tempo negativo", () => expect(formatarMinutos(-30)).toBe("0 h"));
});

describe("formatarHoras", () => {
  it("mostra só as horas cheias", () => expect(formatarHoras(1950)).toBe("32 h"));
});

describe("conversões e ajustes", () => {
  it("converte horas em minutos", () => expect(horasParaMinutos(1.5)).toBe(90));
  it("não passa do mínimo", () => {
    expect(ajustarMinutos(15, -15, 15)).toBe(15);
    expect(ajustarMinutos(60, 15)).toBe(75);
  });
});
