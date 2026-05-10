import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  serverExternalPackages: ['jspdf', 'html2canvas'],
};

export default nextConfig;
