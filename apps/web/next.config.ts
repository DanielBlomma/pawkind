import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Do not let "next dev" or "next build" write an AGENTS.md file into the app folder.
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The design system is TypeScript source without a build step.
  transpilePackages: ["@pawkind/design-system"],
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);
