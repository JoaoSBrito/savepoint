"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PerfilLinha } from "@savepoint/core";
import { mensagemDoErro } from "@/lib/erros";
import { atualizarPerfil, obterPerfil, type MudancasPerfil } from "@/services/perfil";
import { useAvisos } from "@/stores/avisos";

export const chavePerfil = ["perfil"] as const;

export function usePerfil() {
  return useQuery({ queryKey: chavePerfil, queryFn: obterPerfil, staleTime: 5 * 60_000 });
}

export function useAtualizarPerfil() {
  const qc = useQueryClient();
  const mostrar = useAvisos((s) => s.mostrar);
  return useMutation<void, Error, MudancasPerfil, { anterior?: PerfilLinha }>({
    mutationFn: async (m) => {
      const perfil = qc.getQueryData<PerfilLinha>(chavePerfil) ?? (await obterPerfil());
      await atualizarPerfil(perfil.id, m);
    },
    onMutate: async (m) => {
      await qc.cancelQueries({ queryKey: chavePerfil });
      const anterior = qc.getQueryData<PerfilLinha>(chavePerfil);
      if (anterior) qc.setQueryData(chavePerfil, { ...anterior, ...m });
      return { anterior };
    },
    onError: (e, _m, ctx) => {
      if (ctx?.anterior) qc.setQueryData(chavePerfil, ctx.anterior);
      mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível salvar as configurações.") });
    },
  });
}
