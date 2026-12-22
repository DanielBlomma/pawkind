import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";
import { emptyQueue, flagged, queue } from "./queue";

afterEach(cleanup);
const locales = [
  ["en", en.Moderation, "19 December 2026, 10:05 (Malaysia time)"],
  ["ms", ms.Moderation, "19 Disember 2026, 10:05 (waktu Malaysia)"],
] as const;
const region = (title: string) => screen.getByRole("region", { name: title });

test.each(locales)("in %s, a flag shows the times, events and reason", (locale, m, first) => {
  renderIn(locale, <ReviewQueue initial={queue} />);
  const group = region(m.flagged.title);
  for (const line of [m.flagged.byModel, m.flagged.noDecision]) expect(within(group).getByText(line)).toBeTruthy();
  const name = m.flagged.session.replace("{session}", "1a2b3c4d");
  const item = within(group).getByRole("heading", { level: 3, name }).closest("li") as HTMLElement;
  const values = [...item.querySelectorAll("dd")].map((dd) => dd.textContent);
  expect(values).toEqual([first, first.replace("10:05", "10:07"), "42", flagged.reason[locale]]);
  expect(group.querySelectorAll("b, button, a, input, textarea, select")).toHaveLength(0);
});

test.each(locales)("in %s, no flag gives a clear message", (locale, m) => {
  renderIn(locale, <ReviewQueue initial={{ ...queue, flagged_sessions: [] }} />);
  expect(within(region(m.flagged.title)).getByText(m.flagged.empty)).toBeTruthy();
  expect(screen.queryByText(m.empty)).toBeNull();
});

test("a flagged session makes the queue not empty", () => {
  renderIn("en", <ReviewQueue initial={{ ...emptyQueue, flagged_sessions: [flagged] }} />);
  expect(screen.queryByText(en.Moderation.empty)).toBeNull();
  expect(within(region(en.Moderation.flagged.title)).getByText(flagged.reason.en)).toBeTruthy();
});
