import { expect, type APIRequestContext } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

export const texts = { en, ms };
export const locales = ["en", "ms"] as const;
export type Loc = (typeof locales)[number];
export const api = `http://127.0.0.1:${Number(process.env.E2E_PORT_BASE ?? 11000) + 1}`;

/** A message with its values, for example fill("Remove {name}", { name: "Aina" }). */
export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => values[key]);

type Person = { id: string; name: string; role: string; text: string; photo: string | null; consent: boolean };
export type PageData = {
  name: string;
  place: string | null;
  photo: string | null;
  about: string | null;
  team: Person[];
  campaigns: { id: string; name: Record<Loc, string> }[];
};

/** The public page of the API (B-75 task 1), as donors get it. */
export async function apiPage(request: APIRequestContext, shelter: string): Promise<PageData> {
  const answer = await request.get(`${api}/shelter-pages/${shelter}`);
  expect(answer.status()).toBe(200);
  return answer.json();
}
