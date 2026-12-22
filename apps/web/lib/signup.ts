"use server";

import { authPost } from "./authPost";

export type SignupResult = { ok: true } | { error: "taken" | "invalid" | "tooMany" | "unavailable" };

/**
 * Makes a new shelter that waits for review, and its first member, with POST /auth/signup of the API (B-62). The
 * answer logs the member in, so the web app keeps its session cookie. 409 is an email that has an account. 429 is
 * the rate limit of the API (B-33).
 */
export async function signUp(shelterName: string, email: string, password: string): Promise<SignupResult> {
  const result = await authPost("/auth/signup", { shelter_name: shelterName, email, password });
  if (result === "ok") return { ok: true };
  if (result === 409) return { error: "taken" };
  if (result === 429) return { error: "tooMany" };
  return { error: result === 422 ? "invalid" : "unavailable" };
}
