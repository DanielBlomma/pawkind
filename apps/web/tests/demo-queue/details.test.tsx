import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { text } from "../helpers/renderIn";
import { item } from "../moderation/helpers";
import { messages, noRequests, openQueue } from "./helpers";
import { parts, sendBobby, sendMilo, updateName } from "./seeds";

noRequests(decide);

test("a sent campaign shows the facts and the evidence of a queue item, with the Malaysia date", () => {
  sendBobby();
  openQueue();
  const shown = text(item("Help Bobby"));
  for (const fact of ["Type: Campaign in review", "Paws Haven KL", "Bobby · Dog", "RM 1,500", parts.need, parts.story]) expect(shown).toContain(fact);
  expect(shown).toContain("application/pdf, added 17 December 2026: estimate.pdf");
});

test("a sent update shows its campaign, shelter, date, text and photo", () => {
  sendMilo({ photo: "data:image/jpeg;base64,AAAA" });
  openQueue();
  const shown = item(updateName);
  for (const fact of ["Type: Progress update", "Paws Haven KL", "17 December 2026", "Milo sleeps well."]) expect(text(shown)).toContain(fact);
  expect(within(shown).getByRole("img", { name: messages.en.Campaign.updatePhotoAlt })).toBeTruthy();
});

test("on a page in ms, the sent texts in en have lang en, and the texts of the page have none", () => {
  sendBobby();
  sendMilo();
  openQueue("ms");
  for (const sent of [...Object.values(parts), "Milo sleeps well."]) expect(screen.getByText(sent).lang, sent).toBe("en");
  const fixed = messages.ms.ModerationDemo.review;
  for (const own of [fixed.name, fixed.purpose, fixed.story]) expect(screen.getByText(own).hasAttribute("lang"), own).toBe(false);
});
