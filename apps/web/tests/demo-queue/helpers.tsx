import { cleanup, screen } from "@testing-library/react";
import { createTranslator } from "next-intl";
import { afterEach, beforeEach, expect, vi } from "vitest";

import { DemoQueue } from "../../components/moderation/DemoQueue";
import { demoQueue } from "../../lib/moderationDemo";
import en from "../../messages/en.json";
import ms from "../../messages/ms.json";
import { renderIn } from "../helpers/renderIn";

export const messages = { en, ms };

/** The demo queue of the page: the sent items and the four fixed items. */
export function openQueue(locale: "en" | "ms" = "en") {
  const t = createTranslator({ locale, messages: messages[locale], namespace: "ModerationDemo" });
  return renderIn(locale, <DemoQueue initial={demoQueue((key) => t(key as never), locale)} />);
}

/** The headings of the items with a decision, in the sequence of the page. */
export const itemNames = () => [...document.querySelectorAll("li.moderation-item h3")].map((heading) => heading.textContent);
export const fixedNames = [en.ModerationDemo.newShelter, en.ModerationDemo.review.name, en.ModerationDemo.reported.name];
export const sentGroup = () => screen.queryByRole("heading", { level: 2, name: en.Moderation.sentTitle });

/** An empty store before each test. No test may send a request or call the server action decide (#3112). */
export function noRequests(decide: ReturnType<typeof vi.fn>) {
  const fetch = vi.spyOn(globalThis, "fetch");
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    expect([decide.mock.calls, fetch.mock.calls]).toEqual([[], []]);
  });
}
