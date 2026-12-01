"use client";

import { z } from "zod";
import { erroDeDados } from "@/lib/erros";
import { supabaseNavegador } from "@/lib/supabase/client";

/** Ids das plataformas que a pessoa tem (“Plataformas que eu tenho”). */
export async function listarMinhasPlataformas(): Promise<string[]> {
  const { data, error } = await supabaseNavegador().from("usuario_plataformas").select("plataforma_id");
  if (error) throw erroDeDados(error, "Não foi possível carregar as suas plataformas.");
  return z.array(z.object({ plataforma_id: z.string() })).parse(data).map((l) => l.plataforma_id);
}

/** Substitui a lista de plataformas da pessoa. */
export async function salvarMinhasPlataformas(ids: readonly string[]): Promise<void> {
  const cliente = supabaseNavegador();
  const atuais = await listarMinhasPlataformas();
  const sair = atuais.filter((id) => !ids.includes(id));
  const entrar = ids.filter((id) => !atuais.includes(id));
  if (sair.length) {
    const { error } = await cliente.from("usuario_plataformas").delete().in("plataforma_id", sair);
    if (error) throw erroDeDados(error, "Não foi possível salvar as suas plataformas.");
  }
  if (entrar.length) {
    const { error } = await cliente.from("usuario_plataformas").insert(entrar.map((plataforma_id) => ({ plataforma_id })));
    if (error) throw erroDeDados(error, "Não foi possível salvar as suas plataformas.");
  }
}
