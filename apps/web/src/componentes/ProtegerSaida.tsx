"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { BotaoPixel, cantos, sombraDura } from "@savepoint/ui";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Link interno que leva para outra página (ignora abrir em nova aba, downloads e âncoras da própria página). */
export function destinoDoClique(e: MouseEvent): string | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return null;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return url.pathname + url.search + url.hash;
}

/**
 * Com alterações não salvas, pergunta antes de sair da página:
 * pelos links do app (diálogo próprio) e ao fechar ou recarregar a aba (aviso do navegador).
 */
export function ProtegerSaida({ ativo }: { ativo: boolean }) {
  const router = useRouter();
  const [destino, setDestino] = useState<string | null>(null);

  useEffect(() => {
    if (!ativo) return;
    const antesDeFechar = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const clique = (e: MouseEvent) => {
      const d = destinoDoClique(e);
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      setDestino(d);
    };
    window.addEventListener("beforeunload", antesDeFechar);
    window.addEventListener("click", clique, true);
    return () => {
      window.removeEventListener("beforeunload", antesDeFechar);
      window.removeEventListener("click", clique, true);
    };
  }, [ativo]);

  const fechar = () => setDestino(null);

  return (
    <Dialog
      open={destino !== null}
      onClose={fechar}
      aria-labelledby="sair-titulo"
      slotProps={{
        paper: { sx: (t) => ({ bgcolor: "transparent", boxShadow: "none", borderRadius: 0, filter: sombraDura(4, t.vars!.palette.sp.sombra), m: 4, maxWidth: 420, width: "100%" }) },
        backdrop: { sx: { bgcolor: "sp.veu" } },
      }}
    >
      <Box sx={{ bgcolor: "sp.superficie", clipPath: cantos(8), p: 6, display: "flex", flexDirection: "column", gap: 3 }}>
        <Typography id="sair-titulo" variant="h2" sx={{ fontSize: 22 }}>
          Sair sem salvar?
        </Typography>
        <Typography sx={{ color: "text.secondary", lineHeight: 1.5 }}>As mudanças que você fez nesse jogo ainda não foram salvas e vão se perder.</Typography>
        <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2.5, mt: 2, flexWrap: "wrap" }}>
          <Button
            onClick={() => {
              const d = destino;
              fechar();
              if (d) router.push(d);
            }}
            sx={{ border: 2, borderColor: "sp.borda", color: "sp.erro", px: 4, minHeight: 44 }}
          >
            Sair sem salvar
          </Button>
          <BotaoPixel onClick={fechar}>Continuar editando</BotaoPixel>
        </Box>
      </Box>
    </Dialog>
  );
}
