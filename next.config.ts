import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Dépôt des justificatifs (4 Mo au plus par fichier, limite de Vercel : 4,5 Mo).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
};

export default nextConfig;
