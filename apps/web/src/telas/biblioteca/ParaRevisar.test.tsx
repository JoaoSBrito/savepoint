import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import { ParaRevisar } from "./ParaRevisar";

describe("ParaRevisar", () => {
  it("lista só os zerados com a data para conferir, com link para os Detalhes", () => {
    const celeste = umJogo({ id: "c", titulo: "Celeste", status: "concluido", concluidoEm: "2026-11-01", revisarConclusao: true });
    const conferido = umJogo({ id: "o", titulo: "Outer Wilds", status: "concluido", concluidoEm: "2026-11-01" });
    renderizar(<ParaRevisar jogos={[celeste, conferido]} />);
    expect(screen.getByRole("heading", { name: "1 jogo zerado com a data para conferir" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Celeste" })).toHaveAttribute("href", "/jogos/c");
    expect(screen.queryByRole("link", { name: "Outer Wilds" })).toBeNull();
  });

  it("some quando não há nada para conferir", () => {
    const { container } = renderizar(<ParaRevisar jogos={[umJogo({ status: "concluido" })]} />);
    expect(container.querySelector("section")).toBeNull();
  });
});
