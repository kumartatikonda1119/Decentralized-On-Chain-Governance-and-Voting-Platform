import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    // Allow build to succeed even if there are type errors
    ignoreBuildErrors: true,
  },
  eslint: {
    // Allow build to succeed even if there are ESLint errors
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
