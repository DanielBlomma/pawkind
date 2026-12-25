import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import { renderIn } from "../helpers/renderIn";
import { item, push, t, write } from "./helpers";
import { queue } from "./queue";

afterEach(cleanup);

test("Reject with an empty reason sends nothing and gives an alert on the field", async () => {
  decide.mockReset();
  renderIn("en", <ReviewQueue initial={queue} />);
  write("Happy Tails", "  ");
  await push("Happy Tails", t.reject);
  const field = within(item("Happy Tails")).getByLabelText(t.reasonLabel);
  expect(within(item("Happy Tails")).getByRole("alert").textContent).toBe(t.reasonEmpty);
  expect([document.activeElement, field.getAttribute("aria-invalid")]).toEqual([field, "true"]);
  expect(field.getAttribute("aria-describedby")).toContain(item("Happy Tails").querySelector(".pk-error")?.id);
  expect(decide).not.toHaveBeenCalled();
});

test("after a rejection the item leaves the queue and the result shows as text", async () => {
  decide.mockReset().mockResolvedValue("ok");
  renderIn("en", <ReviewQueue initial={queue} />);
  write("Dental care for Gebu", " No vet ");
  await push("Dental care for Gebu", t.reject);
  expect(decide.mock.calls).toEqual([["campaign", "gebu-dental-care", "reject", "No vet", undefined]]);
  expect(screen.queryByRole("heading", { name: "Dental care for Gebu" })).toBeNull();
  const result = "You rejected the campaign Dental care for Gebu.";
  expect(screen.getAllByRole("status")[0].textContent).toContain(result);
  expect(document.activeElement?.textContent).toBe(result);
});
