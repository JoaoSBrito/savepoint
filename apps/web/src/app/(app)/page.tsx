import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TelaEmBreve } from "@/componentes/TelaEmBreve";
import { precisaDeBoasVindas } from "@/lib/boasVindas";

export const metadata: Metadata = { title: "Início" };

export default async function Pagina() {
  if (await precisaDeBoasVindas()) redirect("/primeiros-passos");
  return <TelaEmBreve titulo="Início" etapa={4} />;
}
