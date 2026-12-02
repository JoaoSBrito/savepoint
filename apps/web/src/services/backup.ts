"use client";

import { backupSchema, statusSchema, type Backup } from "@savepoint/core";
import { z } from "zod";
import { erroDeDados } from "@/lib/erros";
import { supabaseNavegador } from "@/lib/supabase/client";
import { listarJogos } from "./jogos";
import { obterPerfil } from "./perfil";
import { listarMinhasPlataformas } from "./plataformas";

/** Junta tudo da conta num backup (formato “savepoint-backup”, versão 1). */
export async function montarBackupDaConta(): Promise<Backup> {
  const cliente = supabaseNavegador();
  const [jogos, perfil, plataformas, sessoes, historico] = await Promise.all([
    listarJogos(),
    obterPerfil(),
    listarMinhasPlataformas(),
    cliente.from("sessoes").select("jogo_id, jogado_em, minutos, anotacao"),
    cliente.from("historico_status").select("jogo_id, de, para, em"),
  ]);
  if (sessoes.error) throw erroDeDados(sessoes.error, "Não foi possível montar o backup.");
  if (historico.error) throw erroDeDados(historico.error, "Não foi possível montar o backup.");
  const ses = z.array(z.object({ jogo_id: z.string(), jogado_em: z.string(), minutos: z.number().int(), anotacao: z.string() })).parse(sessoes.data);
  const his = z.array(z.object({ jogo_id: z.string(), de: statusSchema.nullable(), para: statusSchema, em: z.string() })).parse(historico.data);

  return backupSchema.parse({
    formato: "savepoint-backup",
    versao: 1,
    exportado_em: new Date().toISOString(),
    perfil: { tema: perfil.tema, meta_anual: perfil.meta_anual },
    plataformas,
    jogos: jogos.map((j) => ({
      catalogo: { id_externo: j.idExterno, titulo: j.titulo, ano: j.ano, estudio: j.estudio, generos: j.generos, plataformas: [], capa_url: j.capaUrl, duracao_media_min: j.duracaoMediaMin },
      plataforma_id: j.plataformaId,
      status: j.status,
      prioridade: j.prioridade,
      posicao_fila: j.posicaoFila,
      nota: j.nota,
      minutos_jogados: j.minutosJogados,
      iniciado_em: j.iniciadoEm,
      concluido_em: j.concluidoEm,
      anotacoes: j.anotacoes,
      criado_em: j.criadoEm,
      sessoes: ses.filter((s) => s.jogo_id === j.id).map(({ jogado_em, minutos, anotacao }) => ({ jogado_em, minutos, anotacao })),
      historico: his.filter((h) => h.jogo_id === j.id).map(({ de, para, em }) => ({ de, para, em })),
    })),
  });
}

export interface ResultadoImportacao {
  importados: number;
  ignorados: number;
  sessoes: number;
}

export async function importarBackup(backup: Backup, substituir: boolean): Promise<ResultadoImportacao> {
  const { data, error } = await supabaseNavegador().rpc("importar_backup", { p_dados: backup, p_substituir: substituir });
  if (error) throw erroDeDados(error, "Não foi possível importar o backup.");
  return z.object({ importados: z.number(), ignorados: z.number(), sessoes: z.number() }).parse(data);
}

/** Faz o navegador baixar um arquivo gerado na hora. */
export function baixarArquivo(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
