import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    // next-intl imports "next/navigation" without ".js". Node cannot resolve that, so Vite must transform next-intl.
    server: { deps: { inline: ["next-intl"] } },
  },
});
