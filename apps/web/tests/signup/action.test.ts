// @vitest-environment node
import { vi } from "vitest";

const jar = vi.hoisted(() => ({ set: vi.fn(), delete: vi.fn(), get: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { signUp } from "../../lib/signup";
import { answer } from "../login/answer";

beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  jar.set.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

const cookie = "pawkind_session=new-1_x; HttpOnly; Max-Age=43200; Path=/; SameSite=lax; Secure";

test("a good sign-up posts the three fields once and keeps the session cookie of the API", async () => {
  const fetchMock = answer(201, cookie);
  expect(await signUp("Happy Tails", "staff@example.org", "a good password")).toEqual({ ok: true });
  const [url, init] = fetchMock.mock.calls[0];
  expect([fetchMock.mock.calls.length, url, init?.method]).toEqual([1, "http://api.test/auth/signup", "POST"]);
  const body = { shelter_name: "Happy Tails", email: "staff@example.org", password: "a good password" };
  expect(JSON.parse(String(init?.body))).toEqual(body);
  const options = { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 43200 };
  expect(jar.set.mock.calls).toEqual([["pawkind_session", "new-1_x", options]]);
});

test.each([
  ["409", () => answer(409), "taken"],
  ["422", () => answer(422), "invalid"],
  ["a 500", () => answer(500), "unavailable"],
  ["a 201 without the cookie", () => answer(201, "other=1; Path=/"), "unavailable"],
  ["no answer", () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down"))), "unavailable"],
])("%s gives %s, and no cookie is kept", async (_name, stub, error) => {
  stub();
  expect(await signUp("Happy Tails", "staff@example.org", "a good password")).toEqual({ error });
  expect(jar.set).not.toHaveBeenCalled();
});
