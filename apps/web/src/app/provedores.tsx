"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { tema } from "@savepoint/ui/tema";
import { useState, type ReactNode } from "react";

export function Provedores({ children }: { children: ReactNode }) {
  const [cliente] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } } }),
  );
  return (
    <AppRouterCacheProvider options={{ key: "sp" }}>
      <ThemeProvider theme={tema} defaultMode="system">
        <CssBaseline enableColorScheme />
        <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
