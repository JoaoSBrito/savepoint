import type { Metadata } from "next";
import { BotaoSair } from "@/componentes/BotaoSair";
import { TelaEmBreve } from "@/componentes/TelaEmBreve";

export const metadata: Metadata = { title: "Configurações" };

export default function Pagina() {
  return (
    <TelaEmBreve titulo="Configurações" etapa={6}>
      <BotaoSair />
    </TelaEmBreve>
  );
}
