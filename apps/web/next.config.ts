import type { NextConfig } from "next";

// Do not let "next dev" or "next build" write an AGENTS.md file into the app folder.
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The design system is TypeScript source without a build step.
  transpilePackages: ["@pawkind/design-system"],
};

export default nextConfig;
