import { expect, test } from "vitest";

import { cases, expectNoPrivateData } from "./shareCases";
import { campaignUrl, messages, renderReceipt, setUpReceipt, shareLinks, status } from "./shareHelpers";

setUpReceipt();

test.each(cases)("in $locale, without the Web Share API, the links share the text and the campaign link with no script", (c) => {
  renderReceipt(c.locale);
  const url = encodeURIComponent(campaignUrl(c.locale));
  const text = encodeURIComponent(c.text);
  const t = messages[c.locale].Donate;
  expect(shareLinks().map((a) => [a.textContent, a.getAttribute("href"), a.getAttribute("rel"), a.getAttribute("target")])).toEqual([
    [t.shareOnWhatsApp, `https://wa.me/?text=${encodeURIComponent(`${c.text} ${campaignUrl(c.locale)}`)}`, "noreferrer", null],
    [t.shareOnFacebook, `https://www.facebook.com/sharer/sharer.php?u=${url}`, "noreferrer", null],
    [t.shareOnX, `https://x.com/intent/post?text=${text}&url=${url}`, "noreferrer", null],
  ]);
  for (const a of shareLinks()) expectNoPrivateData(decodeURIComponent(a.href));
  expect(status().textContent).toBe("");
});
