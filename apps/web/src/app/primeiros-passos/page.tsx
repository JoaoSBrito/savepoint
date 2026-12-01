import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { usuarioAtual } from "@/lib/supabase/server";
import { TelaPrimeirosPassos } from "@/telas/primeiros-passos/TelaPrimeirosPassos";
import { AvisoGlobal } from "@/componentes/AvisoGlobal";

export const metadata: Metadata = { title: "Boas-vindas" };

export default async function Pagina() {
  if (!(await usuarioAtual())) redirect("/entrar");
  return (
    <>
      <TelaPrimeirosPassos />
      <AvisoGlobal />
    </>
  );
}
