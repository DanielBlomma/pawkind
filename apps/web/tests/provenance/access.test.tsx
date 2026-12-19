import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { member, moderator, reply } from "./reply";
import { ai, t } from "./entries";

const cookie = vi.hoisted(() => ({ value: "tok" as string | undefined }));
vi.mock("next-intl/server", async () => (await import("./serverIntl")).serverIntl);
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookie.value ? cookie : undefined) }) }));
beforeEach(() => (vi.stubEnv("API_URL", "http://api.test"), (cookie.value = "tok")));
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

const { ProvenancePage } = await import("../../components/provenance/ProvenancePage");
const show = async () => renderIn("en", (await ProvenancePage({ id: "bella leg" })) as ReactElement);
const entries = [ai("succeeded", "gpt-5-mini", "2026-12-19T01:00:00Z")];

test.each([
  [member, "http://api.test/shelters/selangor-stray-care/campaigns/bella%20leg/provenance"],
  [moderator, "http://api.test/moderation/campaigns/bella%20leg/provenance"],
])("each role reads its own endpoint with the session", async (account, path) => {
  const fetch = reply(account, 200, entries);
  await show();
  expect(fetch).toHaveBeenLastCalledWith(path, expect.objectContaining({ headers: { Cookie: "pawkind_session=tok" } }));
  expect(screen.getByText("gpt-5-mini")).toBeTruthy();
});

test("no login: the no-access message and Log in, and no call of the provenance", async () => {
  cookie.value = undefined;
  const fetch = reply(null, 200, entries);
  await show();
  expect(screen.getByText(t.noAccess)).toBeTruthy();
  expect(screen.getByRole("link", { name: t.logIn })).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});
