import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { BotaoPixel, EstadoErro, EstadoVazio, IconePixel, LogoSavePoint, Painel, SeloStatus } from "../src";
import { renderizar } from "./renderizar";

describe("BotaoPixel", () => {
  it("é um botão acessível que responde ao clique", async () => {
    const onClick = vi.fn();
    renderizar(<BotaoPixel onClick={onClick}>+ Novo jogo</BotaoPixel>);
    await userEvent.click(screen.getByRole("button", { name: "+ Novo jogo" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it("desabilitado não dispara", async () => {
    const onClick = vi.fn();
    renderizar(<BotaoPixel disabled onClick={onClick}>Salvar</BotaoPixel>);
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });
});

describe("SeloStatus", () => {
  it("mostra o nome do status", () => {
    renderizar(<SeloStatus status="quero_jogar" />);
    expect(screen.getByText("Quero jogar")).toBeInTheDocument();
  });
});

describe("IconePixel", () => {
  it("é decorativo sem rótulo e acessível com rótulo", () => {
    const { container } = renderizar(<IconePixel nome="inicio" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    renderizar(<IconePixel nome="buscar" rotulo="Buscar" />);
    expect(screen.getByRole("img", { name: "Buscar" })).toBeInTheDocument();
  });
});

describe("LogoSavePoint", () => {
  it("tem nome acessível e pode mostrar o nome escrito", () => {
    renderizar(<LogoSavePoint comNome />);
    expect(screen.getByRole("img", { name: "Save Point" })).toBeInTheDocument();
    expect(screen.getByText("Save Point")).toBeInTheDocument();
  });
});

describe("estados", () => {
  it("vazio mostra título, descrição e ação", () => {
    renderizar(<EstadoVazio titulo="Nada por aqui" descricao="Adicione um jogo." acao={<button>Adicionar</button>} />);
    expect(screen.getByText("Nada por aqui")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adicionar" })).toBeInTheDocument();
  });
  it("erro tranquiliza e permite tentar de novo", async () => {
    const tentar = vi.fn();
    renderizar(<EstadoErro mensagem="Não foi possível carregar." onTentarDeNovo={tentar} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Seus dados estão seguros.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(tentar).toHaveBeenCalled();
  });
  it("painel renderiza o conteúdo", () => {
    renderizar(<Painel>conteúdo</Painel>);
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });
});
