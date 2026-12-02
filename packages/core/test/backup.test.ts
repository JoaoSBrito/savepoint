import { describe, expect, it } from "vitest";
import { chaveDoJogo, lerBackup, nomeDoArquivo, paraCsv, resumirBackup, type Backup } from "../src";

const backup: Backup = {
  formato: "savepoint-backup",
  versao: 1,
  exportado_em: "2026-12-01T10:00:00Z",
  perfil: { tema: "auto", meta_anual: 12 },
  plataformas: ["pc"],
  jogos: [
    {
      catalogo: { id_externo: 1, titulo: "Hollow Knight", ano: 2017, estudio: "Team Cherry", generos: ["Metroidvania"], plataformas: ["pc"], capa_url: null, duracao_media_min: 1620 },
      plataforma_id: "pc", status: "jogando", prioridade: null, posicao_fila: null, nota: null, minutos_jogados: 1920, iniciado_em: "2026-03-12", concluido_em: null, anotacoes: "Falta o chefe; \"difícil\"", criado_em: "2026-03-01T12:00:00Z",
      sessoes: [{ jogado_em: "2026-11-29", minutos: 120, anotacao: "" }],
      historico: [{ de: null, para: "jogando", em: "2026-03-12T20:00:00Z" }],
    },
    {
      catalogo: { id_externo: 2, titulo: "Hades II", ano: 2025, estudio: null, generos: [], plataformas: [], capa_url: null, duracao_media_min: null },
      plataforma_id: "pc", status: "quero_jogar", prioridade: "alta", posicao_fila: 1, nota: null, minutos_jogados: 0, iniciado_em: null, concluido_em: null, anotacoes: "", criado_em: "2026-03-01T12:00:00Z",
      sessoes: [], historico: [],
    },
  ],
};

describe("lerBackup", () => {
  it("aceita um backup válido", () => expect(lerBackup(JSON.stringify(backup))).toEqual({ ok: true, backup }));
  it("explica cada problema em português", () => {
    expect(lerBackup("isto não é json")).toMatchObject({ ok: false, erro: expect.stringContaining("não é um JSON válido") });
    expect(lerBackup('{"a":1}')).toMatchObject({ ok: false, erro: "Esse arquivo não parece um backup do Save Point." });
    expect(lerBackup(JSON.stringify({ ...backup, versao: 2 }))).toMatchObject({ ok: false, erro: expect.stringContaining("versão") });
    const ruim = { ...backup, jogos: [backup.jogos[0], { ...backup.jogos[1], status: "zerado" }] };
    expect(lerBackup(JSON.stringify(ruim))).toMatchObject({ ok: false, erro: "O jogo nº 2 do backup tem dados inválidos. Nada foi importado." });
  });
});

describe("resumirBackup", () => {
  it("conta jogos, sessões, novos e repetidos", () => {
    expect(resumirBackup(backup, new Set([chaveDoJogo(1, "pc")]))).toMatchObject({ jogos: 2, sessoes: 1, novos: 1, repetidos: 1 });
  });
});

describe("arquivos", () => {
  it("nomes com a data", () => {
    expect(nomeDoArquivo("2026-12-01", "json")).toBe("savepoint-backup-2026-12-01.json");
    expect(nomeDoArquivo("2026-12-01", "csv")).toBe("savepoint-biblioteca-2026-12-01.csv");
  });
  it("CSV com ponto e vírgula, aspas escapadas e horas com vírgula", () => {
    const csv = paraCsv([{ titulo: "Hollow Knight", plataforma: "PC", status: "jogando", prioridade: null, nota: null, minutosJogados: 1950, iniciadoEm: "2026-03-12", concluidoEm: null, generos: ["Metroidvania", "Ação"], anotacoes: 'Falta o chefe; "difícil"' }]);
    const [cab, linha] = csv.replace("\uFEFF", "").split("\r\n");
    expect(cab).toBe("Jogo;Plataforma;Status;Prioridade;Nota;Horas;Comecei em;Zerei em;Gêneros;Anotações");
    expect(linha).toBe('Hollow Knight;PC;Jogando;;;32,5;2026-03-12;;Metroidvania, Ação;"Falta o chefe; ""difícil"""');
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });
});
