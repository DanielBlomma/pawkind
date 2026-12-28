import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { cleanup, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { afterEach, expect, test } from "vitest";

import { DemoQueue } from "../../components/moderation/DemoQueue";
import { demoQueue } from "../../lib/moderationDemo";
import en from "../../messages/en.json";
import { renderIn } from "../helpers/renderIn";
import { push, t, write } from "./helpers";

afterEach(cleanup);

const demo = en.ModerationDemo;
const translate = createTranslator({ locale: "en", messages: en, namespace: "ModerationDemo" });
const queue = demoQueue((key) => translate(key as never), "en");

/** #3112: a demo decision changes only the queue in the tab and calls no server action. */
test("the demo queue decides without a request and shows no link to a login page", async () => {
  decide.mockReset();
  renderIn("en", <DemoQueue initial={queue} />);
  expect(screen.queryAllByRole("link")).toEqual([]);
  expect(screen.queryByText(t.reportedHint)).toBeNull();
  // B-156: the demo has no stored file. Each demo campaign says it.
  expect(screen.getAllByText(t.evidenceMissing)).toHaveLength(2);
  expect(screen.queryByText(t.evidenceHint)).toBeNull();
  await push(demo.newShelter, t.approve);
  write(demo.review.name, "No vet quote");
  await push(demo.review.name, t.reject);
  expect(decide).not.toHaveBeenCalled();
  expect(screen.queryByRole("heading", { name: demo.newShelter })).toBeNull();
  expect(screen.queryByRole("heading", { name: demo.review.name })).toBeNull();
  expect(screen.getByRole("heading", { name: demo.reported.name })).toBeTruthy();
  expect(screen.getByText(demo.flaggedReason)).toBeTruthy();
});
