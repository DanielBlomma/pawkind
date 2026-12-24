import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import { renderIn } from "../helpers/renderIn";
import { item, push, t } from "./helpers";
import { kiki, queueOf } from "./translated";

afterEach(cleanup);

test("Approve of a campaign without a type of help asks for it, then sends the selected type", async () => {
  decide.mockReset().mockResolvedValue("ok");
  renderIn("en", <ReviewQueue initial={queueOf(kiki({ state: "failed", error: "unavailable" }))} />);
  const select = within(item("Help Kiki")).getByLabelText(t.cause) as HTMLSelectElement;
  await push("Help Kiki", t.approve);
  expect(within(item("Help Kiki")).getByRole("alert").textContent).toBe(t.errors.cause);
  expect([document.activeElement, select.getAttribute("aria-invalid"), decide.mock.calls]).toEqual([select, "true", []]);
  fireEvent.change(select, { target: { value: "food" } });
  await push("Help Kiki", t.approve);
  expect(decide.mock.calls).toEqual([["campaign", "kiki-1a2b", "approve", undefined, "food"]]);
  expect(screen.getByRole("status").textContent).toContain("Help Kiki");
});

test("a campaign with a type of help shows no select", () => {
  renderIn("en", <ReviewQueue initial={queueOf({ ...kiki(null), cause: "medical" })} />);
  expect(within(item("Help Kiki")).queryByLabelText(t.cause)).toBeNull();
});
