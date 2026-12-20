import { vi } from "vitest";

import { renderIn } from "../helpers/renderIn";

// The navigation of next-intl reads the path and the query from Next.js, which a unit test does not have.
const navigation = { pathname: "/en", search: "" };
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

const { AppShell } = await import("../../components/AppShell");

/** Renders the app shell on a path (with the locale), with an optional page and query. */
export function renderShell(locale: "en" | "ms", pathname: string, children: React.ReactNode = null, search = "") {
  navigation.pathname = pathname;
  navigation.search = search;
  return renderIn(locale, <AppShell>{children}</AppShell>);
}
