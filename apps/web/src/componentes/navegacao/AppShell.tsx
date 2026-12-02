"use client";

import Box from "@mui/material/Box";
import { BotaoPixel, cantos, IconePixel, layout, LogoSavePoint } from "@savepoint/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AvisoGlobal } from "../AvisoGlobal";
import { SincronizarTema } from "../SincronizarTema";
import { HREF_ADICIONAR, ITENS_NAVEGACAO, itemAtivo } from "./itens";

function MenuLateral({ caminho }: { caminho: string }) {
  return (
    <Box
      component="nav"
      aria-label="Principal"
      sx={{
        display: { xs: "none", md: "flex" },
        flexDirection: "column",
        gap: 6,
        width: layout.larguraMenuLateral,
        flexShrink: 0,
        position: "sticky",
        top: 0,
        height: "100dvh",
        boxSizing: "border-box",
        px: 5,
        py: 7,
        bgcolor: "sp.superficie",
        borderRight: 2,
        borderColor: "sp.borda",
      }}
    >
      <Box component={Link} href="/" aria-label="Save Point, ir para o Início" sx={{ px: 1, textDecoration: "none" }}>
        <LogoSavePoint comNome />
      </Box>
      <BotaoPixel href={HREF_ADICIONAR} LinkComponent={Link} larguraTotal>
        + Novo jogo
      </BotaoPixel>
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 1 }}>
        {ITENS_NAVEGACAO.map((item) => {
          const ativo = itemAtivo(caminho, item.href);
          return (
            <li key={item.href}>
              <Box
                component={Link}
                href={item.href}
                aria-current={ativo ? "page" : undefined}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  minHeight: 44,
                  px: 3,
                  color: "text.primary",
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: 15,
                  bgcolor: ativo ? "sp.destaque" : "transparent",
                  "&:hover": { bgcolor: ativo ? "sp.destaque" : "sp.superficie2" },
                  "&:focus-visible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 },
                }}
              >
                <IconePixel nome={item.icone} />
                {item.rotulo}
              </Box>
            </li>
          );
        })}
      </Box>
    </Box>
  );
}

function BarraInferior({ caminho }: { caminho: string }) {
  const [inicio, biblioteca, estatisticas, ajustes] = ITENS_NAVEGACAO;
  const aba = (item: (typeof ITENS_NAVEGACAO)[number] | undefined) => {
    if (!item) return null;
    const ativo = itemAtivo(caminho, item.href);
    return (
      <Box
        component={Link}
        href={item.href}
        aria-current={ativo ? "page" : undefined}
        sx={{
          flex: 1,
          minHeight: 56,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 1,
          textDecoration: "none",
          fontSize: 11,
          fontWeight: 700,
          color: ativo ? "sp.secundaria" : "text.secondary",
        }}
      >
        <IconePixel nome={item.icone} tamanho={20} />
        {item.rotuloCurto}
      </Box>
    );
  };
  return (
    <Box
      component="nav"
      aria-label="Principal"
      sx={{
        display: { xs: "flex", md: "none" },
        alignItems: "center",
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10,
        minHeight: layout.alturaBarraInferior,
        px: 2,
        pb: "env(safe-area-inset-bottom, 0px)",
        boxSizing: "border-box",
        bgcolor: "sp.superficie",
        borderTop: 2,
        borderColor: "sp.borda",
      }}
    >
      {aba(inicio)}
      {aba(biblioteca)}
      <Box
        component={Link}
        href={HREF_ADICIONAR}
        aria-label="Adicionar jogo"
        sx={{
          width: 56,
          height: 48,
          mx: 1.5,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          clipPath: cantos(4),
          bgcolor: "sp.primaria",
          color: "sp.sobrePrimaria",
        }}
      >
        <IconePixel nome="adicionar" tamanho={20} />
      </Box>
      {aba(estatisticas)}
      {aba(ajustes)}
    </Box>
  );
}

/** Moldura do app logado: menu lateral no desktop, barra inferior no celular. */
export function AppShell({ children }: { children: ReactNode }) {
  const caminho = usePathname() ?? "/";
  return (
    <Box sx={{ display: "flex", minHeight: "100dvh", bgcolor: "background.default", color: "text.primary" }}>
      <MenuLateral caminho={caminho} />
      <BarraInferior caminho={caminho} />
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          px: { xs: 4, sm: 6, md: 12 },
          pt: { xs: 7, md: 10 },
          pb: { xs: `calc(${layout.alturaBarraInferior + 24}px + env(safe-area-inset-bottom, 0px))`, md: 16 },
        }}
      >
        {children}
      </Box>
      <AvisoGlobal />
      <SincronizarTema />
    </Box>
  );
}
