import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import ms from "../../messages/ms.json";
import { renderIn, text } from "../helpers/renderIn";
import { t } from "./helpers";
import { emptyQueue, note, queue } from "./queue";

afterEach(cleanup);

test("each item shows its type, evidence and decision", () => {
  renderIn("en", <ReviewQueue initial={queue} />);
  const items = screen.getAllByRole("listitem").filter((li) => li.classList.contains("moderation-item"));
  const names = items.map((li) => within(li).getByRole("heading", { level: 3 }).textContent);
  expect(names).toEqual(["Happy Tails", "Dental care for Gebu", "Vaccines for Milo"]);
  expect(items.map((li) => li.querySelector(".moderation-type")?.textContent)).toEqual(Object.values(t.type).slice(0, 3));
  expect([text(items[0]), text(items[1])].join()).toMatch(/new@happy\.example.*RM 600.*A written cost estimate/);
  for (const li of items) {
    const names = within(li).getAllByRole("button").map((button) => button.textContent);
    expect([...names, within(li).getByLabelText(t.reasonLabel).tagName]).toEqual([t.approve, t.reject, "TEXTAREA"]);
  }
});

test("report and evidence texts are plain text (#2135)", () => {
  const { container } = renderIn("en", <ReviewQueue initial={queue} />);
  expect(screen.getByText(note).tagName).toBe("P");
  expect(screen.getByText(new RegExp(`^${t.reasons.photo_not_own}, `))).toBeTruthy();
  expect(container.querySelectorAll("b, img, script")).toHaveLength(0);
  expect(screen.getByText(/javascript:alert\(1\)/).tagName).toBe("LI");
  expect(container.querySelector('a[href^="javascript"]')).toBeNull();
});

test("an empty queue has a clear text", () => {
  renderIn("ms", <ReviewQueue initial={emptyQueue} />);
  expect(screen.getByText(ms.Moderation.empty)).toBeTruthy();
  expect(screen.queryAllByRole("button")).toHaveLength(0);
});
