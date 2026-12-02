"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatarHoras, type NovaSessao } from "@savepoint/core";
import { mensagemDoErro } from "@/lib/erros";
import type { Jogo } from "@/services/jogos";
import { listarSessoesDoAno, listarTodasSessoes, registrarSessao, type ResultadoSessao } from "@/services/sessoes";
import { useAvisos } from "@/stores/avisos";
import { chaves, mensagemDoStatus } from "./useJogos";

export const chaveSessoesDoAno = (ano: number) => ["sessoes-do-ano", ano] as const;

export function useTodasSessoes() {
  return useQuery({ queryKey: ["sessoes-do-ano", "todas"], queryFn: listarTodasSessoes });
}

export function useSessoesDoAno(ano: number) {
  return useQuery({ queryKey: chaveSessoesDoAno(ano), queryFn: () => listarSessoesDoAno(ano) });
}

/** Mensagem depois de salvar a sessão. */
export function mensagemDaSessao(jogo: Pick<Jogo, "titulo">, r: ResultadoSessao, zerou: boolean): string {
  return zerou ? mensagemDoStatus(jogo.titulo, "concluido") : `Progresso salvo. ${formatarHoras(r.minutosJogados)} no total.`;
}

export function useRegistrarSessao() {
  const qc = useQueryClient();
  const mostrar = useAvisos((s) => s.mostrar);
  return useMutation<ResultadoSessao, Error, { jogo: Jogo; sessao: NovaSessao }>({
    mutationFn: ({ sessao }) => registrarSessao(sessao),
    onSuccess: (r, { jogo, sessao }) => {
      mostrar({ tipo: "sucesso", mensagem: mensagemDaSessao(jogo, r, sessao.zerou) });
      // Minutos, status, datas e última sessão mudaram: recarrega o que depende disso.
      void qc.invalidateQueries({ queryKey: chaves.jogos });
      void qc.invalidateQueries({ queryKey: chaves.linhaDoTempo(jogo.id) });
      void qc.invalidateQueries({ queryKey: ["sessoes-do-ano"] });
    },
    onError: (e) => mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível salvar a sessão.") }),
  });
}
