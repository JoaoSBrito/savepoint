import { STATUS } from "@savepoint/core";
import { describe, expect, it } from "vitest";
import { cantos, claro, escuro } from "../src/tokens";

/** Contraste WCAG entre duas cores #RRGGBB. */
function contraste(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

describe.each([
  ["claro", claro],
  ["escuro", escuro],
])("paleta %s", (_, c) => {
  it("texto e texto suave legíveis no fundo e na superfície (AA)", () => {
    for (const fundo of [c.fundo, c.superficie]) {
      expect(contraste(c.texto, fundo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.textoSuave, fundo)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("terracota (links e destaques) legível em todos os fundos", () => {
    for (const fundo of [c.fundo, c.superficie, c.superficie2, c.destaque]) expect(contraste(c.secundaria, fundo)).toBeGreaterThanOrEqual(4.5);
  });
  it("alerta, erro e sucesso legíveis como texto", () => {
    for (const cor of [c.alerta, c.erro, c.sucesso]) for (const fundo of [c.fundo, c.superficie]) expect(contraste(cor, fundo)).toBeGreaterThanOrEqual(4.5);
  });
  it("texto do botão principal legível", () => expect(contraste(c.sobrePrimaria, c.primaria)).toBeGreaterThanOrEqual(4.5));
  it("texto do botão de perigo legível", () => expect(contraste(c.sobreErro, c.erro)).toBeGreaterThanOrEqual(4.5));
  it("todo status tem selo legível", () => {
    for (const s of STATUS) expect(contraste(c.texto, c.status[s].fundo)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("cantos", () => {
  it("gera um polígono com 12 pontos", () => {
    expect(cantos(4).match(/,/g)).toHaveLength(11);
    expect(cantos(4)).toContain("calc(100% - 4px)");
  });
});
