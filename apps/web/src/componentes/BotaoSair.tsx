"use client";

import Button from "@mui/material/Button";
import { IconePixel } from "@savepoint/ui";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/client";

export function BotaoSair() {
  const router = useRouter();
  const [saindo, setSaindo] = useState(false);
  return (
    <Button
      onClick={async () => {
        setSaindo(true);
        await supabaseNavegador().auth.signOut();
        router.replace("/entrar");
        router.refresh();
      }}
      disabled={saindo}
      startIcon={<IconePixel nome="sair" />}
      sx={{ border: 2, borderColor: "sp.borda", color: "text.primary", px: 4, minHeight: 44 }}
    >
      {saindo ? "Saindo…" : "Sair"}
    </Button>
  );
}
