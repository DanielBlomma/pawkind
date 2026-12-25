import { vi } from "vitest";

const decide = vi.hoisted(() => vi.fn());
vi.mock("../../lib/decide", () => ({ decide }));

import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";

import { ReviewQueue } from "../../components/moderation/ReviewQueue";
import { renderIn } from "../helpers/renderIn";
import { item, t } from "./helpers";
import { kiki, queueOf } from "./translated";

afterEach(cleanup);
const button = (name: string) => within(item("Help Kiki")).getByRole("button", { name }) as HTMLButtonElement;

test("a ready translation shows next to the original text, each with its language", () => {
  renderIn("en", <ReviewQueue initial={queueOf(kiki({ state: "ready", error: null }))} />);
  const pair = within(item("Help Kiki")).getByText("Kiki ialah seekor kucing.");
  expect(pair.getAttribute("lang")).toBe("ms");
  expect(within(item("Help Kiki")).getAllByText("Kiki is a cat.").some((text) => text.getAttribute("lang") === "en")).toBe(true);
  expect(screen.getAllByText("Translation (Bahasa Melayu)")).toHaveLength(3);
  expect(button(t.approve).disabled).toBe(false);
});

test("while the translation runs, Approve waits and Reject and the reload stay", () => {
  renderIn("en", <ReviewQueue initial={queueOf(kiki({ state: "pending", error: null }))} />);
  expect(screen.getByText(t.translation.pending.replace("{language}", "Bahasa Melayu"))).toBeTruthy();
  expect([button(t.approve).disabled, button(t.reject).disabled, button(t.reload).disabled]).toEqual([true, false, false]);
});

test("a failed translation says that donors see the original text", () => {
  renderIn("ms", <ReviewQueue initial={queueOf(kiki({ state: "failed", error: "rejected" }))} />);
  const ms = (screen.getByText(/Terjemahan automatik ke Bahasa Melayu gagal/) as HTMLElement).textContent;
  expect(ms).toBe("Terjemahan automatik ke Bahasa Melayu gagal. Penderma melihat teks asal dalam English, dengan satu nota.");
});
