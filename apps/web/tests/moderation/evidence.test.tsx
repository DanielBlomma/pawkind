import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import { renderIn } from "../helpers/renderIn";
import { files, links, texts } from "./evidenceItem";
import { queueOf } from "./translated";

afterEach(cleanup);

/** B-156 criterion 2: one link with the campaign id, and never the file name of the shelter as the address. */
test.each([
  ["en", "application/pdf", "Evidence file of Dental care for Gebu (PDF, download)"],
  ["ms", "image/jpeg", "Fail bukti Dental care for Gebu (ms) (JPEG, muat turun)"],
] as const)("%s: a stored file (%s) has one link with the campaign name and the type", (locale, content_type, name) => {
  renderIn(locale, <ReviewQueue initial={queueOf(files({ content_type }))} />);
  expect(links()).toEqual([screen.getByRole("link", { name })]);
  expect(links()[0].getAttribute("href")).toBe("/api/moderation/campaigns/gebu-dental-care/evidence");
  expect(links()[0].hasAttribute("download")).toBe(true);
  expect(screen.getByText(texts[locale].evidenceHint)).toBeTruthy();
});
