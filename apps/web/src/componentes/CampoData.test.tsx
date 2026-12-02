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
    await userEvent.type(campo, "0411201");
    expect(campo).toHaveValue("04/11/201");
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.type(campo, "9");
    expect(onChange).toHaveBeenLastCalledWith("2019-11-04");
    expect(screen.getByRole("button", { name: "Zerei em: escolher no calendário" })).toBeInTheDocument();
  });

  it("não envia o ano pela metade nem datas impossíveis; avisa quando incompleta", async () => {
    const onChange = vi.fn();
    const onPendente = vi.fn();
    renderizar(<CampoData rotulo="Comecei em" valor={null} onChange={onChange} hoje={HOJE} onPendente={onPendente} />);
    await userEvent.click(screen.getByRole("radio", { name: "Outra data…" }));
    expect(onPendente).toHaveBeenLastCalledWith(true);
    const campo = screen.getByLabelText("Comecei em: data");
    await userEvent.type(campo, "31022020");
    expect(screen.getByRole("alert")).toHaveTextContent("Essa data não existe.");
    await userEvent.clear(campo);
    await userEvent.type(campo, "0411");
    await userEvent.tab();
    expect(screen.getByRole("alert")).toHaveTextContent("Complete a data no formato dd/mm/aaaa.");
    expect(onChange).not.toHaveBeenCalled();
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
