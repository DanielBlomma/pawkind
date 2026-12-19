import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { act, cleanup, fireEvent, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import { renderIn } from "../helpers/renderIn";
import { item as itemOf, push, t } from "./helpers";
import { queue } from "./queue";

afterEach(cleanup);
const item = () => itemOf("Happy Tails");
const approve = () => push("Happy Tails", t.approve);
const disabled = () => Array.from(item().querySelectorAll("button, textarea"), (el) => (el as HTMLButtonElement).disabled);

test("the controls wait for the request; an error keeps the item", async () => {
  let answer: (result: string) => void = () => {};
  decide.mockReset().mockReturnValue(new Promise((resolve) => (answer = resolve)));
  renderIn("en", <ReviewQueue initial={queue} />);
  await approve();
  expect(disabled()).toEqual([true, true, true]);
  fireEvent.click(within(item()).getByRole("button", { name: t.approve }));
  expect(decide).toHaveBeenCalledTimes(1);
  await act(async () => answer("notInQueue"));
  expect(within(item()).getByRole("alert").textContent).toContain(t.errors.notInQueue);
  expect(disabled()).toEqual([false, false, false]);
});

test.each(Object.keys(t.errors))("the result %s shows its text", async (error) => {
  decide.mockReset().mockResolvedValue(error);
  renderIn("en", <ReviewQueue initial={queue} />);
  await approve();
  expect(within(item()).getByRole("alert").textContent).toContain(t.errors[error as keyof typeof t.errors]);
});

test("no network gives the unavailable text", async () => {
  decide.mockReset().mockRejectedValue(new TypeError("Failed to fetch"));
  renderIn("en", <ReviewQueue initial={queue} />);
  await approve();
  expect(within(item()).getByRole("alert").textContent).toContain(t.errors.unavailable);
});
