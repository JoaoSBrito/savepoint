"use client";

import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { useColorScheme } from "@mui/material/styles";
import { useQueryClient } from "@tanstack/react-query";
import { chaveDoJogo, formatarData, hojeEmSaoPaulo, lerBackup, nomeDoArquivo, paraCsv, resumirBackup, type Backup, type Tema } from "@savepoint/core";
import { BotaoPixel, ChipFiltro, ContadorNumerico, fontes, Painel } from "@savepoint/ui";
import { useRef, useState, type ReactNode } from "react";
import { BotaoSair } from "@/componentes/BotaoSair";
import { MODO_DO_TEMA } from "@/componentes/SincronizarTema";
import { useMinhasPlataformas, useSalvarMinhasPlataformas } from "@/hooks/useCatalogo";
import { useJogos, usePlataformas } from "@/hooks/useJogos";
import { useAtualizarPerfil, usePerfil } from "@/hooks/usePerfil";
import { mensagemDoErro } from "@/lib/erros";
import { baixarArquivo, importarBackup, montarBackupDaConta } from "@/services/backup";
import { useAvisos } from "@/stores/avisos";
import { DialogoImportar, type ResumoImportacao } from "./DialogoImportar";

const DIAS_PARA_LEMBRAR_BACKUP = 30;

const TEMAS: { tema: Tema; nome: string; dica: string; cores: [string, string] }[] = [
  { tema: "claro", nome: "Claro", dica: "Tarde na toca", cores: ["#FBF3E6", "#F2A93B"] },
  { tema: "escuro", nome: "Escuro", dica: "Noite na fogueira", cores: ["#1E1726", "#F5B54A"] },
  { tema: "auto", nome: "Automático", dica: "Segue o sistema", cores: ["#FBF3E6", "#1E1726"] },
];

function Secao({ titulo, id, descricao, children }: { titulo: string; id: string; descricao?: string; children: ReactNode }) {
  return (
    <Painel component="section" aria-labelledby={id} sx={{ p: { xs: 5, md: 6 }, display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <Typography id={id} variant="h2" sx={{ fontSize: 22 }}>
          {titulo}
        </Typography>
        {descricao && <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{descricao}</Typography>}
      </Box>
      {children}
    </Painel>
  );
}

export function TelaAjustes({ email }: { email: string | null }) {
  const qc = useQueryClient();
  const hoje = hojeEmSaoPaulo();
  const mostrar = useAvisos((s) => s.mostrar);
  const { setMode } = useColorScheme();
  const perfil = usePerfil();
  const atualizarPerfil = useAtualizarPerfil();
  const plataformas = usePlataformas();
  const minhas = useMinhasPlataformas();
  const salvarPlataformas = useSalvarMinhasPlataformas();
  const jogos = useJogos();
  const arquivo = useRef<HTMLInputElement>(null);
  const [exportando, setExportando] = useState<"json" | "csv" | null>(null);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [pendente, setPendente] = useState<{ backup: Backup; resumo: ResumoImportacao; nomeArquivo: string } | null>(null);
  const [importando, setImportando] = useState(false);

  const tema = perfil.data?.tema ?? "auto";
  const meta = perfil.data?.meta_anual ?? null;
  const marcadas = minhas.data ?? [];
  const ultimoBackup = perfil.data?.ultimo_backup_em ?? null;
  const backupAntigo = !ultimoBackup || Date.parse(hoje) - Date.parse(ultimoBackup.slice(0, 10)) > DIAS_PARA_LEMBRAR_BACKUP * 86_400_000;

  const escolherTema = (t: Tema) => {
    setMode(MODO_DO_TEMA[t]);
    atualizarPerfil.mutate({ tema: t });
  };

  const alternarPlataforma = (id: string) =>
    salvarPlataformas.mutate(marcadas.includes(id) ? marcadas.filter((p) => p !== id) : [...marcadas, id], {
      onError: (e) => mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível salvar as suas plataformas.") }),
    });

  const exportar = async (tipo: "json" | "csv") => {
    setExportando(tipo);
    try {
      if (tipo === "json") {
        const backup = await montarBackupDaConta();
        baixarArquivo(nomeDoArquivo(hoje, "json"), JSON.stringify(backup, null, 2), "application/json");
        atualizarPerfil.mutate({ ultimo_backup_em: new Date().toISOString() });
        mostrar({ tipo: "sucesso", mensagem: `Backup salvo: ${backup.jogos.length} jogos. Guarde o arquivo num lugar seguro.` });
      } else {
        const lista = jogos.data ?? [];
        const csv = paraCsv(
          lista.map((j) => ({ titulo: j.titulo, plataforma: j.plataformaNome, status: j.status, prioridade: j.prioridade, nota: j.nota, minutosJogados: j.minutosJogados, iniciadoEm: j.iniciadoEm, concluidoEm: j.concluidoEm, generos: j.generos, anotacoes: j.anotacoes })),
        );
        baixarArquivo(nomeDoArquivo(hoje, "csv"), csv, "text/csv;charset=utf-8");
        mostrar({ tipo: "sucesso", mensagem: "Planilha salva. Ela abre no Excel, Numbers ou Google Planilhas." });
      }
    } catch (e) {
      mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível exportar agora.") });
    } finally {
      setExportando(null);
    }
  };

  const lerArquivo = async (f: File | undefined) => {
    setErroArquivo(null);
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return setErroArquivo("Esse arquivo é grande demais para ser um backup do Save Point.");
    const r = lerBackup(await f.text());
    if (!r.ok) return setErroArquivo(r.erro);
    const existentes = new Set((jogos.data ?? []).map((j) => chaveDoJogo(j.idExterno, j.plataformaId)));
    setPendente({ backup: r.backup, resumo: resumirBackup(r.backup, existentes), nomeArquivo: f.name });
  };

  const confirmarImportacao = async (substituir: boolean) => {
    if (!pendente) return;
    setImportando(true);
    try {
      const r = await importarBackup(pendente.backup, substituir);
      await qc.invalidateQueries();
      setPendente(null);
      mostrar({ tipo: "sucesso", mensagem: `${r.importados} ${r.importados === 1 ? "jogo importado" : "jogos importados"}${r.ignorados ? `, ${r.ignorados} ${r.ignorados === 1 ? "ignorado" : "ignorados"}` : ""}.` });
    } catch (e) {
      mostrar({ tipo: "erro", mensagem: mensagemDoErro(e, "Não foi possível importar o backup.") });
    } finally {
      setImportando(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 960, mx: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
      <Typography variant="h1">Configurações</Typography>

      <Secao titulo="Aparência" id="secao-aparencia">
        <Box role="radiogroup" aria-labelledby="secao-aparencia" sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 3.5 }}>
          {TEMAS.map((t) => {
            const marcado = t.tema === tema;
            return (
              <ButtonBase
                key={t.tema}
                role="radio"
                aria-checked={marcado}
                onClick={() => escolherTema(t.tema)}
                sx={{ flexDirection: "column", alignItems: "stretch", gap: 2.5, p: 3, border: 2, borderColor: marcado ? "sp.primaria" : "sp.borda", bgcolor: "background.default", textAlign: "left", "&.Mui-focusVisible": { outline: 3, outlineColor: "text.primary", outlineOffset: -3 } }}
              >
                <Box aria-hidden sx={{ display: "flex", height: 64, border: 1, borderColor: "sp.borda" }}>
                  <Box sx={{ flex: 1, bgcolor: t.cores[0] }} />
                  <Box sx={{ flex: 1, bgcolor: t.cores[1] }} />
                </Box>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{t.nome}</strong>
                  <Box aria-hidden sx={{ width: 16, height: 16, border: 2, borderColor: "text.primary", bgcolor: marcado ? "sp.primaria" : "transparent" }} />
                </Box>
                <Typography component="span" sx={{ fontSize: 13, color: "text.secondary" }}>{t.dica}</Typography>
              </ButtonBase>
            );
          })}
        </Box>
      </Secao>

      <Secao titulo="Plataformas que eu tenho" id="secao-plataformas" descricao="Elas aparecem primeiro ao adicionar um jogo.">
        {plataformas.isPending || minhas.isPending ? (
          <Skeleton sx={{ height: 44, bgcolor: "sp.superficie2" }} />
        ) : (
          <Box role="group" aria-labelledby="secao-plataformas" sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {(plataformas.data ?? []).map((p) => (
              <ChipFiltro key={p.id} rotulo={`${marcadas.includes(p.id) ? "✓" : "+"} ${p.nome}`} marcado={marcadas.includes(p.id)} onClick={() => alternarPlataforma(p.id)} />
            ))}
          </Box>
        )}
      </Secao>

      <Secao titulo="Meta de zerados no ano" id="secao-meta" descricao="Opcional. Aparece nas estatísticas, sem cobrança.">
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
          {meta === null ? (
            <BotaoPixel variante="secundario" onClick={() => atualizarPerfil.mutate({ meta_anual: 12 })}>
              Definir uma meta
            </BotaoPixel>
          ) : (
            <>
              <ContadorNumerico valor={meta} onChange={(v) => atualizarPerfil.mutate({ meta_anual: v })} passo={1} minimo={1} formatar={(v) => `${v} ${v === 1 ? "jogo" : "jogos"}`} rotuloMenos="Diminuir a meta" rotuloMais="Aumentar a meta" />
              <ButtonBase onClick={() => atualizarPerfil.mutate({ meta_anual: null })} sx={{ minHeight: 40, px: 2, fontWeight: 700, fontSize: 14, color: "text.secondary" }}>
                Ficar sem meta
              </ButtonBase>
            </>
          )}
        </Box>
      </Secao>

      <Secao titulo="Seus dados" id="secao-dados" descricao="Tudo fica salvo na sua conta. O backup é uma cópia de segurança extra, no seu computador.">
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
          <BotaoPixel onClick={() => void exportar("json")} disabled={exportando !== null}>
            {exportando === "json" ? "Preparando…" : "Exportar backup (.json)"}
          </BotaoPixel>
          <BotaoPixel variante="secundario" onClick={() => void exportar("csv")} disabled={exportando !== null || !jogos.data?.length}>
            {exportando === "csv" ? "Preparando…" : "Exportar planilha (.csv)"}
          </BotaoPixel>
        </Box>
        <Typography role="status" sx={{ fontSize: 13, color: backupAntigo ? "sp.alerta" : "text.secondary", fontWeight: backupAntigo ? 700 : 400 }}>
          {ultimoBackup ? `Último backup: ${formatarData(ultimoBackup.slice(0, 10))}.` : "Você ainda não fez nenhum backup."}
          {backupAntigo && " Que tal salvar uma cópia agora?"}
        </Typography>

        <Box
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void lerArquivo(e.dataTransfer.files[0]);
          }}
          sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, p: 6, border: 2, borderStyle: "dashed", borderColor: "sp.borda", textAlign: "center" }}
        >
          <strong>Importar backup</strong>
          <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
            Arraste o arquivo .json aqui, ou{" "}
            <ButtonBase onClick={() => arquivo.current?.click()} sx={{ verticalAlign: "baseline", color: "sp.secundaria", fontWeight: 700, fontSize: 14, textDecoration: "underline" }}>
              escolha no computador
            </ButtonBase>
            .
          </Typography>
          <Typography sx={{ fontSize: 12, color: "text.secondary" }}>Antes de importar, mostramos um resumo e você decide se mescla ou substitui.</Typography>
          <input ref={arquivo} type="file" accept="application/json,.json" hidden aria-label="Arquivo de backup" onChange={(e) => { void lerArquivo(e.target.files?.[0]); e.target.value = ""; }} />
          {erroArquivo && (
            <Typography role="alert" sx={{ color: "sp.erro", fontWeight: 700, fontSize: 14 }}>
              {erroArquivo}
            </Typography>
          )}
        </Box>
      </Secao>

      <Secao titulo="Conta" id="secao-conta">
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
          <Typography>{email ? <>Você entrou como <strong>{email}</strong>.</> : "Você está na sua conta."}</Typography>
          <BotaoSair />
        </Box>
      </Secao>

      <Box sx={{ textAlign: "center", fontSize: 12, color: "text.secondary", display: "flex", flexDirection: "column", gap: 1, pb: 4 }}>
        <Box component="span" sx={{ fontFamily: fontes.pixel }}>Save Point · versão 1.0</Box>
        <span>
          Capas e dados dos jogos:{" "}
          <Box component="a" href="https://www.igdb.com" target="_blank" rel="noopener noreferrer" sx={{ color: "inherit" }}>
            IGDB.com
          </Box>
        </span>
      </Box>

      <DialogoImportar key={pendente?.nomeArquivo ?? "nenhum"} pendente={pendente} importando={importando} onFechar={() => setPendente(null)} onConfirmar={(s) => void confirmarImportacao(s)} />
    </Box>
  );
}
