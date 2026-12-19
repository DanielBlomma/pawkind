import path from "node:path";

import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { routing } from "./i18n/routing";
import { campaignNotFoundHeader } from "./lib/not-found";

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
  // A first segment that is not a locale and that the proxy does not redirect (for example /unknown.txt) goes to the
  // 404 page. Without this, the locale layout throws notFound() and the server HTML has no lang and no text.
  // afterFiles: files of the app come first.
  async rewrites() {
    return {
      afterFiles: [
        // An unknown campaign id (the proxy sets the header) goes to the 404 page, also for /donate and the other steps.
        {
          source: `/:locale(${routing.locales.join("|")})/campaigns/:path*`,
          has: [{ type: "header", key: campaignNotFoundHeader, value: "1" }],
          destination: "/_not-found",
        },
        {
          source: `/:locale((?!(?:${routing.locales.join("|")})(?:/|$))[^/]+)/:path*`,
          destination: "/_not-found",
        },
      ],
    };
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);
