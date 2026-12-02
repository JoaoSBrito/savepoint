import { afterEach, describe, expect, it, vi } from "vitest";
import { ErroDeDados } from "@/lib/erros";
import { adicionarJogo, buscarCatalogo } from "./catalogo";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => fetchMock.mockReset());

describe("serviço do catálogo", () => {
  it("busca com o termo na URL e valida o retorno", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ resultados: [{ id_externo: 1, titulo: "Hades", ano: 2020, estudio: null, generos: [], plataformas: ["pc"], capa_url: null, duracao_media_min: null, ja_na_toca: [] }] })));
    const r = await buscarCatalogo("hades & co");
    expect(fetchMock.mock.calls[0]![0]).toBe("/api/catalogo/busca?q=hades%20%26%20co");
    expect(r[0]?.titulo).toBe("Hades");
  });

  it("transforma o erro do servidor numa mensagem com código", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ codigo: "igdb_fora", mensagem: "A base de jogos não respondeu." }), { status: 502 }));
    const e = await buscarCatalogo("hades").catch((x) => x);
    expect(e).toBeInstanceOf(ErroDeDados);
    expect([e.message, e.codigo]).toEqual(["A base de jogos não respondeu.", "igdb_fora"]);
  });

  it("sem internet avisa de forma clara", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(adicionarJogo({ idExterno: 1, plataformaId: "pc", status: "quero_jogar", prioridade: null, iniciadoEm: null, concluidoEm: null, nota: null, minutos: 0 })).rejects.toThrow("Sem conexão com a internet");
  });

  it("adiciona e devolve o id", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: "abc" }), { status: 201 }));
    expect(await adicionarJogo({ idExterno: 1, plataformaId: "pc", status: "quero_jogar", prioridade: "alta", iniciadoEm: null, concluidoEm: null, nota: null, minutos: 0 })).toBe("abc");
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toMatchObject({ idExterno: 1, prioridade: "alta" });
  });
});
