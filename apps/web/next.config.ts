import type { NextConfig } from "next";

// Do not let "next dev" or "next build" write an AGENTS.md file into the app folder.
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
