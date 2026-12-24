import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// B-164: the 404 rewrite of the unknown /api paths lets each route handler in apps/web/app/api answer as usual.
// The ids have the shape of a locale page ("help"), so a rewrite that catches them gives the HTML 404 page.
const foreign = { Origin: "https://attacker.example" };
const changes = [
  ["PUT", "/api/shelters/help/place"],
  ["PUT", "/api/shelters/help/page/about"],
  ["POST", "/api/shelters/help/campaigns/help/photos"],
];
const reads = [
  "/api/shelters/help/page",
  "/api/campaigns/help/photos/help",
  "/api/shelter-pages/help/photos/help",
  "/api/shelters/help/campaigns/help/photos/help",
];

test("POST /api/events gives 204", async ({ request }) => {
  const answer = await request.post("/api/events", { data: { kind: "click" } });
  expect(answer.status()).toBe(204);
});

for (const [method, path] of changes) {
  test(`${method} ${path} from another origin gives the 403 of the handler`, async ({ request }) => {
    const answer = await request.fetch(path, { method, headers: foreign, data: {} });
    expect(answer.status()).toBe(403);
    expect(await answer.json()).toEqual({ detail: "Wrong origin" });
  });
}

for (const path of reads) {
  test(`GET ${path} gives the JSON answer of the API`, async ({ request }) => {
    const answer = await request.get(path);
    expect(answer.headers()["content-type"]).toContain("application/json");
    expect([401, 403, 404]).toContain(answer.status());
    expect(await answer.json()).toHaveProperty("detail");
  });
}
