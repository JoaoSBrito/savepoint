import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderizar } from "@/teste/fabricas";
import { useAvisos } from "@/stores/avisos";
import { AvisoGlobal } from "./AvisoGlobal";

describe("AvisoGlobal", () => {
  it("mostra o aviso e executa o Desfazer", async () => {
    const desfazer = vi.fn();
    renderizar(<AvisoGlobal />);
    act(() => useAvisos.getState().mostrar({ tipo: "sucesso", mensagem: "Tunic agora está em “Pausado”.", acao: { rotulo: "Desfazer", aoClicar: desfazer } }));
    expect(screen.getByRole("status")).toHaveTextContent("Tunic agora está em “Pausado”.");
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(desfazer).toHaveBeenCalled();
    expect(useAvisos.getState().aviso).toBeNull();
  });

  it("erros são anunciados como alerta", () => {
    renderizar(<AvisoGlobal />);
    act(() => useAvisos.getState().mostrar({ tipo: "erro", mensagem: "Não deu para salvar." }));
    expect(screen.getByRole("alert")).toHaveTextContent("Não deu para salvar.");
  });
});
