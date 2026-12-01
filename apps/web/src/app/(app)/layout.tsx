import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@/componentes/navegacao/AppShell";
import { usuarioAtual } from "@/lib/supabase/server";

/** Área logada. O proxy já redireciona, mas o layout confere de novo no servidor. */
export default async function LayoutApp({ children }: { children: ReactNode }) {
  const usuario = await usuarioAtual();
  if (!usuario) redirect("/entrar");
  return <AppShell>{children}</AppShell>;
}
