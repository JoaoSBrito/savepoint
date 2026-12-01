import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { precisaDeBoasVindas } from "@/lib/boasVindas";
import { TelaInicio } from "@/telas/inicio/TelaInicio";

export const metadata: Metadata = { title: "Início" };

export default async function Pagina() {
  if (await precisaDeBoasVindas()) redirect("/primeiros-passos");
  return <TelaInicio />;
}
