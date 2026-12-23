// @vitest-environment node
import { vi } from "vitest";

const jar = vi.hoisted(() => ({ set: vi.fn(), get: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar, headers: async () => new Headers() }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { donorSignUp } from "../../lib/donorActions";

const tab = { reference: "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80", claimToken: "", campaignId: "milo-vaccines", follow: false };
const cookie = { "Set-Cookie": "pawkind_session=tok-1; Max-Age=43200; Path=/" };

/** The answer of the sign-up, then of the claim. */
function api(signup: number, claim = 204) {
  const paths: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    paths.push(url.replace("http://api.test", ""));
    const first = paths.length === 1;
    return new Response(null, { status: first ? signup : claim, headers: first && signup === 201 ? cookie : undefined });
  });
  return paths;
}

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

test.each([
  [409, "taken"],
  [422, "invalid"],
  [429, "tooMany"],
  [500, "unavailable"],
])("a sign-up answer %i gives %s, and no claim and no follow", async (status, error) => {
  const paths = api(status);
  expect(await donorSignUp("d@example.org", "a long password", tab)).toEqual({ error });
  expect(paths).toEqual(["/auth/donor-signup"]);
});

test.each([404, 409, 500])("a claim answer %i after a sign-up: no receipt in the account", async (status) => {
  const paths = api(201, status);
  expect(await donorSignUp("d@example.org", "a long password", tab)).toEqual({ claimed: false, followSaved: true });
  expect(paths).toEqual(["/auth/donor-signup", "/donor/claims"]);
});

test("no answer of the API gives unavailable", async () => {
  vi.stubGlobal("fetch", async () => Promise.reject(new Error("down")));
  expect(await donorSignUp("d@example.org", "a long password", tab)).toEqual({ error: "unavailable" });
});
