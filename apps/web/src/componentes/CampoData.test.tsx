import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderizar } from "@/teste/fabricas";
import { CampoData, modoDoValor } from "./CampoData";

const HOJE = "2026-12-02";

describe("modoDoValor", () => {
  it("hoje, outra data e não lembro", () => {
    expect(modoDoValor(HOJE, HOJE, true)).toBe("hoje");
    expect(modoDoValor("2019-11-04", HOJE, true)).toBe("outra");
    expect(modoDoValor(null, HOJE, true)).toBe("nao_lembro");
    expect(modoDoValor(null, HOJE, false)).toBeNull();
  });
});

describe("CampoData", () => {
  it("“Outra data…” abre o calendário e só avisa com a data completa", async () => {
    const onChange = vi.fn();
    renderizar(<CampoData rotulo="Zerei em" valor={null} onChange={onChange} hoje={HOJE} permitirNaoLembro={false} />);
    const grupo = screen.getByRole("radiogroup", { name: "Zerei em" });
    expect(within(grupo).getAllByRole("radio").map((r) => r.textContent)).toEqual(["Hoje", "Outra data…"]);
    expect(screen.queryByLabelText("Zerei em: data")).toBeNull();
    await userEvent.click(within(grupo).getByRole("radio", { name: "Outra data…" }));
    expect(onChange).not.toHaveBeenCalled();
    const campo = screen.getByLabelText("Zerei em: data");
    expect(campo).toHaveAttribute("max", HOJE);
    await userEvent.type(campo, "2019-11-04");
    expect(onChange).toHaveBeenLastCalledWith("2019-11-04");
  });

  it("“Hoje” e “Não lembro” mudam na hora", async () => {
    const onChange = vi.fn();
    renderizar(<CampoData rotulo="Comecei em" valor="2019-11-04" onChange={onChange} hoje={HOJE} />);
    await userEvent.click(screen.getByRole("radio", { name: "Hoje" }));
    expect(onChange).toHaveBeenLastCalledWith(HOJE);
    await userEvent.click(screen.getByRole("radio", { name: "Não lembro" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
