import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";

import { campaignViews as views } from "../lib/campaigns";
import en from "../messages/en.json";

// No Next.js router.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const { SponsorDiscovery } = await import("../components/SponsorDiscovery");
const { ConfirmSponsorship } = await import("../components/ConfirmSponsorship");
const discovery = <SponsorDiscovery key="d" initial={views} initialIds={["milo-vaccines"]} initialAmount="500" />;

/** The HTML before the scripts run. */
const serverHtml = (node: ReactNode) =>
  renderToString(
    <NextIntlClientProvider locale="en" messages={en}>
      {node}
    </NextIntlClientProvider>,
  );

test.each([
  ["the discovery page", discovery, en.Donate.continue],
  ["the review page", <ConfirmSponsorship key="c" choice={{ campaignIds: ["milo-vaccines"], amount: 500 }} />, en.Sponsors.confirm],
])("in the server HTML of %s, the submit button is disabled", (_, node, label) => {
  const container = document.createElement("div");
  container.innerHTML = serverHtml(node);
  const button = container.querySelector<HTMLButtonElement>('button[type="submit"]');
  expect(button?.textContent).toBe(label);
  expect(button?.disabled).toBe(true);
});

test("in the server HTML of the discovery page, each control is disabled", () => {
  const container = document.createElement("div");
  container.innerHTML = serverHtml(discovery);
  const controls = [...container.querySelectorAll<HTMLInputElement | HTMLSelectElement>("select, input")];
  expect(controls.map((control) => control.type)).toEqual(["select-one", ...Array(7).fill("checkbox"), "text"]);
  expect(controls.filter((control) => !control.disabled)).toEqual([]);
});
