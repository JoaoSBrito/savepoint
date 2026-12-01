"use client";

import { resultadoBuscaSchema, type PedidoAdicionar, type ResultadoBusca } from "@savepoint/core";
import { z } from "zod";
import { ErroDeDados } from "@/lib/erros";

async function lerErro(resposta: Response, padrao: string): Promise<ErroDeDados> {
  const corpo = (await resposta.json().catch(() => null)) as { codigo?: string; mensagem?: string } | null;
  return new ErroDeDados(corpo?.mensagem ?? padrao, resposta.status, corpo?.codigo);
}

/** Busca jogos no IGDB (pelo servidor do app). */
export async function buscarCatalogo(termo: string, signal?: AbortSignal): Promise<ResultadoBusca[]> {
  let resposta: Response;
  try {
    resposta = await fetch(`/api/catalogo/busca?q=${encodeURIComponent(termo)}`, { signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ErroDeDados("Sem conexão com a internet. Confira e tente de novo.", e, "sem_rede");
  }
  if (!resposta.ok) throw await lerErro(resposta, "A busca não funcionou agora. Tente de novo.");
  const corpo = (await resposta.json()) as { resultados: unknown };
  return z.array(resultadoBuscaSchema).parse(corpo.resultados);
}

/** Adiciona o jogo e devolve o id dele na toca. */
export async function adicionarJogo(pedido: PedidoAdicionar): Promise<string> {
  let resposta: Response;
  try {
    resposta = await fetch("/api/jogos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pedido) });
  } catch (e) {
    throw new ErroDeDados("Sem conexão com a internet. Confira e tente de novo.", e, "sem_rede");
  }
  if (!resposta.ok) throw await lerErro(resposta, "Não foi possível adicionar o jogo.");
  return ((await resposta.json()) as { id: string }).id;
}
