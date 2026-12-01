import type { Metadata } from "next";
import { TelaEmBreve } from "@/componentes/TelaEmBreve";

export const metadata: Metadata = { title: "Biblioteca" };

export default function Pagina() {
  return <TelaEmBreve titulo="Biblioteca" etapa={2} />;
}
