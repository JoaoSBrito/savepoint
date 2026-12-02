"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { aplicarStatus, hojeEmSaoPaulo, NOME_DO_STATUS, type Status } from "@savepoint/core";
import { mensagemDoErro } from "@/lib/erros";
import {
  atualizarJogo,
  carregarLinhaDoTempo,
  listarJogos,
  listarPlataformas,
  obterJogo,
  removerJogo,
  reordenarFila,
  type CamposEditaveis,
  type Jogo,
} from "@/services/jogos";
import { useAvisos } from "@/stores/avisos";

export const chaves = {
  jogos: ["jogos"] as const,
  jogo: (id: string) => ["jogos", id] as const,
  linhaDoTempo: (id: string) => ["linha-do-tempo", id] as const,
  plataformas: ["plataformas"] as const,
};

export function useJogos() {
  return useQuery({ queryKey: chaves.jogos, queryFn: listarJogos });
}

export function useJogo(id: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: chaves.jogo(id),
    queryFn: () => obterJogo(id),
    // Vindo da biblioteca, a tela abre na hora com o que já está em memória.
    initialData: () => qc.getQueryData<Jogo[]>(chaves.jogos)?.find((j) => j.id === id),
  });
}

export function usePlataformas() {
  return useQuery({ queryKey: chaves.plataformas, queryFn: listarPlataformas, staleTime: Infinity });
}

export function useLinhaDoTempo(id: string) {
  return useQuery({ queryKey: chaves.linhaDoTempo(id), queryFn: () => carregarLinhaDoTempo(id) });
}

/** Aplica a mudança na memória, com as mesmas regras de status do banco. */
export function aplicarLocalmente(jogo: Jogo, campos: Partial<CamposEditaveis>, todos: readonly Jogo[], hoje = hojeEmSaoPaulo()): Jogo {
  let novo: Jogo = { ...jogo, ...campos };
  if (campos.status && campos.status !== jogo.status) {
    const ultima = Math.max(0, ...todos.map((j) => j.posicaoFila ?? 0));
    const r = aplicarStatus(
      { status: jogo.status, iniciadoEm: campos.iniciadoEm !== undefined ? campos.iniciadoEm : jogo.iniciadoEm, concluidoEm: campos.concluidoEm !== undefined ? campos.concluidoEm : jogo.concluidoEm, posicaoFila: jogo.posicaoFila },
      campos.status,
      hoje,
      ultima,
    );
    novo = { ...novo, ...r };
  }
  // Mexeu na data de conclusão: ela foi conferida (igual ao banco).
  if (novo.concluidoEm !== jogo.concluidoEm) novo = { ...novo, revisarConclusao: false };
  return novo;
}

function trocarNoCache(qc: QueryClient, jogo: Jogo) {
  qc.setQueryData<Jogo[]>(chaves.jogos, (lista) => lista?.map((j) => (j.id === jogo.id ? jogo : j)));
  qc.setQueryData<Jogo | null>(chaves.jogo(jogo.id), jogo);
}

interface Contexto {
  anterior?: Jogo;
}

/** Salva campos de um jogo, mostrando o resultado na hora (e voltando atrás se der erro). */
export function useAtualizarJogo() {
  const qc = useQueryClient();
  const mostrar = useAvisos((s) => s.mostrar);
  return useMutation<Jogo, Error, { id: string; campos: Partial<CamposEditaveis> }, Contexto>({
    mutationFn: ({ id, campos }) => atualizarJogo(id, campos),
    onMutate: async ({ id, campos }) => {
      await qc.cancelQueries({ queryKey: chaves.jogos });
      const todos = qc.getQueryData<Jogo[]>(chaves.jogos) ?? [];
      const anterior = qc.getQueryData<Jogo | null>(chaves.jogo(id)) ?? todos.find((j) => j.id === id);
      if (anterior) trocarNoCache(qc, aplicarLocalmente(anterior, campos, todos));
      return { anterior };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.anterior) trocarNoCache(qc, ctx.anterior);
      mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível salvar a mudança.") });
    },
    onSuccess: (jogo, { campos }) => {
      trocarNoCache(qc, jogo);
      if (campos.status || campos.concluidoEm !== undefined) void qc.invalidateQueries({ queryKey: chaves.linhaDoTempo(jogo.id) });
    },
  });
}

/** Mensagem depois de mudar o status. */
export function mensagemDoStatus(titulo: string, status: Status): string {
  return status === "concluido" ? `Jogo zerado! ${titulo} foi para a estante de troféus.` : `${titulo} agora está em “${NOME_DO_STATUS[status]}”.`;
}

/** Mudar status com um clique, com “Desfazer” no aviso. */
export function useMudarStatus() {
  const atualizar = useAtualizarJogo();
  const mostrar = useAvisos((s) => s.mostrar);
  const mudar = (jogo: Jogo, status: Status) => {
    const anterior = { status: jogo.status, iniciadoEm: jogo.iniciadoEm, concluidoEm: jogo.concluidoEm };
    atualizar.mutate(
      { id: jogo.id, campos: { status } },
      {
        onSuccess: () =>
          mostrar({
            tipo: "sucesso",
            mensagem: mensagemDoStatus(jogo.titulo, status),
            acao: { rotulo: "Desfazer", aoClicar: () => atualizar.mutate({ id: jogo.id, campos: anterior }) },
          }),
      },
    );
  };
  return { mudar, pendente: atualizar.isPending };
}

export function useRemoverJogo() {
  const qc = useQueryClient();
  const mostrar = useAvisos((s) => s.mostrar);
  return useMutation<void, Error, Jogo>({
    mutationFn: (jogo) => removerJogo(jogo.id),
    onSuccess: (_r, jogo) => {
      qc.setQueryData<Jogo[]>(chaves.jogos, (lista) => lista?.filter((j) => j.id !== jogo.id));
      qc.removeQueries({ queryKey: chaves.jogo(jogo.id) });
      mostrar({ tipo: "sucesso", mensagem: `${jogo.titulo} saiu da toca.` });
    },
    onError: (e) => mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível remover o jogo.") }),
  });
}

/** Aplica uma nova ordem da fila na memória. */
export function aplicarOrdemDaFila(jogos: readonly Jogo[], ids: readonly string[]): Jogo[] {
  const posicao = new Map(ids.map((id, i) => [id, i + 1]));
  return jogos.map((j) => (posicao.has(j.id) ? { ...j, posicaoFila: posicao.get(j.id)! } : j));
}

/** Reordena a fila mostrando a nova ordem na hora (e voltando atrás se o banco recusar). */
export function useReordenarFila() {
  const qc = useQueryClient();
  const mostrar = useAvisos((s) => s.mostrar);
  return useMutation<void, Error, string[], { anterior?: Jogo[] }>({
    mutationFn: (ids) => reordenarFila(ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: chaves.jogos });
      const anterior = qc.getQueryData<Jogo[]>(chaves.jogos);
      if (anterior) qc.setQueryData(chaves.jogos, aplicarOrdemDaFila(anterior, ids));
      return { anterior };
    },
    onError: (e, _ids, ctx) => {
      if (ctx?.anterior) qc.setQueryData(chaves.jogos, ctx.anterior);
      mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível salvar a ordem da fila.") });
      void qc.invalidateQueries({ queryKey: chaves.jogos });
    },
  });
}
