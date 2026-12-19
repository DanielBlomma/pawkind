import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { t } from "./helpers";

vi.mock("next-intl/server", async () => (await import("./serverIntl")).serverIntl);
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "tok" }) }) }));
beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

const { default: QueuePage } = await import("../../app/[locale]/moderation/page");
const { HistoryPage } = await import("../../components/moderation/HistoryPage");
const pages = {
  queue: async () => QueuePage({ params: Promise.resolve({ locale: "en" }) }),
  history: async () => HistoryPage({ kind: "shelter", id: "paws-haven-kl" }),
};
const outages = {
  "no answer": () => vi.fn().mockRejectedValue(new TypeError("fetch failed")),
  "a 503": () => vi.fn().mockResolvedValue(new Response("{}", { status: 503 })),
};

/** B-26: when GET /auth/me fails, the page shows the error state and Try again, not the login text. */
test.each(["queue", "history"] as const)("the %s page without an answer of /auth/me", async (name) => {
  for (const [, outage] of Object.entries(outages)) {
    vi.stubGlobal("fetch", outage());
    renderIn("en", (await pages[name]()) as ReactElement);
    const text = name === "queue" ? t.loadError : t.historyError;
    expect(screen.getByRole("status").textContent).toBe(text);
    expect(screen.getByText("Try again")).toBeTruthy();
    expect(screen.queryByText(t.loginNeeded)).toBeNull();
    cleanup();
  }
});

test("a 401 of /auth/me is no login, so the page shows Log in", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 401 })));
  renderIn("en", (await pages.queue()) as ReactElement);
  expect(screen.getByText(t.loginNeeded)).toBeTruthy();
});
