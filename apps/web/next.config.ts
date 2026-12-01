import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@savepoint/core", "@savepoint/ui"],
  images: {
    // Capas vêm do IGDB.
    remotePatterns: [{ protocol: "https", hostname: "images.igdb.com", pathname: "/igdb/image/upload/**" }],
  },
};

export default config;
