import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "./helpers/renderIn";

// The navigation of next-intl reads the path and the query from Next.js, which a unit test does not have.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/ms/help",
  useSearchParams: () => new URLSearchParams(),
}));

const { AppShell } = await import("../components/AppShell");
afterEach(cleanup);

test("the header Donate link opens the campaign list on Discover, after the main navigation", () => {
  renderIn("ms", <AppShell>{null}</AppShell>);
  const banner = screen.getByRole("banner");
  const links = within(banner).getAllByRole("link");
  expect(links.at(-1)?.textContent).toBe("Derma");
  expect(links.at(-1)?.getAttribute("href")).toBe("/ms#campaigns");
});

test("the footer has the copyright, the demo notice, and the Help and Settings links", () => {
  renderIn("en", <AppShell>{null}</AppShell>);
  const footer = screen.getByRole("contentinfo");
  expect(within(footer).getByText("© 2026 PawKind · AI for animal welfare")).toBeDefined();
  expect(within(footer).getByText("PawKind is a demo. All payments are simulated. No real money moves.")).toBeDefined();
  const nav = within(footer).getByRole("navigation", { name: "Footer" });
  const links = within(nav).getAllByRole("link");
  expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
    ["Help", "/en/help"],
    ["Settings", "/en/settings"],
  ]);
});
