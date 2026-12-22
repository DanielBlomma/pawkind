import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { queue } from "./queue";

afterEach(cleanup);

/** B-33: a possible duplicate has a mark and the other campaign, and the texts of the other campaign are plain text. */
test.each([
  ["en", en],
  ["ms", ms],
] as const)("the queue marks a possible duplicate with the other campaign (%s)", (locale, messages) => {
  const t = messages.Moderation;
  const { container } = renderIn(locale, <ReviewQueue initial={queue} />);
  const [gebu, milo] = container.querySelectorAll("li.moderation-item:not(:first-child), section + section li.moderation-item");
  expect(gebu.querySelector(".moderation-mark")?.textContent).toBe(t.duplicateTitle);
  expect(gebu.textContent).toContain(t.duplicateHint);
  const lines = [...gebu.querySelectorAll(".moderation-duplicates li")].map((li) => li.textContent);
  const story = t.duplicate.story.replace("{name}", `<script>alert(1)</script> Copy${locale === "ms" ? " (ms)" : ""}`);
  const photo = t.duplicate.photo.replace("{name}", `Old Gebu${locale === "ms" ? " (ms)" : ""}`);
  expect(lines).toEqual([
    story.replace("{shelter}", "Copy Shelter").replace("{status}", messages.Shelter.status.published),
    photo.replace("{shelter}", "Old Shelter").replace("{status}", messages.Shelter.status.rejected),
  ]);
  expect(container.querySelectorAll("script")).toHaveLength(0);
  expect(milo.querySelector(".moderation-duplicates")).toBeNull();
  expect(screen.getAllByText(t.duplicateTitle)).toHaveLength(1);
});
