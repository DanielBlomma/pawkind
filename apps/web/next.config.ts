import path from "node:path";

import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { notFoundRewrites } from "./lib/notFoundRewrites";

// Do not let "next dev" or "next build" write an AGENTS.md file into the app folder.
const nextConfig: NextConfig = {
  agentRules: false,
  // A self-contained server (.next/standalone) for the container image (apps/web/Dockerfile).
  // The root is the repo, because the app uses the workspace package @pawkind/design-system.
  output: "standalone",
  outputFileTracingRoot: path.join(import.meta.dirname, "../.."),
  experimental: { agentUpgrade: false },
  // The design system is TypeScript source without a build step.
  transpilePackages: ["@pawkind/design-system"],
  // The 404 page for an unknown campaign and an unknown first segment (lib/notFoundRewrites.ts).
  async rewrites() {
    return notFoundRewrites;
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);
