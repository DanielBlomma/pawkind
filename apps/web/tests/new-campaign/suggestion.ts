import { act } from "@testing-library/react";
import { afterEach, vi } from "vitest";

/** Helpers of the B-144 suggestion tests. The tests mock fetch, because CI has no real model. */
export type Species = "cat" | "dog";

/**
 * An answer of POST /api/species/suggestion. The API gives null for a low confidence and for no model. The body is a
 * microtask, so settle() sees the end of the request.
 */
export const answer = (species: Species | null, status = 200) =>
  ({ ok: status < 300, status, json: async () => ({ suggestion: species && { species, confidence: 0.97 } }) }) as Response;

/** Waits until all microtasks end: the read, the request and the state of the form. */
export const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

/** The fetch calls that the test ends itself. */
export const calls: { url: string; init: RequestInit; resolve: (response: Response) => void }[] = [];

/** Stubs fetch. Each call waits until the test resolves it. */
export function stubFetch() {
  calls.length = 0;
  const wait = (url: string, init: RequestInit) => new Promise<Response>((resolve) => calls.push({ url, init, resolve }));
  vi.stubGlobal("fetch", vi.fn(wait));
}

/** Stubs fetch with one answer for each call. */
export const stubAnswer = (make: () => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(make));

export function unstubAfterEach() {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });
}

/** The polite live region of the form. */
export const liveRegion = () => document.querySelector(".new-campaign > [aria-live='polite']")?.textContent;
