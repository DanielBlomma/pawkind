import { randomUUID } from "node:crypto";

import { expect, request } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { api } from "./claim";

/** A new member of Selangor Stray Care publishes a new progress update on Bella with the API. It gives the text. */
export async function newBellaUpdate(locale: "en" | "ms") {
  const text = `Bella walked today, B-119 (${randomUUID()}).`;
  const context = await request.newContext();
  expect((await context.post(`${api}/auth/login`, { data: makeMember("selangor-stray-care") })).status()).toBe(200);
  const url = `${api}/shelters/selangor-stray-care/campaigns/bella-leg-surgery/updates`;
  expect((await context.post(url, { data: { locale, text, approved: true } })).status()).toBe(201);
  await context.dispose();
  return text;
}
