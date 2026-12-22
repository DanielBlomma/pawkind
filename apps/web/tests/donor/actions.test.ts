// @vitest-environment node
import { vi } from "vitest";

vi.mock("next/headers", async () => (await import("./api")).nextHeaders);
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { donorSignUp } from "../../lib/donorActions";
import { api, jar } from "./api";

const [reference, claimToken] = ["0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80", "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b"];
const tab = { reference, claimToken, campaignId: "milo-vaccines", follow: true };

beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  jar.values.clear();
});
afterEach(() => vi.unstubAllGlobals());

test("the sign-up logs in, then follows and claims the receipt of the tab with the new session", async () => {
  const calls = api({ "/auth/donor-signup": 201 });
  expect(await donorSignUp("d@example.org", "a long password", tab)).toEqual({ claimed: true, followSaved: true });
  expect(calls).toEqual([
    ["POST", "/auth/donor-signup", { email: "d@example.org", password: "a long password" }, null],
    ["PUT", "/donor/follows/milo-vaccines", null, "pawkind_session=tok-1"],
    ["POST", "/donor/claims", { reference, claim_token: claimToken }, "pawkind_session=tok-1"],
  ]);
});

