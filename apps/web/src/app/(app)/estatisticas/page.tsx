import type { Metadata } from "next";
import { TelaEmBreve } from "@/componentes/TelaEmBreve";

export const metadata: Metadata = { title: "Estatísticas" };

export default function Pagina() {
  return <TelaEmBreve titulo="Estatísticas" etapa={6} />;
}
