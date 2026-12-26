import type { Metadata } from "next";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, vi } from "vitest";

// The server functions of next-intl and the router need Next.js, which a unit test does not have.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: async () => (key: string) => key }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ replace: vi.fn() }),
}));
type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string>> };
type ReviewPage = { default: (props: Props) => Promise<ReactElement>; generateMetadata: (props: Props) => Promise<Metadata> };

/** The page of the sponsor review. The import runs after the mocks. */
export const page = (await import("../../app/[locale]/sponsors/review/page")) as ReviewPage;

export const props = (campaigns: string, amount = "100", key = ""): Props => ({
  params: Promise.resolve({ locale: "en" }),
  searchParams: Promise.resolve({ campaigns, amount, key }),
});

/** Each test has an API address, a clean page and its own fetch. */
export function resetReview() {
  beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
}
