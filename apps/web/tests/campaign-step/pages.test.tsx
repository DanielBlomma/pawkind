import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";
import { renderIn } from "../helpers/renderIn";
import { member } from "./member";

// The server functions of next-intl, the session and the router need Next.js, which a unit test does not have.
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: async () => (key: string) => key }));
vi.mock("../../lib/receiptLogin", async () => ({ receiptLogin: async () => (await import("../../lib/receiptRole")).noLogin }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
const { props, steps } = await import("./pages");

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const h1 = { donate: "Donate to {animal}", review: "Check your donation", receipt: "We cannot find this receipt", sponsor: "Sponsor {animal}" };
const heading = () => screen.getByRole("heading", { level: 1 }).textContent;

test.each(steps)("$name opens a member campaign of the API", async ({ name, page, query }) => {
  stubFetch(200, member);
  renderIn("en", await page.default(props("en", member.id, query)));
  expect(heading()).toBe(h1[name as keyof typeof h1].replace("{animal}", "Kiki"));
  const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
  expect(links.some((href) => href?.startsWith(`/en/campaigns/${member.id}`))).toBe(true);
});

test.each(steps)("$name of a demo campaign stays when the API does not answer", async ({ name, page, query }) => {
  stubFetch(503);
  renderIn("en", await page.default(props("en", "milo-vaccines", query)));
  expect(heading()).toBe(h1[name as keyof typeof h1].replace("{animal}", "Milo"));
});

test.each(steps)("$name of a member campaign shows the load error when the API does not answer", async ({ page, query }) => {
  stubFetch(503);
  renderIn("ms", await page.default(props("ms", member.id, query)));
  expect(heading()).toBe("Maaf, kami tidak dapat menunjukkan kempen ini sekarang");
  expect(screen.getByText("Cuba lagi").getAttribute("href")).toBe("");
  const { title } = await page.generateMetadata(props("ms", member.id, query));
  expect(title).toBe("Campaign.loadErrorTitle – Metadata.title");
});
