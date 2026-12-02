import type { NextConfig } from "next";

/** Cabeçalhos de segurança para todas as páginas. */
const CABECALHOS = [
  // Não deixa o app ser aberto dentro de outro site (evita cliques enganosos).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const config: NextConfig = {
  transpilePackages: ["@savepoint/core", "@savepoint/ui"],
  poweredByHeader: false,
  images: {
    // Capas vêm do IGDB.
    remotePatterns: [{ protocol: "https", hostname: "images.igdb.com", pathname: "/igdb/image/upload/**" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: CABECALHOS }];
  },
};

export default config;
