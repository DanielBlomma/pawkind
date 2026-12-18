// @vitest-environment node
import { vi } from "vitest";

const jar = vi.hoisted(() => ({ set: vi.fn(), delete: vi.fn(), get: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { logIn } from "../../lib/login";
import { answer } from "./answer";

beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  jar.set.mockClear();
});
afterEach(() => vi.unstubAllGlobals());

test("a good login posts the input once and keeps the session cookie of the API on the web app", async () => {
  const fetchMock = answer(200, "pawkind_session=abc-123_x; HttpOnly; Max-Age=43200; Path=/; SameSite=lax; Secure");
  expect(await logIn("staff@example.org", "a good password")).toEqual({ ok: true });
  const [url, init] = fetchMock.mock.calls[0];
  expect([url, init?.method]).toEqual(["http://api.test/auth/login", "POST"]);
  expect(JSON.parse(String(init?.body))).toEqual({ email: "staff@example.org", password: "a good password" });
  const options = { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 43200 };
  expect(jar.set.mock.calls).toEqual([["pawkind_session", "abc-123_x", options]]);
});

test.each([401, 422])("%i is a wrong email or password, and no cookie is kept", async (status) => {
  answer(status);
  expect(await logIn("staff@example.org", "wrong")).toEqual({ error: "wrong" });
  expect(jar.set).not.toHaveBeenCalled();
});

test.each([
  ["a 500", () => answer(500)],
  ["a 200 without the cookie", () => answer(200, "other=1; Path=/")],
  ["no answer", () => vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")))],
])("%s gives unavailable, and no cookie is kept", async (_name, stub) => {
  stub();
  expect(await logIn("staff@example.org", "a good password")).toEqual({ error: "unavailable" });
  expect(jar.set).not.toHaveBeenCalled();
});
