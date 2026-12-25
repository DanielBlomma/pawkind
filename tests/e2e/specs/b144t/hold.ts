import { expect, type Page, type Route } from "@playwright/test";

import type { Kind } from "./form";

const address = "**/api/species/suggestion";

/** The API answer for one photo: a suggestion with a high confidence, or no suggestion. */
export const reply = (species: Kind | null) => ({ json: { suggestion: species && { species, confidence: 0.97 } } });

/** Holds each suggestion request until the test answers it. The list has the held routes in their sequence. */
export async function hold(page: Page) {
  const routes: Route[] = [];
  await page.route(address, (route) => {
    routes.push(route);
  });
  return routes;
}

/** Waits until the form has sent this count of suggestion requests. */
export async function sent(routes: Route[], count: number) {
  await expect.poll(() => routes.length).toBe(count);
}

/** The real API answers, and the test gets the HTTP status and the body. */
export function answers(page: Page) {
  const bodies: unknown[] = [];
  page.on("response", async (response) => {
    if (!response.url().endsWith("/api/species/suggestion")) return;
    bodies.push({ status: response.status(), body: await response.json() });
  });
  return bodies;
}

/** The one answer of the API for a photo with no suggestion. */
export const noSuggestion = [{ status: 200, body: { suggestion: null } }];

/** Two frames of the browser, so that React applies an answer that came. */
export const settle = (page: Page) => page.evaluate("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
