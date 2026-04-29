import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright', 'pdf-parse', 'pdfjs-dist'],
};

export default nextConfig;
