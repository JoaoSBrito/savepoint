"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { termoDeBuscaSchema, type PedidoAdicionar } from "@savepoint/core";
import { useEffect, useState } from "react";
import { adicionarJogo, buscarCatalogo } from "@/services/catalogo";
import { listarMinhasPlataformas, salvarMinhasPlataformas } from "@/services/plataformas";
import { chaves } from "./useJogos";

/** Devolve o valor só depois que ele para de mudar por `ms`. */
export function useValorAtrasado<T>(valor: T, ms: number): T {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setAtrasado(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return atrasado;
}

export const ESPERA_DA_BUSCA_MS = 350;

/** Busca no catálogo enquanto a pessoa digita (espera ela parar e precisa de 2 letras). */
export function useBuscaCatalogo(texto: string) {
  const termo = useValorAtrasado(texto.trim(), ESPERA_DA_BUSCA_MS);
  const valido = termoDeBuscaSchema.safeParse(termo).success;
  const consulta = useQuery({
    queryKey: ["catalogo", termo.toLowerCase()],
    queryFn: ({ signal }) => buscarCatalogo(termo, signal),
    enabled: valido,
    staleTime: 5 * 60_000,
    retry: false,
  });
  return { ...consulta, termo, valido, digitando: texto.trim() !== termo };
}

export function useAdicionarJogo() {
  const qc = useQueryClient();
  return useMutation<string, Error, PedidoAdicionar>({
    mutationFn: adicionarJogo,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chaves.jogos });
      void qc.invalidateQueries({ queryKey: ["catalogo"] });
    },
  });
}

export const chaveMinhasPlataformas = ["minhas-plataformas"] as const;

export function useMinhasPlataformas() {
  return useQuery({ queryKey: chaveMinhasPlataformas, queryFn: listarMinhasPlataformas });
}

export function useSalvarMinhasPlataformas() {
  const qc = useQueryClient();
  return useMutation<void, Error, string[]>({
    mutationFn: salvarMinhasPlataformas,
    onSuccess: (_r, ids) => qc.setQueryData(chaveMinhasPlataformas, ids),
  });
}
