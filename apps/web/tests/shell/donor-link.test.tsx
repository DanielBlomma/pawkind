import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/ms/my-animals",
  useSearchParams: () => new URLSearchParams(),
}));
const { AppShell } = await import("../../components/AppShell");
afterEach(cleanup);

const pages = () => within(screen.getByRole("navigation", { name: "Utama" })).getAllByRole("link").slice(0, 4);

test("B-119: only a logged-in donor has the header link My animals, after the other pages", () => {
  renderIn("ms", <AppShell donor>{null}</AppShell>);
  const link = pages()[3];
  expect([link.textContent, link.getAttribute("href"), link.getAttribute("aria-current")]).toEqual(["Haiwan saya", "/ms/my-animals", "page"]);
  cleanup();
  renderIn("ms", <AppShell>{null}</AppShell>);
  expect(pages().map((item) => item.textContent)).not.toContain("Haiwan saya");
});
