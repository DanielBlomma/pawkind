import { expect, type Page } from "@playwright/test";

import { logInAs } from "../axeStates/users";
import type { Loc } from "../b19/login";
import { post, withSession } from "../donate/b138/shelters";
import { section } from "./lists";
import type { Made } from "./made";

const words = {
  en: { newest: "Newest update", to: "to", simulated: "Simulated", zone: "Malaysia time" },
  ms: { newest: "Kemas kini terbaharu", to: "untuk", simulated: "Simulasi", zone: "waktu Malaysia" },
};
const date = String.raw`\d{1,2} \S+ \d{4}`;

/** The visible lines of the one row in each list, for a donation of RM 20 to the campaign with this name. */
export async function expectText(page: Page, locale: Loc, name: string, update: string) {
  const { newest, to, simulated, zone } = words[locale];
  const lines = async (list: "animals" | "donations") =>
    (await section(page, list).locator(".donor-item").innerText()).replace(/\u00a0/g, " ").split("\n").filter(Boolean);
  expect(await lines("animals")).toEqual([name, newest, expect.stringMatching(new RegExp(`^${date}$`)), update]);
  const day = expect.stringMatching(new RegExp(`^${date} \\(${zone}\\)$`));
  expect(await lines("donations")).toEqual([day, `RM 20 ${to} ${name}`, simulated]);
}

/** The shelter publishes a Malay update on the English campaign. */
export const addMalayUpdate = ({ member, english }: Made, text: string) =>
  withSession(async (session) => {
    await logInAs(session, member, "shelter_member");
    await post(session, `/shelters/${english.shelter}/campaigns/${english.id}/updates`, { locale: "ms", text, approved: true });
  });
