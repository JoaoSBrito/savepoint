"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import Typography from "@mui/material/Typography";
import { formatarData, type Backup } from "@savepoint/core";
import { BotaoPixel, cantos, ControleSegmentado, sombraDura } from "@savepoint/ui";
import { useState } from "react";

export interface ResumoImportacao {
  jogos: number;
  sessoes: number;
  novos: number;
  repetidos: number;
  exportadoEm: string;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Mostra o que tem no arquivo e deixa escolher entre mesclar e substituir. */
export function DialogoImportar({
  pendente,
  importando,
  onFechar,
  onConfirmar,
}: {
  pendente: { backup: Backup; resumo: ResumoImportacao; nomeArquivo: string } | null;
  importando: boolean;
  onFechar: () => void;
  onConfirmar: (substituir: boolean) => void;
}) {
  const [modo, setModo] = useState<"mesclar" | "substituir">("mesclar");
  const r = pendente?.resumo;
  return (
    <Dialog
      open={Boolean(pendente)}
      onClose={importando ? undefined : onFechar}
      aria-labelledby="importar-titulo"
      slotProps={{
        paper: { sx: (t) => ({ bgcolor: "transparent", boxShadow: "none", borderRadius: 0, filter: sombraDura(6, t.vars!.palette.sp.sombra), m: 3, maxWidth: 520, width: "100%" }) },
        backdrop: { sx: { bgcolor: "sp.veu" } },
      }}
    >
      {pendente && r && (
        <Box sx={{ bgcolor: "sp.superficie", clipPath: cantos(8), p: 7, display: "flex", flexDirection: "column", gap: 4 }}>
          <Typography id="importar-titulo" variant="h2" sx={{ fontSize: 24 }}>
            Importar backup
          </Typography>
          <Typography sx={{ color: "text.secondary", lineHeight: 1.5 }}>
            {pendente.nomeArquivo}, exportado em {formatarData(r.exportadoEm.slice(0, 10))}: {plural(r.jogos, "jogo", "jogos")} e {plural(r.sessoes, "sessão", "sessões")}.
          </Typography>
          <ControleSegmentado
            rotulo="Como importar"
            valor={modo}
            onChange={setModo}
            opcoes={[
              { valor: "mesclar", rotulo: "Mesclar" },
              { valor: "substituir", rotulo: "Substituir" },
            ]}
          />
          {modo === "mesclar" ? (
            <Typography role="status" sx={{ lineHeight: 1.5 }}>
              Entram só os jogos que ainda não estão na toca: <strong>{plural(r.novos, "novo", "novos")}</strong>
              {r.repetidos ? `, ${plural(r.repetidos, "repetido fica", "repetidos ficam")} como está` : ""}.
            </Typography>
          ) : (
            <Typography role="alert" sx={{ lineHeight: 1.5, color: "sp.erro", fontWeight: 600 }}>
              A biblioteca atual será apagada e trocada pelos {plural(r.jogos, "jogo", "jogos")} do arquivo, com tema, meta e plataformas dele. Não dá para desfazer.
            </Typography>
          )}
          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 3, mt: 2, flexWrap: "wrap" }}>
            <Button onClick={onFechar} disabled={importando} sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 44 }}>
              Cancelar
            </Button>
            <BotaoPixel variante={modo === "substituir" ? "perigo" : "primario"} onClick={() => onConfirmar(modo === "substituir")} disabled={importando || (modo === "mesclar" && r.novos === 0)}>
              {importando ? "Importando…" : modo === "substituir" ? "Apagar e importar" : "Importar"}
            </BotaoPixel>
          </Box>
        </Box>
      )}
    </Dialog>
  );
}
