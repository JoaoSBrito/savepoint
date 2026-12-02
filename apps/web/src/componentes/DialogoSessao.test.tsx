import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { diaAnterior, hojeEmSaoPaulo } from "@savepoint/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar, umJogo } from "@/teste/fabricas";
import { DialogoSessao } from "./DialogoSessao";

const mutate = vi.fn();
vi.mock("@/hooks/useSessoes", () => ({ useRegistrarSessao: () => ({ mutate, isPending: false }) }));

const hk = umJogo({ titulo: "Hollow Knight", status: "jogando", minutosJogados: 1920 });
beforeEach(() => {
  mutate.mockReset();
});

describe("DialogoSessao", () => {
  it("salva 1 h hoje por padrão e fecha", async () => {
    const onFechar = vi.fn();
    mutate.mockImplementation((_v, { onSuccess }) => onSuccess());
    renderizar(<DialogoSessao jogo={hk} onFechar={onFechar} />);
    expect(screen.getByRole("dialog", { name: "Registrar sessão" })).toHaveTextContent("Hollow Knight · 32 h no total");
    await userEvent.click(screen.getByRole("button", { name: "Salvar sessão" }));
    expect(mutate).toHaveBeenCalledWith({ jogo: hk, sessao: { jogoId: hk.id, minutos: 60, jogadoEm: hojeEmSaoPaulo(), anotacao: "", zerou: false, nota: null } }, expect.anything());
    expect(onFechar).toHaveBeenCalled();
  });

  it("atalhos, ajuste fino de 15 min e “ontem”", async () => {
    renderizar(<DialogoSessao jogo={hk} onFechar={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "+2 h" }));
    await userEvent.click(screen.getByRole("button", { name: "Mais 15 minutos" }));
    expect(screen.getByLabelText("Tempo da sessão: horas")).toHaveValue("2");
    expect(screen.getByLabelText("Tempo da sessão: minutos")).toHaveValue("15");
    await userEvent.click(screen.getByRole("combobox", { name: "Quando" }));
    await userEvent.click(screen.getByRole("option", { name: "Ontem" }));
    await userEvent.type(screen.getByRole("textbox", { name: "O que rolou? (opcional)" }), "Passei da Hornet");
    await userEvent.click(screen.getByRole("button", { name: "Salvar sessão" }));
    expect(mutate.mock.calls[0]![0].sessao).toMatchObject({ minutos: 135, jogadoEm: diaAnterior(hojeEmSaoPaulo()), anotacao: "Passei da Hornet" });
  });

  it("“Zerei nesta sessão!” pede a nota e muda o botão", async () => {
    renderizar(<DialogoSessao jogo={hk} onFechar={vi.fn()} />);
    await userEvent.click(screen.getByRole("checkbox", { name: "Zerei nesta sessão!" }));
    await userEvent.click(screen.getByRole("radio", { name: "5 corações" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar e zerar" }));
    expect(mutate.mock.calls[0]![0].sessao).toMatchObject({ zerou: true, nota: 5 });
  });

  it("digita o tempo e a data (dd/mm/aaaa); data no futuro ou incompleta não salva", async () => {
    renderizar(<DialogoSessao jogo={hk} onFechar={vi.fn()} />);
    const horas = screen.getByLabelText("Tempo da sessão: horas");
    await userEvent.type(horas, "3");
    await userEvent.type(screen.getByLabelText("Tempo da sessão: minutos"), "40");
    await userEvent.click(screen.getByRole("combobox", { name: "Quando" }));
    await userEvent.click(screen.getByRole("option", { name: "Outra data…" }));
    const campo = screen.getByLabelText("Data da sessão: data");
    await userEvent.clear(campo);
    await userEvent.type(campo, "01012099");
    expect(screen.getByRole("alert")).toHaveTextContent("A data não pode estar no futuro.");
    await userEvent.click(screen.getByRole("button", { name: "Salvar sessão" }));
    expect(mutate).not.toHaveBeenCalled();
    await userEvent.clear(campo);
    await userEvent.type(campo, "04112025");
    await userEvent.click(screen.getByRole("button", { name: "Salvar sessão" }));
    expect(mutate.mock.calls[0]![0].sessao).toMatchObject({ minutos: 220, jogadoEm: "2025-11-04" });
  });

  it("fechado não mostra nada", () => {
    renderizar(<DialogoSessao jogo={null} onFechar={vi.fn()} />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
