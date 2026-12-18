import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// The router of next-intl uses the router of Next.js, which a unit test does not have.
// Each test file mocks next/navigation with mockNavigation.
export const router = { push: vi.fn(), replace: vi.fn(), search: "" };
const navigation = { useRouter: () => router, useSearchParams: () => new URLSearchParams(router.search) };

/** The factory of the mock: next/navigation with the hooks of the mock router. */
export async function mockNavigation(importOriginal: <T>() => Promise<T>) {
  return { ...(await importOriginal<typeof import("next/navigation")>()), ...navigation };
}

/** The same setup for each test file with the router: a clean router, storage and URL before each test. */
export function resetEachTest() {
  beforeEach(() => {
    router.push.mockClear();
    router.replace.mockClear();
    router.search = "";
    sessionStorage.clear();
    window.history.replaceState(null, "", "/en/sponsors");
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });
}
