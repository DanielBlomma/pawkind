import { randomUUID } from "node:crypto";

import { expect, request } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { api } from "./claim";

/** A new member of Selangor Stray Care publishes a new update on Bella with the API, in the language of the test. */
export async function newBellaUpdate(locale: "en" | "ms") {
  const text = `${locale === "en" ? "Bella walked today" : "Bella berjalan hari ini"}, B-119 (${randomUUID()}).`;
  const context = await request.newContext();
  expect((await context.post(`${api}/auth/login`, { data: makeMember("selangor-stray-care") })).status()).toBe(200);
  const url = `${api}/shelters/selangor-stray-care/campaigns/bella-leg-surgery/updates`;
  expect((await context.post(url, { data: { locale, text, approved: true } })).status()).toBe(201);
  await context.dispose();
  return text;
}
