import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "mammoth", "unpdf"],
  outputFileTracingIncludes: {
    "/api/**/*": ["./prisma/init.sql"],
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
