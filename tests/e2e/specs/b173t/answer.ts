import { expect, type Page } from "@playwright/test";

import type { Kind } from "../b144t/form";

type Answer = { status: number; body: { suggestion: { species: Kind; confidence: number } | null } };

/** The real API gave these answers, in this sequence: 200 with the type (confidence 0.90 or more), or 200 with null. */
export async function expectAnswers(bodies: unknown[], kinds: (Kind | null)[]) {
  await expect.poll(() => bodies.length).toBe(kinds.length);
  const got = (bodies as Answer[]).map(({ status, body }) => [status, body.suggestion?.species ?? null]);
  expect(got).toEqual(kinds.map((kind) => [200, kind]));
  for (const { body } of bodies as Answer[]) if (body.suggestion) expect(body.suggestion.confidence).toBeGreaterThanOrEqual(0.9);
}

/** Counts the suggestion requests that the form sends. */
export function requests(page: Page) {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/species/suggestion")) sent.push(request.method());
  });
  return sent;
}
