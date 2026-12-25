import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../b75/shelter";

/** One row of GET /shelter-pages and one card of GET /campaigns of the API. */
export type Summary = { id: string; name: string; place: string | null; campaigns: number };
export type Card = { id: string; name: { en: string; ms: string }; raised: number; target: number; shelter: { id: string } };

/** The JSON of a GET of the API, with status 200. */
export async function getJson<T>(request: APIRequestContext, path: string): Promise<T> {
  const answer = await request.get(`${api}${path}`);
  expect(answer.status(), path).toBe(200);
  return answer.json();
}

/** The text of a message with an ICU plural for a count: the =N case, else the case of the plural rules, else other. */
export function plural(message: string, count: number, locale = "en") {
  const kind = new Intl.PluralRules(locale).select(count);
  const one = (cases: string) => {
    const found = [`=${count}`, kind, "other"].map((key) => new RegExp(`(?:^| )${key} \\{([^}]*)\\}`).exec(cases)?.[1]);
    return (found.find((text) => text !== undefined) ?? "").replace("#", String(count));
  };
  return message.replace(/\{count, plural, ((?:[^{}]|\{[^{}]*\})*)\}/, (_, cases: string) => one(cases)).replace("{count}", String(count));
}
