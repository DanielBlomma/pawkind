import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    // A unit test has no app router, so useRouter is a mock (a test can still mock next/navigation itself). jsdom has
    // no Web Locks, so the demo store gets one lock queue.
    setupFiles: ["tests/helpers/router.ts", "tests/helpers/locks.ts"],
    // next-intl imports "next/navigation" without ".js". Node cannot resolve that, so Vite must transform next-intl.
    server: { deps: { inline: ["next-intl"] } },
  },
});
