import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { texts, type Loc } from "../b19/login";
import { discoverCard } from "../b66/public";

/** The source text of a campaign that the moderator approved with a stored evidence file (B-156), and without one. */
export const verifiedSource = {
  en: "The shelter gave an evidence file, and the PawKind moderator approved the campaign.",
  ms: "Pusat perlindungan memberi fail bukti, dan moderator PawKind meluluskan kempen ini.",
};
export const approvalNote = { en: "The PawKind moderator approved this campaign.", ms: "Moderator PawKind telah meluluskan kempen ini." };

/** Discover, then the campaign page: the Verified need label only when verified, the source text, and no trace of the file. */
export async function expectNeed(page: Page, locale: Loc, id: string, verified: boolean) {
  const t = texts[locale];
  const main = page.getByRole("main");
  const card = await discoverCard(page, locale, id);
  await expectSeen(card);
  const onCard = card.getByText(t.Labels.verifiedNeed, { exact: true });
  await expect(onCard).toHaveCount(verified ? 1 : 0);
  if (verified) await expectSeen(onCard);
  await page.goto(`/${locale}/campaigns/${id}`);
  await expectSeen(main.getByRole("heading", { name: t.Campaign.verificationTitle }));
  await expectSeen(main.getByText((verified ? verifiedSource : approvalNote)[locale], { exact: true }));
  const onPage = main.getByText(t.Labels.verifiedNeed, { exact: true });
  await expect(onPage).toHaveCount(verified ? 1 : 0);
  if (verified) await expectSeen(onPage);
  const html = await page.content();
  expect(html).not.toContain("vet.pdf");
  expect(html).not.toContain("/evidence");
}
