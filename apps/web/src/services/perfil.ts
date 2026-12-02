"use client";

import { perfilSchema, type PerfilLinha, type Tema } from "@savepoint/core";
import { erroDeDados } from "@/lib/erros";
import { supabaseNavegador } from "@/lib/supabase/client";

export async function obterPerfil(): Promise<PerfilLinha> {
  const { data, error } = await supabaseNavegador().from("perfis").select("id, tema, meta_anual, ultimo_backup_em").single();
  if (error) throw erroDeDados(error, "Não foi possível carregar o seu perfil.");
  return perfilSchema.parse(data);
}

export interface MudancasPerfil {
  tema?: Tema;
  meta_anual?: number | null;
  ultimo_backup_em?: string;
}

export async function atualizarPerfil(id: string, mudancas: MudancasPerfil): Promise<void> {
  const { error } = await supabaseNavegador().from("perfis").update(mudancas).eq("id", id);
  if (error) throw erroDeDados(error, "Não foi possível salvar as configurações.");
}
