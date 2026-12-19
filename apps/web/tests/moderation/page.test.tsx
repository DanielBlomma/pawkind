import { cleanup, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";
import { t } from "./helpers";
import { emptyQueue } from "./queue";

const getTranslations = async (namespace?: "Moderation") => createTranslator({ locale: "en", messages: en, namespace });
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations }));
const mocks = vi.hoisted(() => ({ currentAccount: vi.fn(), fetchQueue: vi.fn() }));
vi.mock("../../lib/session", () => ({ currentAccount: mocks.currentAccount }));
vi.mock("../../lib/moderationApi", () => ({ fetchQueue: mocks.fetchQueue }));
afterEach(cleanup);

const { default: Page } = await import("../../app/[locale]/moderation/page");
async function open(account: object | null, queue?: object | null) {
  mocks.currentAccount.mockResolvedValue(account);
  mocks.fetchQueue.mockReset().mockResolvedValue(queue);
  renderIn("en", (await Page({ params: Promise.resolve({ locale: "en" }) })) as ReactElement);
}
const moderator = { email: "m@x.org", role: "moderator" };

test.each([
  ["a visitor", null, t.loginNeeded],
  ["a shelter member", { email: "s@x.org", role: "shelter_member" }, t.notModerator],
])("%s gets no queue data and no API call", async (_who, account, text) => {
  await open(account);
  expect(screen.getByText(text)).toBeTruthy();
  expect(mocks.fetchQueue).not.toHaveBeenCalled();
});

test("an API error shows an error state, not an empty queue", async () => {
  await open(moderator, null);
  expect(screen.getByRole("status").textContent).toBe(t.loadError);
  expect(screen.getByText("Try again").getAttribute("href")).toBe("/en/moderation");
  expect(screen.queryByText(t.empty)).toBeNull();
  cleanup();
  await open(moderator, emptyQueue);
  expect(screen.getByText(t.empty)).toBeTruthy();
});
