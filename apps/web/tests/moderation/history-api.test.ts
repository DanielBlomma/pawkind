import { vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
vi.mock("../../lib/apiGet", () => ({ apiGet }));
vi.mock("../../lib/session", () => ({ sessionHeaders: async () => ({ Cookie: "pawkind_session=tok" }) }));

import { expect, test } from "vitest";

import { fetchHistory } from "../../lib/moderationApi";

const entry = (action: string, moderator: string, day: string, reason: string | null) =>
  ({ action: `campaign.${action}`, moderator, created_at: `2026-12-${day}T23:30:00Z`, reason });
const [old, latest] = [entry("approve", "a@x.org", "16", null), entry("reject", "b@x.org", "18", "No")];

test("the history comes newest first, with the session of the moderator", async () => {
  apiGet.mockResolvedValue([old, latest]);
  expect(await fetchHistory("campaign", "gebu dental")).toEqual([latest, old]);
  expect(apiGet).toHaveBeenCalledWith("/moderation/campaigns/gebu%20dental/history", { Cookie: "pawkind_session=tok" });
});

test.each([["not-found"], [null]])("the API result %s stays", async (result) => {
  apiGet.mockResolvedValue(result);
  expect(await fetchHistory("shelter", "x")).toBe(result);
});
