import { expect, test } from "@playwright/test";

// The B-75 forward routes below /api answer as before plan-b162: JSON or 405, never the HTML of the 404 page.
const routes = [
  { path: "/api/shelters/island-animal-rescue/page", status: 401, body: '{"detail":"Login required"}' },
  { path: "/api/shelter-pages/x/photos/y", status: 404, body: '{"detail":"Shelter not found"}' },
  { path: "/api/events", status: 405, body: "" },
  { path: "/api/shelters/island-animal-rescue/place", status: 405, body: "" },
];

for (const { path, status, body } of routes) {
  test(`GET ${path} gives ${status} from the route`, async ({ request }) => {
    const answer = await request.get(path, { maxRedirects: 0 });
    expect(answer.status()).toBe(status);
    const type = answer.headers()["content-type"];
    expect(type).toBe(body ? "application/json" : undefined);
    expect(await answer.text()).toBe(body);
  });
}
