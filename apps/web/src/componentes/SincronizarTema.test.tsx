import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SincronizarTema } from "./SincronizarTema";

const setMode = vi.fn();
let modo = "system";
let tema: string | undefined;
vi.mock("@mui/material/styles", () => ({ useColorScheme: () => ({ mode: modo, setMode }) }));
vi.mock("@/hooks/usePerfil", () => ({ usePerfil: () => ({ data: tema ? { tema } : undefined }) }));

beforeEach(() => {
  setMode.mockReset();
});

describe("SincronizarTema", () => {
  it("aplica o tema salvo na conta quando ele é diferente do atual", () => {
    tema = "escuro";
    render(<SincronizarTema />);
    expect(setMode).toHaveBeenCalledWith("dark");
  });
  it("não mexe se já está igual ou se o perfil ainda não chegou", () => {
    tema = "auto";
    render(<SincronizarTema />);
    tema = undefined;
    render(<SincronizarTema />);
    expect(setMode).not.toHaveBeenCalled();
  });
});
