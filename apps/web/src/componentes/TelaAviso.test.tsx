import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderizar } from "@/teste/fabricas";
import { TelaAviso } from "./TelaAviso";

describe("TelaAviso", () => {
  it("leva de volta ao Início", () => {
    renderizar(<TelaAviso titulo="Essa parte do mapa não existe" descricao="x" />);
    expect(screen.getByRole("heading", { name: "Essa parte do mapa não existe" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao Início" })).toHaveAttribute("href", "/");
  });
  it("em erro, permite tentar de novo", async () => {
    const tentar = vi.fn();
    renderizar(<TelaAviso titulo="Algo deu errado" descricao="x" onTentarDeNovo={tentar} />);
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(tentar).toHaveBeenCalled();
  });
});
