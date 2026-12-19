import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { renderIn } from "../helpers/renderIn";
import { member, reply } from "./reply";
import { t } from "./entries";

const cookie = vi.hoisted(() => ({ value: "tok" as string | undefined }));
vi.mock("next-intl/server", async () => (await import("./serverIntl")).serverIntl);
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookie.value ? cookie : undefined) }) }));
beforeEach(() => (vi.stubEnv("API_URL", "http://api.test"), (cookie.value = "tok")));
afterEach(() => (cleanup(), vi.unstubAllGlobals()));

const { ProvenancePage } = await import("../../components/provenance/ProvenancePage");
const show = async () => renderIn("en", (await ProvenancePage({ id: "bella leg" })) as ReactElement);

test("a 404 (another shelter or an unknown id) gives the no-access message", async () => {
  reply(member, 404, { detail: "Campaign not found" });
  await show();
  expect(screen.getByText(t.noAccess)).toBeTruthy();
  expect(screen.queryByRole("listitem")).toBeNull();
});

test.each([401, 503])("an answer %i of the provenance gives the error state", async (status) => {
  reply(member, status, {});
  await show();
  expect(screen.getByRole("status").textContent).toBe(t.loadError);
  expect(screen.queryByText(t.noAccess)).toBeNull();
});

test("no answer of /auth/me gives the error state, not the login", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
  await show();
  expect(screen.getByRole("status").textContent).toBe(t.loadError);
  expect(screen.queryByRole("link", { name: t.logIn })).toBeNull();
});
