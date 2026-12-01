"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { BotaoPixel, cantos, ChipFiltro, fontes, LogoSavePoint, Painel } from "@savepoint/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMinhasPlataformas, useSalvarMinhasPlataformas } from "@/hooks/useCatalogo";
import { usePlataformas } from "@/hooks/useJogos";
import { mensagemDoErro } from "@/lib/erros";

const PASSOS = [
  { n: 1, texto: "Busque o jogo", cor: "destaque" },
  { n: 2, texto: "Escolha o status", cor: "jogando" },
  { n: 3, texto: "Salve o progresso", cor: "concluido" },
] as const;

/** Primeiro acesso: boas-vindas e as plataformas que a pessoa tem. */
export function TelaPrimeirosPassos() {
  const router = useRouter();
  const plataformas = usePlataformas();
  const minhas = useMinhasPlataformas();
  const salvar = useSalvarMinhasPlataformas();
  const [escolhidas, setEscolhidas] = useState<string[] | null>(null);
  const marcadas = escolhidas ?? minhas.data ?? [];

  const alternar = (id: string) => setEscolhidas(marcadas.includes(id) ? marcadas.filter((p) => p !== id) : [...marcadas, id]);
  const seguir = (destino: string) => {
    if (escolhidas === null) return router.push(destino);
    salvar.mutate(escolhidas, { onSuccess: () => router.push(destino) });
  };

  return (
    <Box component="main" sx={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", px: 4, py: 10, bgcolor: "background.default", color: "text.primary" }}>
      <Box sx={{ width: "100%", maxWidth: 860 }}>
        <Painel canto={8} sx={{ p: { xs: 6, sm: 10 }, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <Box sx={{ flex: "1 1 200px", display: "flex", justifyContent: "center" }}>
            <LogoSavePoint tamanho={200} apagada />
          </Box>
          <Box sx={{ flex: "999 1 340px", display: "flex", flexDirection: "column", gap: 4.5 }}>
            <Typography sx={{ fontFamily: fontes.pixel, fontWeight: 600, fontSize: 15, color: "sp.secundaria" }}>Primeiro acesso</Typography>
            <Typography variant="h1" sx={{ fontSize: { xs: 30, md: 40 }, lineHeight: 1.1 }}>
              Bem-vindo ao seu Save Point
            </Typography>
            <Typography sx={{ fontSize: 17, lineHeight: 1.55, color: "text.secondary" }}>
              Nenhum save por aqui ainda. Acenda a fogueira com o seu primeiro jogo: é só buscar pelo nome que a capa e os dados vêm sozinhos.
            </Typography>

            <Box component="fieldset" sx={{ m: 0, p: 0, border: 0, display: "flex", flexDirection: "column", gap: 2.5 }}>
              <Box component="legend" sx={{ p: 0, mb: 2.5, fontSize: 14, fontWeight: 700 }}>
                Onde você joga?{" "}
                <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>
                  (dá para mudar depois)
                </Box>
              </Box>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
                {(plataformas.data ?? []).map((p) => (
                  <ChipFiltro key={p.id} rotulo={`${marcadas.includes(p.id) ? "✓" : "+"} ${p.nome}`} marcado={marcadas.includes(p.id)} onClick={() => alternar(p.id)} />
                ))}
              </Box>
            </Box>

            {salvar.isError && (
              <Typography role="alert" sx={{ color: "sp.erro", fontWeight: 700 }}>
                {mensagemDoErro(salvar.error, "Não foi possível salvar as suas plataformas.")}
              </Typography>
            )}

            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", mt: 1.5 }}>
              <BotaoPixel tamanho="grande" onClick={() => seguir("/adicionar")} disabled={salvar.isPending}>
                + Adicionar meu primeiro jogo
              </BotaoPixel>
              <ButtonBase onClick={() => seguir("/ajustes")} sx={{ fontWeight: 700, fontSize: 15, color: "sp.secundaria", minHeight: 44, px: 1 }}>
                Tenho um backup para importar
              </ButtonBase>
            </Box>

            <Box component="ol" sx={{ listStyle: "none", m: 0, mt: 2, p: 0, pt: 4, borderTop: 2, borderColor: "sp.borda", borderTopStyle: "dashed", display: "flex", flexWrap: "wrap", gap: 4.5, fontSize: 14, color: "text.secondary" }}>
              {PASSOS.map((p) => (
                <Box component="li" key={p.n} sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box component="span" aria-hidden sx={{ width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", clipPath: cantos(3), bgcolor: (t) => (p.cor === "destaque" ? t.vars!.palette.sp.destaque : t.vars!.palette.sp.status[p.cor].fundo), color: "text.primary", fontFamily: fontes.pixel, fontWeight: 700 }}>
                    {p.n}
                  </Box>
                  {p.texto}
                </Box>
              ))}
            </Box>
            <ButtonBase onClick={() => seguir("/biblioteca")} sx={{ alignSelf: "flex-start", fontSize: 14, color: "text.secondary", textDecoration: "underline", minHeight: 36 }}>
              Pular por agora
            </ButtonBase>
          </Box>
        </Painel>
      </Box>
    </Box>
  );
}
