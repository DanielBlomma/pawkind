import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import type { Queue } from "../../lib/moderation";
import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";
import { item, push, t, write } from "./helpers";
import { queue } from "./queue";

afterEach(cleanup);

/** Gebu (in review) and Milo (reported) are possible duplicates of each other. */
const [gebu, milo] = [queue.campaigns[0], queue.reported[0]];
const ref = ({ id, name, status, shelter }: typeof gebu) => ({ id, name, status, shelter });
const pair: Queue = {
  shelters: [],
  campaigns: [{ ...gebu, duplicates: [{ reason: "story", campaign: ref(milo) }] }],
  reported: [{ ...milo, duplicates: [{ reason: "photo", campaign: ref(gebu) }] }],
  flagged_sessions: [],
};
const line = (status: string) => t.duplicate.photo.replace("{name}", "Dental care for Gebu").replace("{shelter}", "Paws Haven KL").replace("{status}", status);

/** B-33: after a decision, the marks of the other items show the new status of the decided campaign. */
test.each([
  ["approve", t.approve, en.Shelter.status.published],
  ["reject", t.reject, en.Shelter.status.rejected],
] as const)("after %s, the other item shows the new status in its mark", async (_, button, status) => {
  decide.mockReset().mockResolvedValue("ok");
  renderIn("en", <ReviewQueue initial={pair} />);
  const lines = () => [...item("Vaccines for Milo").querySelectorAll(".moderation-duplicates li")].map((li) => li.textContent);
  expect(lines()).toEqual([line(en.Shelter.status.inReview)]);
  write("Dental care for Gebu", "No vet");
  await push("Dental care for Gebu", button);
  expect(lines()).toEqual([line(status)]);
});
