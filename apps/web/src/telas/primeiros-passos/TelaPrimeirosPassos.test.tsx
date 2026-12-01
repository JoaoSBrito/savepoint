import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderizar } from "@/teste/fabricas";
import { TelaPrimeirosPassos } from "./TelaPrimeirosPassos";

const push = vi.fn();
const salvar = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/hooks/useJogos", () => ({ usePlataformas: () => ({ data: [{ id: "pc", nome: "PC" }, { id: "switch", nome: "Nintendo Switch" }] }) }));
vi.mock("@/hooks/useCatalogo", () => ({
  useMinhasPlataformas: () => ({ data: [] }),
  useSalvarMinhasPlataformas: () => ({ mutate: salvar, isPending: false, isError: false }),
}));

beforeEach(() => {
  push.mockReset();
  salvar.mockReset();
  salvar.mockImplementation((_ids, { onSuccess }) => onSuccess());
});

describe("TelaPrimeirosPassos", () => {
  it("salva as plataformas escolhidas e vai adicionar o primeiro jogo", async () => {
    renderizar(<TelaPrimeirosPassos />);
    await userEvent.click(screen.getByRole("button", { name: "+ PC" }));
    expect(screen.getByRole("button", { name: "✓ PC" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "+ Adicionar meu primeiro jogo" }));
    expect(salvar).toHaveBeenCalledWith(["pc"], expect.anything());
    expect(push).toHaveBeenCalledWith("/adicionar");
  });

  it("sem mexer nas plataformas, só segue", async () => {
    renderizar(<TelaPrimeirosPassos />);
    await userEvent.click(screen.getByRole("button", { name: "Pular por agora" }));
    expect(salvar).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/biblioteca");
  });
});
