import InitColorSchemeScript from "@mui/material/InitColorSchemeScript";
import type { Metadata, Viewport } from "next";
import { Nunito, Pixelify_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { Provedores } from "./provedores";

const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--fonte-pixel", display: "swap" });
const texto = Nunito({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--fonte-texto", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Save Point", template: "%s · Save Point" },
  description: "Seu backlog de games, no seu ritmo.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBF3E6" },
    { media: "(prefers-color-scheme: dark)", color: "#1E1726" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${pixel.variable} ${texto.variable}`} suppressHydrationWarning>
      <body>
        <InitColorSchemeScript attribute="data" defaultMode="system" />
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
