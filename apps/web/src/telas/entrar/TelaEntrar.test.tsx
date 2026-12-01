import { ThemeProvider } from "@mui/material/styles";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { tema } from "@savepoint/ui/tema";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { destinoSeguro, TelaEntrar } from "./TelaEntrar";

const replace = vi.fn();
const signInWithPassword = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ supabaseNavegador: () => ({ auth: { signInWithPassword } }) }));

const renderizar = (voltar?: string) => render(<ThemeProvider theme={tema}><TelaEntrar voltar={voltar} /></ThemeProvider>);

beforeEach(() => {
  replace.mockReset();
  signInWithPassword.mockReset();
});

describe("TelaEntrar", () => {
  it("valida antes de chamar o Supabase", async () => {
    const user = userEvent.setup();
    renderizar();
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Confira o e-mail")).toBeInTheDocument();
    expect(screen.getByText("Digite a senha")).toBeInTheDocument();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("entra e volta para a página pedida", async () => {
    const user = userEvent.setup();
    signInWithPassword.mockResolvedValue({ error: null });
    renderizar("/biblioteca");
    await user.type(screen.getByLabelText("E-mail"), "voce@email.com");
    await user.type(screen.getByLabelText("Senha"), "segredo");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(signInWithPassword).toHaveBeenCalledWith({ email: "voce@email.com", password: "segredo" });
    expect(replace).toHaveBeenCalledWith("/biblioteca");
  });

  it("explica quando a senha não confere", async () => {
    const user = userEvent.setup();
    signInWithPassword.mockResolvedValue({ error: { status: 400, message: "Invalid login credentials" } });
    renderizar();
    await user.type(screen.getByLabelText("E-mail"), "voce@email.com");
    await user.type(screen.getByLabelText("Senha"), "errada");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha não conferem.");
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("destinoSeguro", () => {
  it("só aceita caminhos internos", () => {
    expect(destinoSeguro("/jogos/1")).toBe("/jogos/1");
    expect(destinoSeguro("//site.com")).toBe("/");
    expect(destinoSeguro("https://site.com")).toBe("/");
    expect(destinoSeguro(undefined)).toBe("/");
  });
});
