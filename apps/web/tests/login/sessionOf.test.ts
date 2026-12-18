import { expect, test } from "vitest";

import { sessionOf } from "../../lib/sessionOf";

test("sessionOf finds the token and the max age of the session cookie only", () => {
  const headers = ["other=1; Path=/", "pawkind_session=a-b_c; HttpOnly; Max-Age=43200; Path=/; Secure"];
  expect(sessionOf(headers, "pawkind_session")).toEqual({ token: "a-b_c", maxAge: 43200 });
  expect(sessionOf(["pawkind_session=x; Path=/"], "pawkind_session")).toEqual({ token: "x", maxAge: undefined });
  expect(sessionOf(["pawkind_session=; Max-Age=0"], "pawkind_session")).toBeNull();
  expect(sessionOf(["pawkind_session_old=x"], "pawkind_session")).toBeNull();
  expect(sessionOf([], "pawkind_session")).toBeNull();
});
