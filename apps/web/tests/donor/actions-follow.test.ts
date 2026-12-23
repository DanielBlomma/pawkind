// @vitest-environment node
import { vi } from "vitest";

vi.mock("next/headers", async () => (await import("./api")).nextHeaders);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { claimReceipt, setFollow } from "../../lib/donorActions";
import { api, jar } from "./api";

const [reference, claimToken] = ["0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b"];

beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  jar.values.clear();
});
afterEach(() => vi.unstubAllGlobals());

test("Follow, the stop of a follow and a second claim use the session of the donor; a refusal gives false", async () => {
  jar.set("pawkind_session", "tok-2");
  const calls = api({ "/donor/follows/a%2Fb": 404 });
  expect([await setFollow("milo-vaccines", true), await setFollow("milo-vaccines", false)]).toEqual([true, true]);
  expect([await claimReceipt(reference, claimToken), await setFollow("a/b", true)]).toEqual([true, false]);
  expect(calls.map(([method, path, , cookie]) => [method, path, cookie])).toEqual([
    ["PUT", "/donor/follows/milo-vaccines", "pawkind_session=tok-2"],
    ["DELETE", "/donor/follows/milo-vaccines", "pawkind_session=tok-2"],
    ["POST", "/donor/claims", "pawkind_session=tok-2"],
    ["PUT", "/donor/follows/a%2Fb", "pawkind_session=tok-2"],
  ]);
});
