import { describe, expect, it } from "vitest";
import { descerNaFila, moverNaFila, subirNaFila } from "../src";

const fila = ["hades", "sea", "disco", "hike"];

describe("fila", () => {
  it("move para qualquer posição", () => expect(moverNaFila(fila, 3, 0)).toEqual(["hike", "hades", "sea", "disco"]));
  it("limita o destino às pontas", () => expect(moverNaFila(fila, 0, 99)).toEqual(["sea", "disco", "hike", "hades"]));
  it("sobe e desce uma posição", () => {
    expect(subirNaFila(fila, "disco")).toEqual(["hades", "disco", "sea", "hike"]);
    expect(descerNaFila(fila, "disco")).toEqual(["hades", "sea", "hike", "disco"]);
  });
  it("as pontas não saem do lugar", () => {
    expect(subirNaFila(fila, "hades")).toEqual(fila);
    expect(descerNaFila(fila, "hike")).toEqual(fila);
  });
  it("não altera a lista original", () => {
    moverNaFila(fila, 0, 2);
    expect(fila).toEqual(["hades", "sea", "disco", "hike"]);
  });
});
