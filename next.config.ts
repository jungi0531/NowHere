import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  agentRules: false,
  devIndicators: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
