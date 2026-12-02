import { ThemeProvider } from "@mui/material/styles";
import { render, screen, within } from "@testing-library/react";
import { tema } from "@savepoint/ui/tema";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "./AppShell";
import { itemAtivo } from "./itens";

let caminho = "/";
vi.mock("next/navigation", () => ({ usePathname: () => caminho }));
vi.mock("@/componentes/SincronizarTema", () => ({ SincronizarTema: () => null }));

const renderizar = () => render(<ThemeProvider theme={tema}><AppShell><p>conteúdo</p></AppShell></ThemeProvider>);

describe("AppShell", () => {
  it("mostra o conteúdo e as duas navegações (lateral e inferior)", () => {
    renderizar();
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
    expect(screen.getAllByRole("navigation", { name: "Principal" })).toHaveLength(2);
  });

  it("marca a página atual", () => {
    caminho = "/biblioteca";
    renderizar();
    const [lateral] = screen.getAllByRole("navigation", { name: "Principal" });
    expect(within(lateral!).getByRole("link", { name: "Biblioteca" })).toHaveAttribute("aria-current", "page");
    expect(within(lateral!).getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
  });

  it("tem o atalho de adicionar jogo nas duas navegações", () => {
    renderizar();
    expect(screen.getByRole("link", { name: "+ Novo jogo" })).toHaveAttribute("href", "/adicionar");
    expect(screen.getByRole("link", { name: "Adicionar jogo" })).toHaveAttribute("href", "/adicionar");
  });
});

describe("itemAtivo", () => {
  it("o Início só vale para /", () => {
    expect(itemAtivo("/", "/")).toBe(true);
    expect(itemAtivo("/biblioteca", "/")).toBe(false);
  });
  it("os detalhes de um jogo ficam em Biblioteca", () => expect(itemAtivo("/jogos/abc", "/biblioteca")).toBe(true));
  it("subpáginas contam", () => expect(itemAtivo("/ajustes/plataformas", "/ajustes")).toBe(true));
});
