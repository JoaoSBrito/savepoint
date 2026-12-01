"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { entrarSchema, type DadosEntrar } from "@savepoint/core";
import { BotaoPixel, LogoSavePoint, Painel } from "@savepoint/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { supabaseNavegador } from "@/lib/supabase/client";

/** Só aceita caminhos internos (evita redirecionar para outro site). */
export function destinoSeguro(voltar: string | undefined): string {
  return voltar && voltar.startsWith("/") && !voltar.startsWith("//") ? voltar : "/";
}

export function TelaEntrar({ voltar }: { voltar?: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<DadosEntrar>({
    resolver: zodResolver(entrarSchema),
    defaultValues: { email: "", senha: "" },
  });

  const entrar = handleSubmit(async ({ email, senha }) => {
    setErro(null);
    const { error } = await supabaseNavegador().auth.signInWithPassword({ email, password: senha });
    if (error) {
      setErro(error.status === 400 ? "E-mail ou senha não conferem." : "Não foi possível entrar agora. Tente de novo em instantes.");
      return;
    }
    router.replace(destinoSeguro(voltar));
    router.refresh();
  });

  return (
    <Box component="main" sx={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", px: 6, py: 12, bgcolor: "background.default" }}>
      <Box sx={{ width: "100%", maxWidth: 420 }}>
        <Painel canto={8} sx={{ p: { xs: 6, sm: 8 }, display: "flex", flexDirection: "column", gap: 6 }}>
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, textAlign: "center" }}>
            <LogoSavePoint tamanho={72} />
            <Typography variant="h1" sx={{ fontSize: 28 }}>
              Entrar na toca
            </Typography>
            <Typography sx={{ color: "text.secondary" }}>A fogueira está acesa esperando você.</Typography>
          </Box>
          <Box component="form" noValidate onSubmit={entrar} sx={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <TextField
              label="E-mail"
              type="email"
              autoComplete="email"
              {...register("email")}
              error={Boolean(formState.errors.email)}
              helperText={formState.errors.email?.message}
              fullWidth
            />
            <TextField
              label="Senha"
              type="password"
              autoComplete="current-password"
              {...register("senha")}
              error={Boolean(formState.errors.senha)}
              helperText={formState.errors.senha?.message}
              fullWidth
            />
            {erro && (
              <Typography role="alert" sx={{ color: "sp.erro", fontWeight: 700, fontSize: 14 }}>
                {erro}
              </Typography>
            )}
            <BotaoPixel type="submit" tamanho="grande" larguraTotal disabled={formState.isSubmitting}>
              {formState.isSubmitting ? "Entrando…" : "Entrar"}
            </BotaoPixel>
          </Box>
        </Painel>
      </Box>
    </Box>
  );
}
