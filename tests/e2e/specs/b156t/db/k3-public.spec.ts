import { expect } from "@playwright/test";

import { test } from "../../b156/db/member";
import { reviewOf } from "../../b156/review";
import { approvedShelter } from "../../b22/steps";
import { approveItem } from "../../b66t/queue";
import { scriptPdf } from "../files";
import { draftWith, sendDraft } from "../send";
import { apiURL, baseURL, evidencePath, read, storageKey } from "../web";

/** B-156 criterion 3: after the approval, no public answer tells the name, the address or the storage key of the file. */
test("the public answers of the API and the web app have no trace of the file", async ({ page, browser, shelter }) => {
  await approvedShelter(page, "en", shelter);
  const [stamp, title] = [`trace${Date.now()}`, `Kiki public ${Date.now()}`];
  const file = { ...scriptPdf(), name: `${stamp}.pdf` };
  const id = await draftWith(page, "en", file);
  await sendDraft(page, "en", id, title);
  await approveItem((await reviewOf(browser, "en", title, shelter.moderator)).item, "en");

  const { path } = await evidencePath(page, id);
  const own = path.split("/")[2];
  const key = storageKey(id) ?? "no key";
  expect(key).toMatch(/^shelters\//);
  const api = ["/campaigns", `/campaigns/${id}`, `/shelter-pages/${own}`].map((end) => `${apiURL}${end}`);
  const pages = ["en", "ms"].flatMap((locale) => ["", `/campaigns/${id}`, `/shelter/${own}`].map((end) => `${baseURL}/${locale}${end}`));
  for (const address of [...api, ...pages]) {
    const { status, bytes } = await read(address, "");
    const text = bytes.toString("utf8");
    expect([status, text.includes(id)], address).toEqual([200, true]);
    for (const secret of [stamp, key, "/evidence", "storage_key"]) expect(text.includes(secret), `${secret} in ${address}`).toBe(false);
  }
});
