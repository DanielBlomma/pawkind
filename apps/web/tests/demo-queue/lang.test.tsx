import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { fireEvent, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";

import { item } from "../moderation/helpers";
import { messages, noRequests, openQueue } from "./helpers";
import { parts, sendBobby, sendMilo } from "./seeds";

noRequests(decide);

test("on a page in ms, the sent texts in en have lang en, and the texts of the page have none", () => {
  sendBobby();
  sendMilo();
  openQueue("ms");
  for (const sent of [parts.story, parts.need, "Milo sleeps well."]) expect(screen.getByText(sent).lang, sent).toBe("en");
  const fixed = messages.ms.ModerationDemo.review;
  for (const name of screen.getAllByText(fixed.name)) expect(name.hasAttribute("lang")).toBe(false);
  for (const own of [fixed.purpose, fixed.story]) expect(screen.getByText(own).hasAttribute("lang"), own).toBe(false);
});

test("on a page in ms, a campaign title in en keeps lang en in the heading, the decision and the result", async () => {
  sendBobby();
  openQueue("ms");
  expect(screen.getAllByText(parts.title).map((title) => [title.tagName, title.lang])).toEqual([["H3", "en"], ["SPAN", "en"]]);
  const bobby = within(item(parts.title));
  fireEvent.change(bobby.getByLabelText(messages.ms.Moderation.reasonLabel), { target: { value: "Foto tidak jelas." } });
  fireEvent.click(bobby.getByRole("button", { name: messages.ms.Moderation.reject }));
  const title = await within(screen.getByRole("status")).findByText(parts.title);
  expect([title.tagName, title.lang]).toEqual(["SPAN", "en"]);
});
