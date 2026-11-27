import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "mammoth", "unpdf"],
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
