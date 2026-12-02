import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { CapaJogo, ChipFiltro, CampoHoras, ContadorNumerico, ControleSegmentado, Coracoes, SeletorStatus, tomDaCapa } from "../src";
import { renderizar } from "./renderizar";

describe("Coracoes", () => {
  it("dá a nota e limpa clicando de novo no mesmo coração", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderizar(<Coracoes valor={4} onChange={onChange} />);
    const grupo = screen.getByRole("radiogroup", { name: "Nota pessoal" });
    expect(within(grupo).getByRole("radio", { name: "4 corações" })).toHaveAttribute("aria-checked", "true");
    await user.click(within(grupo).getByRole("radio", { name: "2 corações" }));
    expect(onChange).toHaveBeenLastCalledWith(2);
    await user.click(within(grupo).getByRole("radio", { name: "4 corações" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
  it("sem onChange só exibe", () => {
    renderizar(<Coracoes valor={3} />);
    expect(screen.getByRole("img", { name: "3 de 5 corações" })).toBeInTheDocument();
  });
});

describe("ControleSegmentado", () => {
  it("marca a opção escolhida", async () => {
    function Exemplo() {
      const [v, setV] = useState<"baixa" | "media" | "alta">("media");
      return <ControleSegmentado rotulo="Prioridade" valor={v} onChange={setV} opcoes={[{ valor: "baixa", rotulo: "Baixa" }, { valor: "media", rotulo: "Média" }, { valor: "alta", rotulo: "Alta" }]} />;
    }
    renderizar(<Exemplo />);
    await userEvent.click(screen.getByRole("radio", { name: "Alta" }));
    expect(screen.getByRole("radio", { name: "Alta" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Média" })).toHaveAttribute("aria-checked", "false");
  });
});

describe("ContadorNumerico", () => {
  it("soma e subtrai respeitando o mínimo", async () => {
    const onChange = vi.fn();
    renderizar(<ContadorNumerico valor={60} onChange={onChange} passo={60} formatar={(m) => `${m / 60} h`} rotuloMenos="Menos 1 hora" rotuloMais="Mais 1 hora" />);
    expect(screen.getByText("1 h")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mais 1 hora" }));
    expect(onChange).toHaveBeenLastCalledWith(120);
    await userEvent.click(screen.getByRole("button", { name: "Menos 1 hora" }));
    expect(onChange).toHaveBeenLastCalledWith(0);
  });
  it("desabilita o menos no mínimo", () => {
    renderizar(<ContadorNumerico valor={0} onChange={vi.fn()} passo={60} formatar={String} rotuloMenos="Menos" rotuloMais="Mais" />);
    expect(screen.getByRole("button", { name: "Menos" })).toBeDisabled();
  });
});

describe("SeletorStatus", () => {
  it("abre os 5 status e avisa a escolha", async () => {
    const user = userEvent.setup();
    const onEscolher = vi.fn();
    renderizar(<SeletorStatus status="jogando" titulo="Celeste" onEscolher={onEscolher} />);
    await user.click(screen.getByRole("button", { name: "Status de Celeste: Jogando. Mudar status" }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(5);
    await user.click(within(menu).getByRole("menuitem", { name: "Concluído" }));
    expect(onEscolher).toHaveBeenCalledWith("concluido");
  });
  it("escolher o mesmo status não faz nada", async () => {
    const user = userEvent.setup();
    const onEscolher = vi.fn();
    renderizar(<SeletorStatus status="pausado" titulo="Tunic" onEscolher={onEscolher} />);
    await user.click(screen.getByRole("button", { name: /Mudar status/ }));
    await user.click(screen.getByRole("menuitem", { name: "Pausado" }));
    expect(onEscolher).not.toHaveBeenCalled();
  });
});

describe("ChipFiltro", () => {
  it("indica se está ligado e mostra a contagem", () => {
    renderizar(<ChipFiltro rotulo="Jogando" marcado contagem={2} onClick={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Jogando 2" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("CapaJogo", () => {
  it("sem imagem mostra um bloco com tom fixo por jogo", () => {
    expect(tomDaCapa("Celeste")).toBe(tomDaCapa("Celeste"));
    const { container } = renderizar(<CapaJogo titulo="Celeste" url={null} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container).toHaveTextContent("Celeste");
  });
  it("com imagem usa a capa", () => {
    const { container } = renderizar(<CapaJogo titulo="Celeste" url="https://images.igdb.com/igdb/image/upload/t_cover_big/x.jpg" />);
    expect(container.querySelector("img")).toHaveAttribute("src", expect.stringContaining("images.igdb.com"));
  });
});

describe("BlocosProgresso", () => {
  it("acende os blocos pela fração e informa o valor", async () => {
    const { BlocosProgresso } = await import("../src");
    const { container } = renderizar(<BlocosProgresso fracao={0.7} rotulo="70% da duração média" />);
    expect(screen.getByRole("progressbar", { name: "70% da duração média" })).toHaveAttribute("aria-valuenow", "70");
    expect(container.querySelectorAll("[role=progressbar] > div")).toHaveLength(10);
  });
});

describe("CampoHoras", () => {
  function Controlado({ inicial = 0, maximo, onChange }: { inicial?: number; maximo?: number; onChange: (m: number) => void }) {
    const [v, setV] = useState(inicial);
    return (
      <CampoHoras
        valor={v}
        onChange={(m) => {
          setV(m);
          onChange(m);
        }}
        rotulo="Horas jogadas"
        passo={60}
        maximo={maximo}
        rotuloMenos="Menos 1 hora"
        rotuloMais="Mais 1 hora"
      />
    );
  }

  it("digita horas e minutos", async () => {
    const onChange = vi.fn();
    renderizar(<Controlado onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Horas jogadas: horas"), "120");
    expect(onChange).toHaveBeenLastCalledWith(120 * 60);
    await userEvent.type(screen.getByLabelText("Horas jogadas: minutos"), "30");
    expect(onChange).toHaveBeenLastCalledWith(120 * 60 + 30);
  });

  it("ao sair, ajeita minutos demais e campo vazio; − / + continuam funcionando", async () => {
    const onChange = vi.fn();
    renderizar(<Controlado inicial={60} onChange={onChange} />);
    const minutos = screen.getByLabelText("Horas jogadas: minutos");
    await userEvent.type(minutos, "75");
    await userEvent.tab();
    expect(screen.getByLabelText("Horas jogadas: horas")).toHaveValue("2");
    expect(minutos).toHaveValue("15");
    await userEvent.click(screen.getByRole("button", { name: "Mais 1 hora" }));
    expect(onChange).toHaveBeenLastCalledWith(195);
    expect(screen.getByLabelText("Horas jogadas: horas")).toHaveValue("3");
    await userEvent.clear(screen.getByLabelText("Horas jogadas: horas"));
    await userEvent.tab();
    expect(screen.getByLabelText("Horas jogadas: horas")).toHaveValue("0");
    expect(onChange).toHaveBeenLastCalledWith(15);
  });

  it("respeita o máximo", async () => {
    const onChange = vi.fn();
    renderizar(<Controlado maximo={24 * 60} onChange={onChange} />);
    await userEvent.type(screen.getByLabelText("Horas jogadas: horas"), "30");
    await userEvent.tab();
    expect(onChange).toHaveBeenLastCalledWith(24 * 60);
    expect(screen.getByRole("button", { name: "Mais 1 hora" })).toBeDisabled();
  });
});
