import { expect, type Page } from "@playwright/test";

import type { Kind } from "../b144t/form";

type Answer = { status: number; body: { suggestion?: { species: Kind; confidence: number } | null } };

/** The type of one API answer: 200 with exactly {suggestion: null}, or a cat or dog with a confidence from 0.90 to 1. */
export function kindOf(answer: unknown): Kind | null {
  const { status, body } = answer as Answer;
  expect(status).toBe(200);
  if (body.suggestion === null) {
    expect(body).toEqual({ suggestion: null });
    return null;
  }
  expect(body).toEqual({ suggestion: { species: expect.any(String), confidence: expect.any(Number) } });
  const { species, confidence } = body.suggestion!;
  expect(["cat", "dog"]).toContain(species);
  expect(confidence).toBeGreaterThanOrEqual(0.9);
  expect(confidence).toBeLessThanOrEqual(1);
  return species;
}

/** The real API gave these answers, in this sequence (kindOf checks each answer). */
export async function expectAnswers(bodies: unknown[], kinds: (Kind | null)[]) {
  await expect.poll(() => bodies.length).toBe(kinds.length);
  expect(bodies.map(kindOf)).toEqual(kinds);
}

/** Counts the suggestion requests that the form sends. */
export function requests(page: Page) {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/species/suggestion")) sent.push(request.method());
  });
  return sent;
}
