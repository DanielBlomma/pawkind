import { expect, test } from "@playwright/test";

import { rows } from "./rows";

// K3: each route handler in apps/web/app/api answers as before B-164, also for ids with the shape of a locale page.
const ids = [
  ["help", "help"],
  ["settings", "login"],
  ["paws-haven-kl", "milo-vaccines"],
];

test("POST /api/events gives 204 and GET gives 405, with no body and no Content-Type", async ({ request }) => {
  const answer = await request.post("/api/events", { data: { kind: "click" }, maxRedirects: 0 });
  expect(answer.status()).toBe(204);
  expect(answer.headers()["content-type"]).toBeUndefined();
  expect(await answer.text()).toBe("");
  const read = await request.get("/api/events", { maxRedirects: 0 });
  expect(read.status()).toBe(405);
  expect(read.headers()["content-type"]).toBeUndefined();
  expect(await read.text()).toBe("");
});

for (const [s, c] of ids) {
  for (const [method, path, origin, status, type, body] of rows(s, c)) {
    test(`${method} ${path}${origin ? ` from ${origin}` : ""} gives ${status}`, async ({ request }) => {
      const headers = origin ? { Origin: origin } : undefined;
      const data = method === "GET" ? undefined : {};
      const answer = await request.fetch(path, { method, headers, data, maxRedirects: 0 });
      expect(answer.status()).toBe(status);
      expect(answer.headers()["content-type"]).toBe(type);
      expect(await answer.text()).toBe(body);
    });
  }
}
