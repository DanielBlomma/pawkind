import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

import { photoUrl } from "../new-campaign/helpers";

// next-intl reads the address of the page, as the app router gives it.
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => location.pathname,
}));
vi.mock("../../lib/photoDataUrl", () => ({ photoDataUrl: vi.fn(async () => photoUrl) }));
vi.mock("../../lib/photoHash", () => ({ photoSha256: async () => "hash" }));

/** Each test starts with empty storages that have space. The page closes after each test, before jsdom does. */
export function resetUnsavedTests() {
  beforeEach(() => (localStorage.clear(), sessionStorage.clear()));
  afterEach(() => (cleanup(), vi.restoreAllMocks()));
}
