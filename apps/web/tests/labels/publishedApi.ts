import { vi } from "vitest";

/** A campaign that became public at the time published, and an API stub that moves the clock during the request. */
export const published = Date.parse("2026-12-14T12:00:00Z");
const animal = { id: "a1", name: "Zed", species: "dog", image: "/demo/dog.svg" };
const shelter = { id: "s1", name: "Test Shelter", location: "johor" };
export const item = (id: string) => ({
  id, verified: true, raised: 80, target: 100, needs_extra_help: false,
  published_at: new Date(published).toISOString(), animal, shelter,
});

/** The clock is before until the API answers, then after. With tick, each later read is 1 ms later. */
export function stubApi(body: unknown, before: number, after: number) {
  const clock = { time: before, tick: false };
  vi.spyOn(Date, "now").mockImplementation(() => (clock.tick ? clock.time++ : clock.time));
  vi.stubGlobal("fetch", vi.fn(async () => {
    clock.time = after;
    return new Response(JSON.stringify(body), { status: 200 });
  }));
  return clock;
}
