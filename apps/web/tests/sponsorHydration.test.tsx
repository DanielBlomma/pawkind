import { NextIntlClientProvider } from "next-intl";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { expect, test, vi } from "vitest";

import en from "../messages/en.json";

// A unit test has no router of Next.js.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const { SponsorDiscovery } = await import("../components/SponsorDiscovery");
const { ConfirmSponsorship } = await import("../components/ConfirmSponsorship");

/** What the browser shows before the page scripts load. */
const serverHtml = (node: ReactNode) =>
  renderToString(
    <NextIntlClientProvider locale="en" messages={en}>
      {node}
    </NextIntlClientProvider>,
  );

test.each([
  ["the discovery page", <SponsorDiscovery key="d" initialIds={["milo-vaccines"]} initialAmount="500" />, en.Donate.continue],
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
  container.innerHTML = serverHtml(<SponsorDiscovery initialIds={["milo-vaccines"]} initialAmount="500" />);
  const controls = [...container.querySelectorAll<HTMLInputElement | HTMLSelectElement>("select, input")];
  expect(controls.map((control) => control.type)).toEqual(["select-one", ...Array(7).fill("checkbox"), "text"]);
  expect(controls.filter((control) => !control.disabled)).toEqual([]);
});
