import type { Metadata } from "next";
import { usuarioAtual } from "@/lib/supabase/server";
import { TelaAjustes } from "@/telas/ajustes/TelaAjustes";

export const metadata: Metadata = { title: "Configurações" };

export default async function Pagina() {
  const usuario = await usuarioAtual();
  return <TelaAjustes email={usuario?.email ?? null} />;
}
